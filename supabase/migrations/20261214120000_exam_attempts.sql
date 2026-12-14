-- Exam prep (/os/exam): one row per answer. The latest row per item_id is the
-- item's current result. Insert-only from the app; same conventions as
-- phase1_tasks (owner defaults to auth.uid(), RLS, explicit grants).

create table public.exam_attempts (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  course     text not null default 'SBUEK_178',
  item_id    text not null check (char_length(item_id) between 1 and 200),
  kind       text not null check (kind in ('mcq', 'turn')),
  correct    boolean not null,
  created_at timestamptz default now()
);

-- "Latest result per item" reads.
create index exam_attempts_latest_idx
  on public.exam_attempts (user_id, course, item_id, created_at desc);

alter table public.exam_attempts enable row level security;

create policy "exam_attempts_select_own" on public.exam_attempts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "exam_attempts_insert_own" on public.exam_attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);

-- ───────────────────────────────── grants ───────────────────────────────────
-- Strip the project's broad default privileges, then grant exactly what the
-- app needs. anon gets nothing.

revoke all on table public.exam_attempts from anon, authenticated;
grant select, insert on table public.exam_attempts to authenticated;
