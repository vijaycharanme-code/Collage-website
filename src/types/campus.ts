export type UserRole = 'student' | 'staff';

export type PostCategory = 'hackathon' | 'in-college' | 'external' | 'opening';

export type CategoryFilter = 'for-you' | PostCategory;

export type EventMode = 'On-Campus' | 'Online' | 'Hybrid';

export type Department =
  | 'CSE / AI & ML'
  | 'ECE & Robotics'
  | 'Placement & Career Cell'
  | 'All Departments';

export type SortOption = 'pinned-latest' | 'closing-soonest';

export type ActiveView = 'discover' | 'saved' | 'rsvps' | 'my-posts';

export interface UserProfile {
  id: string;
  full_name: string;
  email: string;
  department: Department;
  role: UserRole;
  initials: string;
}

export interface CampusPost {
  id: string;
  title: string;
  excerpt: string;
  description: string;
  category: PostCategory;
  mode: EventMode;
  deadline: string; // YYYY-MM-DD
  venue: string;
  department: Department;
  highlight: string;
  registration_url: string;
  cover_image: string;
  campus_chips: string[];
  tags: string[];
  pinned: boolean;
  author_id: string;
  author_name: string;
  author_email?: string;
  created_at: string;
}

export interface PostInput {
  title: string;
  description: string;
  category: PostCategory;
  mode: EventMode;
  deadline: string;
  venue: string;
  department: Department;
  highlight: string;
  registration_url: string;
  cover_image: string;
  campus_chips: string[];
  tags: string[];
  pinned: boolean;
}

export interface PostRegistration {
  id: string;
  post_id: string;
  user_id: string;
  student_name: string;
  student_email: string;
  department: Department;
  registered_at: string;
}

export interface ParsedLinkResponse {
  title: string;
  description: string;
  category: PostCategory;
  mode: EventMode;
  deadline: string;
  venue: string;
  highlight: string;
  registration_url: string;
  cover_image: string;
  campus_chips: string[];
  tags: string[];
  liveExtracted: boolean;
  source?: 'direct' | 'microlink' | 'fallback';
  warning?: string;
  error?: string;
}

export interface FeedFilters {
  category: CategoryFilter;
  mode: 'All' | EventMode;
  department: 'All' | Department;
  sort: SortOption;
  search: string;
}

export const CATEGORY_LABELS: Record<PostCategory, string> = {
  hackathon: 'Hackathon',
  'in-college': 'In-College',
  external: 'Other Events',
  opening: 'Opening',
};

export const CATEGORY_CHIPS: { id: CategoryFilter; label: string }[] = [
  { id: 'for-you', label: 'For You' },
  { id: 'hackathon', label: 'Hackathons' },
  { id: 'in-college', label: 'In-College' },
  { id: 'external', label: 'Other Events' },
  { id: 'opening', label: 'Openings' },
];

export const DEPARTMENTS: Department[] = [
  'CSE / AI & ML',
  'ECE & Robotics',
  'Placement & Career Cell',
  'All Departments',
];

export const EVENT_MODES: EventMode[] = ['On-Campus', 'Online', 'Hybrid'];

export const CAMPUS_CHIPS_OPTIONS: string[] = [
  'OD Approved',
  'E-Certificate',
  'Free Entry',
  'Teams of 2–4',
  'Faculty Mentored',
];

export function computeInitials(name: string): string {
  const cleaned = name
    .replace(/^(dr\.?|prof\.?|mr\.?|ms\.?|mrs\.?)\s+/i, '')
    .trim();
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 0) return 'HI';
  if (parts.length === 1) {
    const word = parts[0].toUpperCase();
    if (word === 'MAX') return 'MX';
    return word.slice(0, 2);
  }
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function isSafeExternalUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isSafeImageSrc(src: string): boolean {
  if (!src || !src.trim()) return false;
  const trimmed = src.trim();
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(png|jpe?g|webp|gif);base64,/i.test(trimmed)) return true;
  return isSafeExternalUrl(trimmed);
}

export function makeExcerpt(description: string, maxLen = 165): string {
  const clean = description.replace(/\s+/g, ' ').trim();
  if (clean.length <= maxLen) return clean;
  return `${clean.slice(0, maxLen).replace(/\s+\S*$/, '')}…`;
}

export interface DeadlineMeta {
  daysLeft: number;
  label: string;
  isUrgent: boolean;
  isClosed: boolean;
  formattedDate: string;
}

export function getDeadlineMeta(deadlineIso: string): DeadlineMeta {
  const now = new Date();
  const todayUtc = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate());
  const parts = deadlineIso.split('-').map(Number);
  const targetUtc =
    parts.length === 3 && !parts.some(Number.isNaN)
      ? Date.UTC(parts[0], parts[1] - 1, parts[2])
      : todayUtc + 7 * 86_400_000;

  const daysLeft = Math.round((targetUtc - todayUtc) / 86_400_000);
  const displayDate = new Date(targetUtc).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    timeZone: 'UTC',
  });

  if (daysLeft < 0) {
    return {
      daysLeft,
      label: 'Closed',
      isUrgent: false,
      isClosed: true,
      formattedDate: displayDate,
    };
  }
  if (daysLeft === 0) {
    return {
      daysLeft: 0,
      label: 'Closes today',
      isUrgent: true,
      isClosed: false,
      formattedDate: displayDate,
    };
  }
  if (daysLeft === 1) {
    return {
      daysLeft: 1,
      label: 'Closing in 1 day',
      isUrgent: true,
      isClosed: false,
      formattedDate: displayDate,
    };
  }
  return {
    daysLeft,
    label: `Closing in ${daysLeft} days`,
    isUrgent: daysLeft <= 4,
    isClosed: false,
    formattedDate: displayDate,
  };
}

export function formatRelativeTime(isoDate: string): string {
  const diffMs = Date.now() - new Date(isoDate).getTime();
  const mins = Math.max(1, Math.floor(diffMs / 60_000));
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return new Date(isoDate).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
  });
}
