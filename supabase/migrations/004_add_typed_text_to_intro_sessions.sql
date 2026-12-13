-- TypeFlow: Add nullable typed_text column to intro_typing_sessions
-- Preserves existing rows and existing authenticated RLS policies.

alter table public.intro_typing_sessions
  add column if not exists typed_text text;
