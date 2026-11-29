-- Digital Valley Academy: lesson review, parent consent, child profiles, synced progress
alter table public.kv_lessons drop constraint if exists kv_lessons_key_check;
alter table public.kv_lessons add constraint kv_lessons_key_check check (key ~ '^[a-z]+_[0-9]{1,2}_[0-3]_[0-2]$');
alter table public.kv_lessons add column if not exists status text not null default 'pending' check (status in ('pending','approved'));
alter table public.kv_lessons add column if not exists reviewed_by uuid;
alter table public.kv_lessons add column if not exists reviewed_at timestamptz;
alter table public.kv_lessons add column if not exists requests int not null default 1;
drop policy if exists kv_lessons_read on public.kv_lessons;
create policy kv_lessons_read on public.kv_lessons for select to authenticated using (status = 'approved');

create or replace function public.kv_bump(k text) returns void language sql security definer set search_path = public as
$$ update public.kv_lessons set requests = requests + 1 where key = k $$;
revoke all on function public.kv_bump(text) from public, anon, authenticated;
grant execute on function public.kv_bump(text) to service_role;

create table if not exists public.kv_consent (
  parent uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  version text not null,
  is_adult boolean not null check (is_adult),
  accepted_at timestamptz not null default now());
alter table public.kv_consent enable row level security;
drop policy if exists kv_consent_own on public.kv_consent;
create policy kv_consent_own on public.kv_consent for all to authenticated
  using (parent = (select auth.uid())) with check (parent = (select auth.uid()));

create table if not exists public.kv_students (
  id uuid primary key default gen_random_uuid(),
  parent uuid not null default auth.uid() references auth.users(id) on delete cascade,
  first_name text not null check (char_length(first_name) between 1 and 30),
  grade int not null check (grade between 1 and 11),
  created_at timestamptz not null default now());
create index if not exists kv_students_parent_idx on public.kv_students(parent);
alter table public.kv_students enable row level security;
drop policy if exists kv_students_own on public.kv_students;
create policy kv_students_own on public.kv_students for all to authenticated
  using (parent = (select auth.uid()))
  with check (parent = (select auth.uid()) and exists (select 1 from public.kv_consent c where c.parent = (select auth.uid())));

create table if not exists public.kv_progress (
  student uuid not null references public.kv_students(id) on delete cascade,
  unit_key text not null check (unit_key ~ '^[a-z]+-[0-9]{1,2}-[0-3]-[0-2]$'),
  heard int[] not null default '{}',
  ex int[] not null default '{}',
  quiz_best int,
  quiz_total int,
  updated_at timestamptz not null default now(),
  primary key (student, unit_key));
alter table public.kv_progress enable row level security;
drop policy if exists kv_progress_own on public.kv_progress;
create policy kv_progress_own on public.kv_progress for all to authenticated
  using (exists (select 1 from public.kv_students s where s.id = student and s.parent = (select auth.uid())))
  with check (exists (select 1 from public.kv_students s where s.id = student and s.parent = (select auth.uid())));

grant select, insert, update, delete on public.kv_consent, public.kv_students, public.kv_progress to authenticated;
