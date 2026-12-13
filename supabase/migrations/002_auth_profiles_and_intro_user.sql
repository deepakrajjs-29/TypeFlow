-- TypeFlow Phase 1: Mandatory Supabase Authentication, Profiles & User-Scoped Intro Sessions
-- Preserves existing intro_typing_sessions data while adding user ownership and strict RLS.

-- 1. Profiles table linked to auth.users
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null check (char_length(trim(full_name)) > 0),
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can view own profile" on public.profiles;
create policy "Users can view own profile"
  on public.profiles
  for select
  to authenticated
  using (auth.uid() = id);

drop policy if exists "Users can insert own profile" on public.profiles;
create policy "Users can insert own profile"
  on public.profiles
  for insert
  to authenticated
  with check (auth.uid() = id);

drop policy if exists "Users can update own profile" on public.profiles;
create policy "Users can update own profile"
  on public.profiles
  for update
  to authenticated
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Automatic updated_at maintenance
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at
  before update on public.profiles
  for each row
  execute function public.set_updated_at();

-- Secure automatic profile creation on auth.users insert (prevents duplicates)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  derived_name text;
begin
  derived_name := coalesce(
    nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
    split_part(coalesce(new.email, 'User'), '@', 1)
  );

  insert into public.profiles (id, full_name, email)
  values (new.id, derived_name, new.email)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row
  execute function public.handle_new_user();

-- 2. Associate intro_typing_sessions with authenticated user_id
alter table public.intro_typing_sessions
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

create index if not exists idx_intro_typing_sessions_user_id
  on public.intro_typing_sessions(user_id);

-- Replace anonymous insert policy with strict authenticated ownership policies
drop policy if exists "Allow anonymous intro session insert" on public.intro_typing_sessions;

drop policy if exists "Authenticated users can insert own intro sessions" on public.intro_typing_sessions;
create policy "Authenticated users can insert own intro sessions"
  on public.intro_typing_sessions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Authenticated users can view own intro sessions" on public.intro_typing_sessions;
create policy "Authenticated users can view own intro sessions"
  on public.intro_typing_sessions
  for select
  to authenticated
  using (auth.uid() = user_id);
