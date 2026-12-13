-- TypeFlow Phase 1: Introductory 15-Second Free-Typing Sessions Table
-- Strictly limited to anonymous introductory metrics. No raw typed text or personal info is stored.

create table if not exists public.intro_typing_sessions (
  id uuid primary key default gen_random_uuid(),
  session_id text not null,
  duration_seconds integer not null check (duration_seconds > 0 and duration_seconds <= 60),
  character_count integer not null check (character_count >= 0),
  correct_characters integer not null check (correct_characters >= 0),
  incorrect_characters integer not null check (incorrect_characters >= 0),
  backspace_count integer not null check (backspace_count >= 0),
  initial_wpm integer not null check (initial_wpm >= 0),
  initial_accuracy integer check (initial_accuracy is null or (initial_accuracy >= 0 and initial_accuracy <= 100)),
  created_at timestamptz not null default now()
);

alter table public.intro_typing_sessions enable row level security;

-- Allow anonymous users to insert their own introductory session metrics (with user consent).
-- Read/update/delete access is restricted by default.
drop policy if exists "Allow anonymous intro session insert" on public.intro_typing_sessions;
create policy "Allow anonymous intro session insert"
  on public.intro_typing_sessions
  for insert
  to anon
  with check (true);
