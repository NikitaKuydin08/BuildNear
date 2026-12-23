-- Tables and columns for reporting, blocking, AI consent, notifications and Sign in with Apple. Needs google-sign-in.sql first.
-- Only adds things, so the version that is live now keeps working. Run it BEFORE deploying this code. Safe to run twice.
begin;
alter table users add column if not exists ai_consent boolean not null default false;
alter table users add column if not exists suspended_at timestamptz;
alter table users add column if not exists apple_id text;
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'users_apple_id_unique') then
    alter table users add constraint users_apple_id_unique unique (apple_id);
  end if;
end $$;

create table if not exists blocks (
  blocker_id uuid not null constraint blocks_blocker_id_users_id_fk references users(id) on delete cascade,
  blocked_id uuid not null constraint blocks_blocked_id_users_id_fk references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint blocks_blocker_id_blocked_id_pk primary key (blocker_id, blocked_id)
);

create table if not exists reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid constraint reports_reporter_id_users_id_fk references users(id) on delete set null,
  reported_id uuid not null constraint reports_reported_id_users_id_fk references users(id) on delete cascade,
  reason text not null,
  details text not null default '',
  created_at timestamptz not null default now(),
  resolved_at timestamptz
);

create table if not exists device_tokens (
  token text primary key,
  user_id uuid not null constraint device_tokens_user_id_users_id_fk references users(id) on delete cascade,
  updated_at timestamptz not null default now()
);
commit;
