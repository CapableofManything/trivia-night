-- ============================================================
-- Trivia Night — Migration 003
-- Adds rooms (persistent clubs) and loose member tracking
-- Run in: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- Rooms
create table if not exists rooms (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  code text not null unique,
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Loose member log — just names that have played in a room
create table if not exists room_members (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  player_name text not null,
  joined_at timestamptz not null default now(),
  unique(room_id, player_name)
);

-- Tag sessions to a room (nullable — solo games still work)
alter table sessions
  add column if not exists room_id uuid references rooms(id) on delete set null;

create index if not exists sessions_room_id_idx on sessions(room_id);
create index if not exists rooms_code_idx on rooms(code);

-- ── RLS ───────────────────────────────────────────────────────

alter table rooms enable row level security;
alter table room_members enable row level security;

-- Rooms: anyone can read active rooms (needed to validate join codes)
create policy "rooms_public_read" on rooms
  for select using (active = true);

create policy "rooms_auth_write" on rooms
  for all using (auth.role() = 'authenticated');

-- Members: anyone can insert (joining a room), authenticated can manage
create policy "members_public_insert" on room_members
  for insert with check (true);

create policy "members_public_read" on room_members
  for select using (true);

create policy "members_auth_write" on room_members
  for all using (auth.role() = 'authenticated');
