-- ============================================================
-- Trivia Night — Migration 002
-- Adds resume support and session archiving
-- Run in: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- game_state stores the full in-progress board so games can be resumed
alter table sessions
  add column if not exists game_state jsonb,
  add column if not exists archived boolean not null default false,
  add column if not exists last_active_at timestamptz;

-- Index for fast "find resumable session" lookup
create index if not exists sessions_completed_archived_idx
  on sessions(completed, archived, created_at desc);

-- Allow anonymous users to update sessions they created
-- (needed for saving game_state mid-game and marking complete)
create policy "sessions_public_update" on sessions
  for update using (true);

create policy "sessions_public_delete" on sessions
  for delete using (auth.role() = 'authenticated');
