import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import {
  computeInitials,
  makeExcerpt,
  type CampusPost,
  type Department,
  type PostInput,
  type PostRegistration,
  type UserProfile,
  type UserRole,
} from '../types/campus';
import {
  createSeededPosts,
  createSeededRegistrations,
  DEFAULT_BANNER_BY_CATEGORY,
  DEMO_FACULTY_WHITELIST,
  DEMO_PROFILES,
} from './campusPresets';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL as string | undefined)?.trim() || '';
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY as string | undefined)?.trim() || '';

export const ALLOWED_EMAIL_DOMAIN =
  (import.meta.env.VITE_ALLOWED_EMAIL_DOMAIN as string | undefined)?.trim().toLowerCase() ||
  'hindustanuniv.ac.in';

export const IS_SUPABASE_MODE = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

let supabaseClient: SupabaseClient | null = null;
function getSupabase(): SupabaseClient {
  if (!supabaseClient) {
    supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
  }
  return supabaseClient;
}

const STORAGE_KEYS = {
  session: 'hits_campus_demo_session_v1',
  accounts: 'hits_campus_demo_accounts_v1',
  posts: 'hits_campus_demo_posts_v1',
  bookmarks: 'hits_campus_demo_bookmarks_v1',
  registrations: 'hits_campus_demo_registrations_v1',
};

interface DemoAccount {
  profile: UserProfile;
  passwordHash: string;
}

function simpleDemoDigest(input: string): string {
  let hash = 2166136261;
  for (let i = 0; i < input.length; i++) {
    hash ^= input.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return `demo_${(hash >>> 0).toString(16)}`;
}

function readJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function writeJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore quota errors
  }
}

function ensureDemoSeeded() {
  if (!localStorage.getItem(STORAGE_KEYS.posts)) {
    writeJson(STORAGE_KEYS.posts, createSeededPosts());
  }
  if (!localStorage.getItem(STORAGE_KEYS.registrations)) {
    writeJson(STORAGE_KEYS.registrations, createSeededRegistrations());
  }
  if (!localStorage.getItem(STORAGE_KEYS.bookmarks)) {
    writeJson(STORAGE_KEYS.bookmarks, {
      'demo-student-max': ['post-protothon-2026', 'post-drone-robotics-lab'],
      'demo-staff-kavitha': ['post-zoho-bosch-internships'],
    });
  }
  if (!localStorage.getItem(STORAGE_KEYS.accounts)) {
    const defaults: DemoAccount[] = [
      { profile: DEMO_PROFILES.student, passwordHash: simpleDemoDigest('hits2026') },
      { profile: DEMO_PROFILES.staff, passwordHash: simpleDemoDigest('hits2026') },
    ];
    writeJson(STORAGE_KEYS.accounts, defaults);
  }
}

export function validateCollegeEmail(email: string): { valid: boolean; message?: string } {
  const trimmed = email.trim().toLowerCase();
  if (!trimmed || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return { valid: false, message: 'Enter a valid college email address.' };
  }
  const domain = trimmed.split('@')[1];
  if (domain !== ALLOWED_EMAIL_DOMAIN) {
    return {
      valid: false,
      message: `Please use your official @${ALLOWED_EMAIL_DOMAIN} email address.`,
    };
  }
  return { valid: true };
}

export async function getCurrentProfile(): Promise<UserProfile | null> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;

    const { data: profileRow } = await supabase
      .from('profiles')
      .select('id, full_name, email, department, role')
      .eq('id', user.id)
      .maybeSingle();

    const fullName =
      profileRow?.full_name ||
      (typeof user.user_metadata?.full_name === 'string' ? user.user_metadata.full_name : user.email?.split('@')[0] || 'HITS Member');
    const department = (profileRow?.department || user.user_metadata?.department || 'CSE / AI & ML') as Department;
    const role = (profileRow?.role === 'staff' ? 'staff' : 'student') as UserRole;

    return {
      id: user.id,
      full_name: fullName,
      email: profileRow?.email || user.email || '',
      department,
      role,
      initials: computeInitials(fullName),
    };
  }

  ensureDemoSeeded();
  return readJson<UserProfile | null>(STORAGE_KEYS.session, null);
}

export async function signInWithDemoPreset(which: 'student' | 'staff'): Promise<UserProfile> {
  ensureDemoSeeded();
  const profile = DEMO_PROFILES[which];
  writeJson(STORAGE_KEYS.session, profile);
  return profile;
}

export async function signInAccount(
  email: string,
  password: string
): Promise<{ profile?: UserProfile; error?: string }> {
  const emailCheck = validateCollegeEmail(email);
  if (!emailCheck.valid) return { error: emailCheck.message };
  if (password.length < 6) return { error: 'Password must be at least 6 characters.' };

  const normalizedEmail = email.trim().toLowerCase();

  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { error } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });
    if (error) return { error: error.message };
    const profile = await getCurrentProfile();
    if (!profile) return { error: 'Could not load your HITS profile.' };
    return { profile };
  }

  ensureDemoSeeded();
  const accounts = readJson<DemoAccount[]>(STORAGE_KEYS.accounts, []);
  const found = accounts.find((a) => a.profile.email.toLowerCase() === normalizedEmail);
  if (!found) {
    return { error: 'No account found for this college email. Switch to Create Account or try a 1-click demo login.' };
  }
  if (found.passwordHash !== simpleDemoDigest(password)) {
    return { error: 'Incorrect password. For seeded demo accounts, use the 1-click demo buttons below.' };
  }
  writeJson(STORAGE_KEYS.session, found.profile);
  return { profile: found.profile };
}

export async function signUpAccount(params: {
  email: string;
  password: string;
  fullName: string;
  department: Department;
  requestedRole: UserRole;
}): Promise<{ profile?: UserProfile; error?: string; notice?: string }> {
  const emailCheck = validateCollegeEmail(params.email);
  if (!emailCheck.valid) return { error: emailCheck.message };
  if (!params.fullName.trim()) return { error: 'Please enter your full name.' };
  if (params.password.length < 6) return { error: 'Password must be at least 6 characters.' };

  const normalizedEmail = params.email.trim().toLowerCase();

  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { data, error } = await supabase.auth.signUp({
      email: normalizedEmail,
      password: params.password,
      options: {
        data: {
          full_name: params.fullName.trim(),
          department: params.department,
          requested_role: params.requestedRole,
        },
      },
    });
    if (error) return { error: error.message };
    if (!data.session) {
      return {
        notice: 'Check your HITS college inbox to confirm your account, then sign in.',
      };
    }
    const profile = await getCurrentProfile();
    if (!profile) return { error: 'Account created, please sign in to continue.' };
    return { profile };
  }

  ensureDemoSeeded();
  const accounts = readJson<DemoAccount[]>(STORAGE_KEYS.accounts, []);
  if (accounts.some((a) => a.profile.email.toLowerCase() === normalizedEmail)) {
    return { error: 'An account with this college email already exists. Please sign in.' };
  }

  let assignedRole: UserRole = 'student';
  let notice: string | undefined;

  if (params.requestedRole === 'staff') {
    const isWhitelisted = DEMO_FACULTY_WHITELIST.includes(normalizedEmail);
    if (!isWhitelisted) {
      return {
        error: `Faculty / Staff accounts require a whitelisted HITS email (e.g., ${DEMO_FACULTY_WHITELIST[0]}). Choose Student or use the Dr. Kavitha R. demo card.`,
      };
    }
    assignedRole = 'staff';
  }

  const profile: UserProfile = {
    id: `demo-user-${Date.now()}`,
    full_name: params.fullName.trim(),
    email: normalizedEmail,
    department: params.department,
    role: assignedRole,
    initials: computeInitials(params.fullName.trim()),
  };

  accounts.push({ profile, passwordHash: simpleDemoDigest(params.password) });
  writeJson(STORAGE_KEYS.accounts, accounts);
  writeJson(STORAGE_KEYS.session, profile);
  return { profile, notice };
}

export async function signOutAccount(): Promise<void> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    await supabase.auth.signOut();
    return;
  }
  localStorage.removeItem(STORAGE_KEYS.session);
}

export async function fetchCampusPosts(): Promise<CampusPost[]> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { data, error } = await supabase
      .from('posts')
      .select('*')
      .order('pinned', { ascending: false })
      .order('created_at', { ascending: false });
    if (error || !data) return [];
    return data.map((row) => ({
      id: row.id,
      title: row.title,
      excerpt: row.excerpt || makeExcerpt(row.description || ''),
      description: row.description || '',
      category: row.category,
      mode: row.mode,
      deadline: row.deadline,
      venue: row.venue,
      department: row.department,
      highlight: row.highlight || '',
      registration_url: row.registration_url || '',
      cover_image: row.cover_image || DEFAULT_BANNER_BY_CATEGORY[row.category as keyof typeof DEFAULT_BANNER_BY_CATEGORY],
      campus_chips: Array.isArray(row.campus_chips) ? row.campus_chips : [],
      tags: Array.isArray(row.tags) ? row.tags : [],
      pinned: Boolean(row.pinned),
      author_id: row.author_id,
      author_name: row.author_name || 'HITS Faculty',
      author_email: row.author_email || '',
      created_at: row.created_at,
    }));
  }

  ensureDemoSeeded();
  return readJson<CampusPost[]>(STORAGE_KEYS.posts, createSeededPosts());
}

export async function createCampusPost(input: PostInput, author: UserProfile): Promise<CampusPost> {
  const cover = input.cover_image.trim() || DEFAULT_BANNER_BY_CATEGORY[input.category];
  const excerpt = makeExcerpt(input.description);

  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const payload = {
      title: input.title.trim(),
      excerpt,
      description: input.description.trim(),
      category: input.category,
      mode: input.mode,
      deadline: input.deadline,
      venue: input.venue.trim(),
      department: input.department,
      highlight: input.highlight.trim(),
      registration_url: input.registration_url.trim(),
      cover_image: cover,
      campus_chips: input.campus_chips,
      tags: input.tags,
      pinned: input.pinned,
      author_id: author.id,
      author_name: author.full_name,
      author_email: author.email,
    };
    const { data, error } = await supabase.from('posts').insert(payload).select('*').single();
    if (error || !data) {
      throw new Error(error?.message || 'Failed to publish post.');
    }
    return data as CampusPost;
  }

  ensureDemoSeeded();
  const posts = readJson<CampusPost[]>(STORAGE_KEYS.posts, []);
  const created: CampusPost = {
    id: `post-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    title: input.title.trim(),
    excerpt,
    description: input.description.trim(),
    category: input.category,
    mode: input.mode,
    deadline: input.deadline,
    venue: input.venue.trim(),
    department: input.department,
    highlight: input.highlight.trim(),
    registration_url: input.registration_url.trim(),
    cover_image: cover,
    campus_chips: input.campus_chips,
    tags: input.tags,
    pinned: input.pinned,
    author_id: author.id,
    author_name: author.full_name,
    author_email: author.email,
    created_at: new Date().toISOString(),
  };
  writeJson(STORAGE_KEYS.posts, [created, ...posts]);
  return created;
}

export async function updateCampusPost(postId: string, input: Partial<PostInput>): Promise<CampusPost> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const updates: Record<string, unknown> = { ...input };
    if (typeof input.description === 'string') {
      updates.excerpt = makeExcerpt(input.description);
    }
    const { data, error } = await supabase.from('posts').update(updates).eq('id', postId).select('*').single();
    if (error || !data) {
      throw new Error(error?.message || 'Failed to update post.');
    }
    return data as CampusPost;
  }

  ensureDemoSeeded();
  const posts = readJson<CampusPost[]>(STORAGE_KEYS.posts, []);
  let updatedPost: CampusPost | null = null;
  const next = posts.map((p) => {
    if (p.id !== postId) return p;
    const nextDesc = input.description !== undefined ? input.description.trim() : p.description;
    updatedPost = {
      ...p,
      ...input,
      title: input.title !== undefined ? input.title.trim() : p.title,
      description: nextDesc,
      excerpt: makeExcerpt(nextDesc),
      venue: input.venue !== undefined ? input.venue.trim() : p.venue,
      highlight: input.highlight !== undefined ? input.highlight.trim() : p.highlight,
      registration_url:
        input.registration_url !== undefined ? input.registration_url.trim() : p.registration_url,
    };
    return updatedPost;
  });
  if (!updatedPost) throw new Error('Post not found.');
  writeJson(STORAGE_KEYS.posts, next);
  return updatedPost;
}

export async function deleteCampusPost(postId: string): Promise<void> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { error } = await supabase.from('posts').delete().eq('id', postId);
    if (error) throw new Error(error.message);
    return;
  }

  ensureDemoSeeded();
  const posts = readJson<CampusPost[]>(STORAGE_KEYS.posts, []);
  writeJson(
    STORAGE_KEYS.posts,
    posts.filter((p) => p.id !== postId)
  );
  const regs = readJson<PostRegistration[]>(STORAGE_KEYS.registrations, []);
  writeJson(
    STORAGE_KEYS.registrations,
    regs.filter((r) => r.post_id !== postId)
  );
}

export async function fetchUserBookmarks(userId: string): Promise<string[]> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { data } = await supabase.from('bookmarks').select('post_id').eq('user_id', userId);
    return (data || []).map((row) => row.post_id as string);
  }

  ensureDemoSeeded();
  const map = readJson<Record<string, string[]>>(STORAGE_KEYS.bookmarks, {});
  return map[userId] || [];
}

export async function toggleUserBookmark(userId: string, postId: string): Promise<string[]> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { data: existing } = await supabase
      .from('bookmarks')
      .select('id')
      .eq('user_id', userId)
      .eq('post_id', postId)
      .maybeSingle();

    if (existing) {
      await supabase.from('bookmarks').delete().eq('user_id', userId).eq('post_id', postId);
    } else {
      await supabase.from('bookmarks').insert({ user_id: userId, post_id: postId });
    }
    return fetchUserBookmarks(userId);
  }

  ensureDemoSeeded();
  const map = readJson<Record<string, string[]>>(STORAGE_KEYS.bookmarks, {});
  const current = new Set(map[userId] || []);
  if (current.has(postId)) {
    current.delete(postId);
  } else {
    current.add(postId);
  }
  const updated = Array.from(current);
  map[userId] = updated;
  writeJson(STORAGE_KEYS.bookmarks, map);
  return updated;
}

export async function fetchRegistrations(): Promise<PostRegistration[]> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { data } = await supabase
      .from('registrations')
      .select('*')
      .order('registered_at', { ascending: false });
    return (data || []) as PostRegistration[];
  }

  ensureDemoSeeded();
  return readJson<PostRegistration[]>(STORAGE_KEYS.registrations, []);
}

export async function toggleStudentRegistration(
  postId: string,
  profile: UserProfile
): Promise<{ registered: boolean; registrations: PostRegistration[] }> {
  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const { data: existing } = await supabase
      .from('registrations')
      .select('id')
      .eq('post_id', postId)
      .eq('user_id', profile.id)
      .maybeSingle();

    if (existing) {
      await supabase.from('registrations').delete().eq('post_id', postId).eq('user_id', profile.id);
      return { registered: false, registrations: await fetchRegistrations() };
    }

    await supabase.from('registrations').insert({
      post_id: postId,
      user_id: profile.id,
      student_name: profile.full_name,
      student_email: profile.email,
      department: profile.department,
    });
    return { registered: true, registrations: await fetchRegistrations() };
  }

  ensureDemoSeeded();
  const all = readJson<PostRegistration[]>(STORAGE_KEYS.registrations, []);
  const exists = all.some((r) => r.post_id === postId && r.user_id === profile.id);
  let next: PostRegistration[];
  if (exists) {
    next = all.filter((r) => !(r.post_id === postId && r.user_id === profile.id));
  } else {
    const entry: PostRegistration = {
      id: `reg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      post_id: postId,
      user_id: profile.id,
      student_name: profile.full_name,
      student_email: profile.email,
      department: profile.department,
      registered_at: new Date().toISOString(),
    };
    next = [entry, ...all];
  }
  writeJson(STORAGE_KEYS.registrations, next);
  return { registered: !exists, registrations: next };
}

export async function uploadPosterImage(file: File, userId: string): Promise<string> {
  const allowedTypes = ['image/png', 'image/jpeg', 'image/webp'];
  if (!allowedTypes.includes(file.type)) {
    throw new Error('Please upload a PNG, JPG, or WebP poster image.');
  }
  if (file.size > 5 * 1024 * 1024) {
    throw new Error('Image size must be under 5 MB.');
  }

  if (IS_SUPABASE_MODE) {
    const supabase = getSupabase();
    const ext = file.name.split('.').pop()?.toLowerCase() || 'jpg';
    const filePath = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
    const { error } = await supabase.storage.from('posters').upload(filePath, file, {
      cacheControl: '3600',
      upsert: false,
    });
    if (error) throw new Error(error.message);
    const { data } = supabase.storage.from('posters').getPublicUrl(filePath);
    return data.publicUrl;
  }

  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Could not read poster file.'));
      }
    };
    reader.onerror = () => reject(new Error('Could not read poster file.'));
    reader.readAsDataURL(file);
  });
}

function escapeCsvCell(value: string): string {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  return `"${safe.replace(/"/g, '""')}"`;
}

export function exportRegistrationsCsv(post: CampusPost, registrations: PostRegistration[]): void {
  const rows = registrations.filter((r) => r.post_id === post.id);
  const header = ['student_name', 'email', 'department', 'registered_at'];
  const lines = [
    header.join(','),
    ...rows.map((r) =>
      [
        escapeCsvCell(r.student_name),
        escapeCsvCell(r.student_email),
        escapeCsvCell(r.department),
        escapeCsvCell(new Date(r.registered_at).toISOString()),
      ].join(',')
    ),
  ];

  const blob = new Blob([lines.join('\n')], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const slug = post.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 48);

  const link = document.createElement('a');
  link.href = url;
  link.download = `hits-rsvps-${slug || post.id}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
