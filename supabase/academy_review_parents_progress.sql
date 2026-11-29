-- Digital Valley Academy database (applied 2026-11-29 as migrations academy_families_progress and academy_lessons_v3).
-- Lessons now live in public.academy_lessons (the older kv_lessons table is no longer used).
create table if not exists public.academy_lessons (
  key text primary key check (key ~ '^[a-z]+_[0-9]{1,2}_[0-3]_[0-2]$'),
  data jsonb not null, model text,
  status text not null default 'pending' check (status in ('pending','approved')),
  reviewed_by uuid, reviewed_at timestamptz, requests int not null default 1,
  created_at timestamptz not null default now());
alter table public.academy_lessons enable row level security;
create policy academy_lessons_read on public.academy_lessons for select to authenticated using (status = 'approved');
grant select on public.academy_lessons to authenticated;
create or replace function public.academy_bump(k text) returns void language sql security definer set search_path = public as
$$ update public.academy_lessons set requests = requests + 1 where key = k $$;
revoke all on function public.academy_bump(text) from public, anon, authenticated;
grant execute on function public.academy_bump(text) to service_role;
-- Families: kv_consent, kv_students, kv_progress with row level security (parents see only their own children).
-- See the migration academy_families_progress in Supabase for the full definitions.
