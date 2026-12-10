-- SaCh tutor schema. RLS is ON with NO policies: only the server (service role) can read/write.
create extension if not exists pgcrypto;

create table if not exists classes (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  grade int not null,
  section text not null,
  school_name text,
  is_demo boolean not null default false,
  timer_mode text not null default 'demo' check (timer_mode in ('demo','real')),
  demo_seconds int not null default 15 check (demo_seconds between 5 and 600),
  created_at timestamptz not null default now()
);

create table if not exists students (
  id uuid primary key default gen_random_uuid(),
  class_id uuid not null references classes(id) on delete cascade,
  first_name text not null check (length(first_name) between 1 and 30),
  roll_no text not null check (length(roll_no) between 1 and 6),
  avatar text not null,
  pin_hash text,
  lang text not null default 'en',
  created_at timestamptz not null default now(),
  last_active_at timestamptz,
  unique (class_id, roll_no)
);

create table if not exists events (
  id bigserial primary key,
  client_event_id uuid unique not null,
  student_id uuid not null references students(id) on delete cascade,
  class_id uuid not null references classes(id) on delete cascade,
  chapter_id text not null,
  page_id text,
  topic_id text,
  type text not null check (type in ('page_time','check_offered','check_accepted','check_declined','check_answer','help_shown','practice_answer','doubt_asked','doubt_reported')),
  payload jsonb not null default '{}'::jsonb,
  client_ts timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists events_class_type_time on events (class_id, type, created_at);

create table if not exists explanation_cache (
  key text primary key,
  body jsonb not null,
  model text,
  created_at timestamptz not null default now()
);

create table if not exists ai_usage (
  student_id uuid not null references students(id) on delete cascade,
  route text not null,
  window_start timestamptz not null,
  count int not null default 0,
  primary key (student_id, route, window_start)
);

-- Atomic rate-limit counter: returns the new count for this window.
create or replace function bump_ai_usage(p_student uuid, p_route text, p_window timestamptz)
returns int language sql set search_path = public as $$
  insert into ai_usage (student_id, route, window_start, count)
  values (p_student, p_route, p_window, 1)
  on conflict (student_id, route, window_start) do update set count = ai_usage.count + 1
  returning count;
$$;

alter table classes enable row level security;
alter table students enable row level security;
alter table events enable row level security;
alter table explanation_cache enable row level security;
alter table ai_usage enable row level security;
revoke execute on function bump_ai_usage(uuid, text, timestamptz) from public, anon, authenticated;
