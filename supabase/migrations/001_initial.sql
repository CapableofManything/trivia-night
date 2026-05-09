-- ============================================================
-- Trivia Night — Supabase migration
-- Run this in: Supabase Dashboard → SQL Editor → New query
-- ============================================================

-- Categories
create table if not exists categories (
  id text primary key,
  name text not null,
  icon text not null default '🎯',
  description text,
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Questions
create table if not exists questions (
  id uuid primary key default gen_random_uuid(),
  category_id text not null references categories(id) on delete cascade,
  question text not null,
  answer text not null,
  hint text,
  fun_fact text,
  difficulty smallint not null check (difficulty in (1, 2, 3)),
  active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Game sessions
create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  player1_name text not null,
  player2_name text not null,
  player1_score integer not null default 0,
  player2_score integer not null default 0,
  categories_played text[] not null default '{}',
  questions_answered integer not null default 0,
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

-- Indexes
create index if not exists questions_category_id_idx on questions(category_id);
create index if not exists questions_difficulty_idx on questions(difficulty);
create index if not exists questions_active_idx on questions(active);

-- ── Row Level Security ─────────────────────────────────────
-- Questions and categories are public read (no auth needed to play)
-- Write operations require auth (admin only)

alter table categories enable row level security;
alter table questions enable row level security;
alter table sessions enable row level security;

-- Categories: anyone can read, only authenticated users can write
create policy "categories_public_read" on categories
  for select using (true);

create policy "categories_auth_write" on categories
  for all using (auth.role() = 'authenticated');

-- Questions: anyone can read active questions, only auth can write
create policy "questions_public_read" on questions
  for select using (active = true);

create policy "questions_auth_all" on questions
  for all using (auth.role() = 'authenticated');

-- Sessions: anyone can insert/read their own (we use anon key)
create policy "sessions_public_insert" on sessions
  for insert with check (true);

create policy "sessions_public_read" on sessions
  for select using (true);

create policy "sessions_auth_all" on sessions
  for all using (auth.role() = 'authenticated');

-- ── Seed categories ────────────────────────────────────────
insert into categories (id, name, icon, description) values
  ('emo2000s',    'Early 2000s emo',      '🎸', 'Simple Plan, MCR, FOB & more'),
  ('disney',      'Disney movies',         '🏰', 'Songs, quotes & characters'),
  ('survival',    'Survival skills',       '🔥', 'Knowledge that could save you'),
  ('quirky2000s', 'Quirky 2000s films',    '🤖', 'Meet the Robinsons, Hitchhiker''s Guide...'),
  ('classictv',   'Classic TV',            '📺', 'Seinfeld, Friends, MASH & more'),
  ('litamerican', 'American literature',   '📚', 'Twain, Fitzgerald, Steinbeck...'),
  ('moviequotes', 'Movie quotes',          '🎬', '80s–2000s blockbusters'),
  ('lyrics',      'Finish the lyric',      '🎤', 'Pop, rock & alt across eras'),
  ('80sfilm',     '80s films',             '🕹️', 'Back to the Future, Ghostbusters...'),
  ('popculture',  'Pop culture',           '⭐', 'Memes, moments & viral madness')
on conflict (id) do nothing;
