-- TypeFlow Phase 2: Extended Typing History & User Keyboard Preferences
-- Strict authenticated ownership via Supabase RLS.

-- 1. Extended Typing History table
create table if not exists public.typing_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  passage_id text not null,
  passage_title text not null,
  category text not null,
  difficulty text not null check (difficulty in ('easy', 'medium', 'hard')),
  duration_seconds integer not null check (duration_seconds > 0),
  net_wpm integer not null check (net_wpm >= 0),
  raw_wpm integer not null check (raw_wpm >= 0),
  accuracy integer not null check (accuracy >= 0 and accuracy <= 100),
  total_characters integer not null check (total_characters >= 0),
  correct_characters integer not null check (correct_characters >= 0),
  incorrect_characters integer not null check (incorrect_characters >= 0),
  backspace_count integer not null check (backspace_count >= 0),
  created_at timestamptz not null default now()
);

create index if not exists idx_typing_sessions_user_created
  on public.typing_sessions(user_id, created_at desc);

alter table public.typing_sessions enable row level security;

drop policy if exists "Users can view own typing sessions" on public.typing_sessions;
create policy "Users can view own typing sessions"
  on public.typing_sessions
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own typing sessions" on public.typing_sessions;
create policy "Users can insert own typing sessions"
  on public.typing_sessions
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can delete own typing sessions" on public.typing_sessions;
create policy "Users can delete own typing sessions"
  on public.typing_sessions
  for delete
  to authenticated
  using (auth.uid() = user_id);

-- 2. User Keyboard & Display Preferences table
create table if not exists public.user_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  sound_enabled boolean not null default false,
  cursor_style text not null default 'underline' check (cursor_style in ('underline', 'block', 'bar')),
  highlight_errors boolean not null default true,
  show_live_wpm boolean not null default true,
  text_scale text not null default 'normal' check (text_scale in ('normal', 'large', 'xlarge')),
  updated_at timestamptz not null default now()
);

alter table public.user_preferences enable row level security;

drop policy if exists "Users can view own preferences" on public.user_preferences;
create policy "Users can view own preferences"
  on public.user_preferences
  for select
  to authenticated
  using (auth.uid() = user_id);

drop policy if exists "Users can insert own preferences" on public.user_preferences;
create policy "Users can insert own preferences"
  on public.user_preferences
  for insert
  to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "Users can update own preferences" on public.user_preferences;
create policy "Users can update own preferences"
  on public.user_preferences
  for update
  to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop trigger if exists user_preferences_set_updated_at on public.user_preferences;
create trigger user_preferences_set_updated_at
  before update on public.user_preferences
  for each row
  execute function public.set_updated_at();
