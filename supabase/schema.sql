-- ============================================================================
-- HITS Campus Hub — Supabase PostgreSQL Schema & Row-Level Security
-- Hindustan Institute of Technology & Science (Padur, Chennai)
-- ============================================================================

create extension if not exists pgcrypto;

-- 1. Verified Faculty & Staff Whitelist
create table if not exists public.faculty_whitelist (
  email text primary key check (email = lower(email)),
  full_name text,
  department text not null default 'All Departments',
  added_at timestamptz not null default now()
);

-- Seed sample HITS Padur faculty emails
insert into public.faculty_whitelist (email, full_name, department) values
  ('kavitha.cse@hindustanuniv.ac.in', 'Dr. Kavitha R.', 'CSE / AI & ML'),
  ('arvind.ece@hindustanuniv.ac.in', 'Dr. Arvind Sundaram', 'ECE & Robotics'),
  ('placement@hindustanuniv.ac.in', 'Prof. Rajesh Kumar', 'Placement & Career Cell'),
  ('meenakshi.events@hindustanuniv.ac.in', 'Dr. Meenakshi S.', 'All Departments'),
  ('dean.academics@hindustanuniv.ac.in', 'Dean Academics', 'All Departments')
on conflict (email) do nothing;

-- 2. Authenticated User Profiles
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text unique not null,
  full_name text not null,
  department text not null default 'CSE / AI & ML',
  role text not null default 'student' check (role in ('student', 'staff')),
  created_at timestamptz not null default now()
);

-- Automatically assign 'staff' role ONLY when email exists in faculty_whitelist
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  normalized_email text := lower(coalesce(new.email, ''));
  is_faculty boolean := false;
begin
  select exists(
    select 1 from public.faculty_whitelist where email = normalized_email
  ) into is_faculty;

  insert into public.profiles (id, email, full_name, department, role)
  values (
    new.id,
    normalized_email,
    coalesce(nullif(trim(new.raw_user_meta_data->>'full_name'), ''), split_part(normalized_email, '@', 1)),
    coalesce(nullif(trim(new.raw_user_meta_data->>'department'), ''), 'CSE / AI & ML'),
    case when is_faculty then 'staff' else 'student' end
  )
  on conflict (id) do update
  set
    email = excluded.email,
    full_name = excluded.full_name,
    department = excluded.department,
    role = case when is_faculty then 'staff' else public.profiles.role end;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Helper function to check whether current authenticated user is verified staff
create or replace function public.is_staff()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = auth.uid()
      and role = 'staff'
  );
$$;

-- 3. Campus Posts
create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  excerpt text not null default '',
  description text not null,
  category text not null check (category in ('hackathon', 'in-college', 'external', 'opening')),
  mode text not null check (mode in ('On-Campus', 'Online', 'Hybrid')),
  deadline date not null,
  venue text not null,
  department text not null,
  highlight text not null default '',
  registration_url text not null default '',
  cover_image text not null default '',
  campus_chips text[] not null default '{}',
  tags text[] not null default '{}',
  pinned boolean not null default false,
  author_id uuid not null references public.profiles (id) on delete cascade,
  author_name text not null,
  author_email text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_posts_category on public.posts (category);
create index if not exists idx_posts_deadline on public.posts (deadline);
create index if not exists idx_posts_pinned on public.posts (pinned desc, created_at desc);

-- 4. Bookmarks
create table if not exists public.bookmarks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  post_id uuid not null references public.posts (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, post_id)
);

create index if not exists idx_bookmarks_user on public.bookmarks (user_id);

-- 5. Student Registrations (RSVPs)
create table if not exists public.registrations (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  student_name text not null,
  student_email text not null,
  department text not null,
  registered_at timestamptz not null default now(),
  unique (post_id, user_id)
);

create index if not exists idx_registrations_post on public.registrations (post_id);
create index if not exists idx_registrations_user on public.registrations (user_id);

-- ============================================================================
-- Row-Level Security (RLS)
-- ============================================================================

alter table public.faculty_whitelist enable row level security;
alter table public.profiles enable row level security;
alter table public.posts enable row level security;
alter table public.bookmarks enable row level security;
alter table public.registrations enable row level security;

-- faculty_whitelist: no direct client write; authenticated users cannot enumerate whitelist
drop policy if exists "Staff can read faculty whitelist" on public.faculty_whitelist;
create policy "Staff can read faculty whitelist"
  on public.faculty_whitelist for select
  to authenticated
  using (public.is_staff());

-- profiles: users read and update only their own non-role fields; staff can read profiles
drop policy if exists "Users read own profile" on public.profiles;
create policy "Users read own profile"
  on public.profiles for select
  to authenticated
  using (id = auth.uid() or public.is_staff());

drop policy if exists "Users update own profile details" on public.profiles;
create policy "Users update own profile details"
  on public.profiles for update
  to authenticated
  using (id = auth.uid())
  with check (
    id = auth.uid()
    and role = (select role from public.profiles where id = auth.uid())
  );

-- posts: all authenticated users can read; only staff can insert/update/delete
drop policy if exists "Authenticated users can read posts" on public.posts;
create policy "Authenticated users can read posts"
  on public.posts for select
  to authenticated
  using (true);

drop policy if exists "Staff can publish posts" on public.posts;
create policy "Staff can publish posts"
  on public.posts for insert
  to authenticated
  with check (public.is_staff() and author_id = auth.uid());

drop policy if exists "Staff can update posts" on public.posts;
create policy "Staff can update posts"
  on public.posts for update
  to authenticated
  using (public.is_staff())
  with check (public.is_staff());

drop policy if exists "Staff can delete posts" on public.posts;
create policy "Staff can delete posts"
  on public.posts for delete
  to authenticated
  using (public.is_staff());

-- bookmarks: users manage only their own bookmarks
drop policy if exists "Users read own bookmarks" on public.bookmarks;
create policy "Users read own bookmarks"
  on public.bookmarks for select
  to authenticated
  using (user_id = auth.uid());

drop policy if exists "Users create own bookmarks" on public.bookmarks;
create policy "Users create own bookmarks"
  on public.bookmarks for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users delete own bookmarks" on public.bookmarks;
create policy "Users delete own bookmarks"
  on public.bookmarks for delete
  to authenticated
  using (user_id = auth.uid());

-- registrations: users manage their own RSVPs; staff can read all registrations for CSV export
drop policy if exists "Users read own registrations or staff reads all" on public.registrations;
create policy "Users read own registrations or staff reads all"
  on public.registrations for select
  to authenticated
  using (user_id = auth.uid() or public.is_staff());

drop policy if exists "Users create own registration" on public.registrations;
create policy "Users create own registration"
  on public.registrations for insert
  to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Users cancel own registration" on public.registrations;
create policy "Users cancel own registration"
  on public.registrations for delete
  to authenticated
  using (user_id = auth.uid());

-- ============================================================================
-- Supabase Storage: Public 'posters' bucket with staff upload policy
-- ============================================================================

insert into storage.buckets (id, name, public)
values ('posters', 'posters', true)
on conflict (id) do nothing;

drop policy if exists "Public read access for posters" on storage.objects;
create policy "Public read access for posters"
  on storage.objects for select
  using (bucket_id = 'posters');

drop policy if exists "Staff can upload posters" on storage.objects;
create policy "Staff can upload posters"
  on storage.objects for insert
  to authenticated
  with check (bucket_id = 'posters' and public.is_staff());

drop policy if exists "Staff can update or delete posters" on storage.objects;
create policy "Staff can update or delete posters"
  on storage.objects for delete
  to authenticated
  using (bucket_id = 'posters' and public.is_staff());
