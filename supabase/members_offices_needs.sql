-- Digital Valley members layer (19 Dec 2026): profession on every profile, member offices in The Fifth Spire,
-- the needs board with office-agent matching and a consent step, and partner invitation codes.
-- Privacy: a need is visible only to its owner. Professionals see matching needs through dvm_leads(), without the
-- member's name or contact; health and legal needs show the category only. Contact details are shared with one
-- professional only when the member picks that professional's offer (dvm_pick_offer).

create or replace function dv_private.is_admin() returns boolean language sql stable security definer set search_path = '' as
$$ select exists(select 1 from public.dv_admins a where a.user_id = (select auth.uid())) $$;

-- Sensitive fields: the lead carries the category only.
create or replace function dv_private.sensitive(code text) returns boolean language sql immutable as
$$ select code like '62%' or code like '5411%' $$;

-- ---------------------------------------------------------------- partners
create table if not exists public.dvm_partners (
  code text primary key check (code ~ '^[A-Z0-9][A-Z0-9-]{2,23}$'),
  name text not null check (char_length(name) between 2 and 120),
  kind text not null default 'body' check (kind in ('body','practice','school','firm','federation','other')),
  profession text not null default '' check (char_length(profession) <= 120),
  member_offer text not null default '' check (char_length(member_offer) <= 300),
  status text not null default 'draft' check (status in ('draft','invited','pilot','live','paused')),
  created_at timestamptz not null default now(),
  created_by uuid default auth.uid()
);
alter table public.dvm_partners enable row level security;
create policy "partners readable when active or by admins" on public.dvm_partners for select using (status in ('pilot','live') or (select dv_private.is_admin()));
create policy "admins manage partners" on public.dvm_partners for all using ((select dv_private.is_admin())) with check ((select dv_private.is_admin()));

-- ---------------------------------------------------------------- member profile
create table if not exists public.dvm_members (
  user_id uuid primary key default auth.uid() references auth.users(id) on delete cascade,
  profession_code text check (profession_code ~ '^[0-9]{6}$'),
  profession_title text check (char_length(profession_title) <= 200),
  country text not null default '' check (char_length(country) <= 80),
  city text not null default '' check (char_length(city) <= 80),
  partner_code text references public.dvm_partners(code) on update cascade on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.dvm_members enable row level security;
create policy "members read own" on public.dvm_members for select using (user_id = (select auth.uid()));
create policy "members add own" on public.dvm_members for insert with check (user_id = (select auth.uid()));
create policy "members change own" on public.dvm_members for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- offices
create table if not exists public.dvm_offices (
  id text primary key check (id ~ '^FS-(1[0-9]|[2-4][0-9])(0[1-9]|1[0-9]|2[0-5])$'),
  member uuid not null unique references auth.users(id) on delete cascade,
  profession_code text not null check (profession_code ~ '^[0-9]{6}$'),
  profession_title text not null check (char_length(profession_title) <= 200),
  name text not null check (char_length(name) between 2 and 80),
  tagline text not null default '' check (char_length(tagline) <= 160),
  about text not null default '' check (char_length(about) <= 1500),
  serves text not null default '' check (char_length(serves) <= 200),
  remote boolean not null default true,
  hours jsonb not null default '{"days":[1,2,3,4,5],"from":"09:00","to":"17:00","len":30}',
  contact jsonb not null default '{}',
  decisions jsonb not null default '{}',
  status text not null default 'active' check (status in ('active','closed')),
  opened_at timestamptz not null default now()
);
alter table public.dvm_offices enable row level security;
create policy "offices are public" on public.dvm_offices for select using (status = 'active' or member = (select auth.uid()) or (select dv_private.is_admin()));
create policy "holder edits own office" on public.dvm_offices for update using (member = (select auth.uid()) or (select dv_private.is_admin())) with check (member = (select auth.uid()) or (select dv_private.is_admin()));
-- Holders may change the page, never the address, holder or profession code directly.
-- Holders may change the page, never the address, holder, status or opening date.
create or replace function dv_private.dvm_office_guard() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not dv_private.is_admin() then
    new.id := old.id; new.member := old.member; new.status := old.status; new.opened_at := old.opened_at;
  end if;
  return new;
end $$;
create trigger dvm_office_guard before update on public.dvm_offices for each row execute function dv_private.dvm_office_guard();

-- Opens the caller's office on the next free Fifth Spire office (floors 10 to 49, 25 offices each).
create or replace function public.dvm_open_office(p_name text, p_code text, p_title text) returns text
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); got text; f int; n int; cand text;
begin
  if me is null then raise exception 'Sign in to open your office.'; end if;
  select id into got from public.dvm_offices where member = me;
  if got is not null then return got; end if;
  if p_code !~ '^[0-9]{6}$' then raise exception 'Choose your profession first.'; end if;
  perform pg_advisory_xact_lock(hashtext('dvm_open_office'));
  for f in 10..49 loop
    for n in 1..25 loop
      cand := 'FS-' || lpad(f::text, 2, '0') || lpad(n::text, 2, '0');
      continue when cand = 'FS-2007';
      continue when exists(select 1 from public.dvm_offices o where o.id = cand);
      continue when exists(select 1 from public.dv_docs d where d.col = 'offices' and d.id = cand);
      insert into public.dvm_offices(id, member, profession_code, profession_title, name)
        values (cand, me, p_code, left(coalesce(p_title, ''), 200), left(coalesce(nullif(trim(p_name), ''), 'New office'), 80));
      insert into public.dvm_members(user_id, profession_code, profession_title) values (me, p_code, left(p_title, 200))
        on conflict (user_id) do update set profession_code = excluded.profession_code, profession_title = excluded.profession_title, updated_at = now();
      return cand;
    end loop;
  end loop;
  raise exception 'All 1,000 offices in The Fifth Spire are taken. GIP will open more space soon.';
end $$;

-- ---------------------------------------------------------------- needs board
create table if not exists public.dvm_needs (
  id uuid primary key default gen_random_uuid(),
  owner uuid not null default auth.uid() references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 5 and 1000),
  profession_code text not null check (profession_code ~ '^[0-9]{6}$'),
  profession_title text not null check (char_length(profession_title) <= 200),
  mode text not null default 'either' check (mode in ('remote','in_person','either')),
  place text not null default '' check (char_length(place) <= 120),
  by_when date,
  max_offers int not null default 5 check (max_offers between 1 and 10),
  status text not null default 'open' check (status in ('open','matched','closed')),
  created_at timestamptz not null default now(),
  expires_at timestamptz not null default now() + interval '7 days'
);
create index if not exists dvm_needs_open on public.dvm_needs (profession_code, expires_at) where status = 'open';
alter table public.dvm_needs enable row level security;
create policy "owner reads needs" on public.dvm_needs for select using (owner = (select auth.uid()));
create policy "owner posts needs" on public.dvm_needs for insert with check (owner = (select auth.uid()) and status = 'open' and expires_at <= now() + interval '8 days');
create policy "owner deletes needs" on public.dvm_needs for delete using (owner = (select auth.uid()));
-- Renew (7 more days) and close go through functions, so a need cannot be stretched or reopened by hand.

create or replace function public.dvm_renew_need(p_id uuid) returns void language sql security definer set search_path = '' as
$$ update public.dvm_needs set expires_at = now() + interval '7 days' where id = p_id and owner = (select auth.uid()) and status = 'open' $$;
create or replace function public.dvm_close_need(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.dvm_needs set status = 'closed' where id = p_id and owner = (select auth.uid()) and status = 'open';
  update public.dvm_offers set status = 'declined' where need_id = p_id and status = 'offered' and exists(select 1 from public.dvm_needs n where n.id = p_id and n.owner = (select auth.uid()));
end $$;

-- ---------------------------------------------------------------- offers and introductions
create table if not exists public.dvm_offers (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.dvm_needs(id) on delete cascade,
  office_id text not null references public.dvm_offices(id) on delete cascade,
  pro uuid not null default auth.uid() references auth.users(id) on delete cascade,
  message text not null check (char_length(message) between 5 and 1000),
  times text not null default '' check (char_length(times) <= 300),
  status text not null default 'offered' check (status in ('offered','picked','declined','withdrawn')),
  created_at timestamptz not null default now(),
  unique (need_id, pro)
);
alter table public.dvm_offers enable row level security;
create policy "pro or need owner reads offers" on public.dvm_offers for select using (pro = (select auth.uid()) or exists(select 1 from public.dvm_needs n where n.id = need_id and n.owner = (select auth.uid())));

create table if not exists public.dvm_introductions (
  id uuid primary key default gen_random_uuid(),
  need_id uuid not null references public.dvm_needs(id) on delete cascade,
  offer_id uuid not null unique references public.dvm_offers(id) on delete cascade,
  pro uuid not null references auth.users(id) on delete cascade,
  member uuid not null references auth.users(id) on delete cascade,
  member_name text not null default '',
  member_email text not null default '',
  need_body text not null default '',
  created_at timestamptz not null default now()
);
alter table public.dvm_introductions enable row level security;
create policy "both sides read their introduction" on public.dvm_introductions for select using (pro = (select auth.uid()) or member = (select auth.uid()));

-- The office agent: open needs for the caller's office profession, without the member's identity.
create or replace function public.dvm_leads() returns table (
  need_id uuid, profession_title text, summary text, category_only boolean, mode text, place text, by_when date,
  created_at timestamptz, expires_at timestamptz, offers int, max_offers int, my_offer text, asked_this_week int)
language sql stable security definer set search_path = '' as $$
  with me as (select o.profession_code code from public.dvm_offices o where o.member = (select auth.uid()) and o.status = 'active')
  select n.id, n.profession_title,
         case when dv_private.sensitive(n.profession_code) then null else n.body end,
         dv_private.sensitive(n.profession_code), n.mode, n.place, n.by_when, n.created_at, n.expires_at,
         (select count(*)::int from public.dvm_offers x where x.need_id = n.id and x.status <> 'withdrawn'), n.max_offers,
         (select x.status from public.dvm_offers x where x.need_id = n.id and x.pro = (select auth.uid())),
         (select count(*)::int from public.dvm_needs w where w.profession_code = n.profession_code and w.created_at > now() - interval '7 days')
  from public.dvm_needs n join me on me.code = n.profession_code
  where n.status = 'open' and n.expires_at > now() and n.owner <> (select auth.uid())
  order by n.created_at desc limit 100
$$;

create or replace function public.dvm_make_offer(p_need uuid, p_message text, p_times text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); off record; nd record; got uuid;
begin
  select * into off from public.dvm_offices where member = me and status = 'active';
  if off is null then raise exception 'Open your office first.'; end if;
  select * into nd from public.dvm_needs where id = p_need for update;
  if nd is null or nd.status <> 'open' or nd.expires_at <= now() then raise exception 'This need is no longer open.'; end if;
  if nd.owner = me then raise exception 'This is your own need.'; end if;
  if nd.profession_code <> off.profession_code then raise exception 'This need is for another profession.'; end if;
  if (select count(*) from public.dvm_offers x where x.need_id = p_need and x.status <> 'withdrawn' and x.pro <> me) >= nd.max_offers then raise exception 'This need already has all the offers it takes.'; end if;
  insert into public.dvm_offers(need_id, office_id, pro, message, times) values (p_need, off.id, me, left(p_message, 1000), left(coalesce(p_times, ''), 300))
    on conflict (need_id, pro) do update set message = excluded.message, times = excluded.times, status = 'offered' where public.dvm_offers.status in ('offered','withdrawn')
    returning id into got;
  if got is null then raise exception 'This offer was already answered.'; end if;
  return got;
end $$;
create or replace function public.dvm_withdraw_offer(p_offer uuid) returns void language sql security definer set search_path = '' as
$$ update public.dvm_offers set status = 'withdrawn' where id = p_offer and pro = (select auth.uid()) and status = 'offered' $$;

-- Consent: the member picks one offer. Only then is their name and email shared, with that professional only.
create or replace function public.dvm_pick_offer(p_offer uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); o record; nd record; nm text; em text;
begin
  select * into o from public.dvm_offers where id = p_offer for update;
  if o is null then raise exception 'Offer not found.'; end if;
  select * into nd from public.dvm_needs where id = o.need_id for update;
  if nd.owner <> me then raise exception 'Only the member who posted the need can pick an offer.'; end if;
  if nd.status <> 'open' or o.status <> 'offered' then raise exception 'This offer can no longer be picked.'; end if;
  select coalesce((select p.name from public.dv_profiles p where p.id = me), ''), coalesce(u.email, '') into nm, em from auth.users u where u.id = me;
  update public.dvm_offers set status = case when id = p_offer then 'picked' else 'declined' end where need_id = nd.id and status = 'offered';
  update public.dvm_needs set status = 'matched' where id = nd.id;
  insert into public.dvm_introductions(need_id, offer_id, pro, member, member_name, member_email, need_body) values (nd.id, p_offer, o.pro, me, nm, em, nd.body);
end $$;

-- Aggregate measures for GIP and partners: counts only, never people.
create or replace function public.dvm_stats() returns table (profession_title text, members int, offices int, needs_7d int, offers_7d int, matches_7d int)
language sql stable security definer set search_path = '' as $$
  select t.title, 
    (select count(*)::int from public.dvm_members m where m.profession_code = t.code),
    (select count(*)::int from public.dvm_offices o where o.profession_code = t.code and o.status = 'active'),
    (select count(*)::int from public.dvm_needs n where n.profession_code = t.code and n.created_at > now() - interval '7 days'),
    (select count(*)::int from public.dvm_offers x join public.dvm_needs n on n.id = x.need_id where n.profession_code = t.code and x.created_at > now() - interval '7 days'),
    (select count(*)::int from public.dvm_introductions i join public.dvm_needs n on n.id = i.need_id where n.profession_code = t.code and i.created_at > now() - interval '7 days')
  from (select distinct profession_code code, profession_title title from public.dvm_offices
        union select distinct profession_code, profession_title from public.dvm_needs
        union select distinct profession_code, profession_title from public.dvm_members where profession_code is not null) t
  where (select dv_private.is_admin())
$$;
create or replace function public.dvm_partner_stats() returns table (code text, name text, status text, signups int, offices int)
language sql stable security definer set search_path = '' as $$
  select p.code, p.name, p.status,
    (select count(*)::int from public.dvm_members m where m.partner_code = p.code),
    (select count(*)::int from public.dvm_members m join public.dvm_offices o on o.member = m.user_id where m.partner_code = p.code)
  from public.dvm_partners p where (select dv_private.is_admin()) order by p.created_at
$$;

-- Grants (this project does not grant new tables to the API roles by default).
grant select on public.dvm_partners, public.dvm_offices to anon, authenticated;
grant select on public.dvm_members, public.dvm_needs, public.dvm_offers, public.dvm_introductions to authenticated;
grant insert, update on public.dvm_members to authenticated;
grant update (name, tagline, about, serves, remote, hours, contact, decisions, profession_code, profession_title) on public.dvm_offices to authenticated;
grant insert, delete on public.dvm_needs to authenticated;
grant insert, update, delete on public.dvm_partners to authenticated;
grant execute on function public.dvm_open_office(text,text,text), public.dvm_leads(), public.dvm_renew_need(uuid), public.dvm_close_need(uuid),
  public.dvm_make_offer(uuid,text,text), public.dvm_withdraw_offer(uuid), public.dvm_pick_offer(uuid), public.dvm_stats(), public.dvm_partner_stats() to authenticated;
grant usage on schema dv_private to authenticated, anon;
grant execute on function dv_private.is_admin(), dv_private.sensitive(text) to authenticated, anon;
