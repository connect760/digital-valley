-- Planet America · citizen SIO, slice 1: the community network.
-- Source: "Planet America SIO Technical White Paper" v1.0 (12 Dec 2026), phases 1 and 2:
--   one SIO per member, private vault, member-approved capability card, query-based discovery
--   (no enumeration, no all-to-all mesh), purpose-bound introductions with consent, block list,
--   and an append-only audit trail. No money, listings, quotes or payments in this slice.
-- Additive only: creates pa_* objects and touches nothing else. Free-tier Postgres features only.
-- Undo: drop the pa_* functions and tables (see the bottom of this file).

create extension if not exists pgcrypto;

-- ---------- tables ----------
create table if not exists public.pa_sios (               -- one persistent SIO identity per member
  id          uuid primary key default gen_random_uuid(),
  owner       uuid not null unique references auth.users(id) on delete cascade,
  handle      text not null unique default ('sio:' || substr(replace(gen_random_uuid()::text, '-', ''), 1, 16)),
  status      text not null default 'active' check (status in ('active', 'paused')),
  vault       jsonb not null default '{}'::jsonb,          -- private: goals and notes, never searchable
  version     int not null default 1,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create table if not exists public.pa_cards (              -- the member-approved public capability card
  sio_id       uuid primary key references public.pa_sios(id) on delete cascade,
  owner        uuid not null references auth.users(id) on delete cascade,
  visible      boolean not null default false,             -- off until the member publishes it
  display_name text not null check (char_length(display_name) between 1 and 60),
  region       text not null default '' check (char_length(region) <= 40),
  bio          text not null default '' check (char_length(bio) <= 280),
  offers       text[] not null default '{}',
  needs        text[] not null default '{}',
  interests    text[] not null default '{}',
  languages    text[] not null default '{}',
  open_to      text[] not null default '{}',
  fts          tsvector,
  updated_at   timestamptz not null default now()
);
create index if not exists pa_cards_fts on public.pa_cards using gin (fts) where visible;
create index if not exists pa_cards_offers on public.pa_cards using gin (offers) where visible;
create index if not exists pa_cards_needs on public.pa_cards using gin (needs) where visible;
create index if not exists pa_cards_interests on public.pa_cards using gin (interests) where visible;

create table if not exists public.pa_intros (             -- purpose-bound introduction between two SIOs
  id              uuid primary key default gen_random_uuid(),
  from_sio        uuid not null references public.pa_sios(id) on delete cascade,
  to_sio          uuid not null references public.pa_sios(id) on delete cascade,
  from_owner      uuid not null,
  to_owner        uuid not null,
  purpose         text not null check (purpose in ('mentoring', 'offer_help', 'ask_help', 'collaborate', 'event', 'neighbour', 'learning')),
  message         text not null default '' check (char_length(message) <= 500),
  shared          jsonb not null default '{}'::jsonb,       -- exactly the fields the sender approved to share
  state           text not null default 'INTRODUCTION_REQUESTED'
                    check (state in ('INTRODUCTION_REQUESTED', 'ACCEPTED', 'DECLINED', 'CANCELLED')),
  reply           text not null default '' check (char_length(reply) <= 500),
  reply_shared    jsonb not null default '{}'::jsonb,       -- what the recipient approved to share back on accept
  idempotency_key uuid not null unique,
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null default now() + interval '14 days',
  responded_at    timestamptz,
  check (from_sio <> to_sio)
);
create index if not exists pa_intros_to on public.pa_intros (to_owner, created_at desc);
create index if not exists pa_intros_from on public.pa_intros (from_owner, created_at desc);

create table if not exists public.pa_blocks (
  owner       uuid not null references auth.users(id) on delete cascade,
  blocked_sio uuid not null references public.pa_sios(id) on delete cascade,
  created_at  timestamptz not null default now(),
  primary key (owner, blocked_sio)
);

create table if not exists public.pa_rate (               -- per-member quotas (white paper 6.5, 9.5)
  owner        uuid not null,
  action       text not null,
  window_start timestamptz not null default now(),
  hits         int not null default 0,
  primary key (owner, action)
);

create table if not exists public.pa_audit (              -- append-only: no update or delete policy exists
  id       bigint generated always as identity primary key,
  owner    uuid not null,
  action   text not null,
  resource text not null default '',
  detail   jsonb not null default '{}'::jsonb,
  at       timestamptz not null default now()
);
create index if not exists pa_audit_owner on public.pa_audit (owner, at desc);

-- ---------- row level security ----------
alter table public.pa_sios   enable row level security;
alter table public.pa_cards  enable row level security;
alter table public.pa_intros enable row level security;
alter table public.pa_blocks enable row level security;
alter table public.pa_rate   enable row level security;
alter table public.pa_audit  enable row level security;

drop policy if exists pa_sios_own on public.pa_sios;
create policy pa_sios_own on public.pa_sios for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

-- Cards: only the owner reads the table. Everyone else sees cards only through pa_discover / pa_matches,
-- which are query-based, capped and rate-limited, so nobody can list every member.
drop policy if exists pa_cards_own on public.pa_cards;
create policy pa_cards_own on public.pa_cards for all to authenticated
  using (owner = (select auth.uid()))
  with check (owner = (select auth.uid()) and exists (select 1 from public.pa_sios s where s.id = sio_id and s.owner = (select auth.uid())));

drop policy if exists pa_intros_parties on public.pa_intros;
create policy pa_intros_parties on public.pa_intros for select to authenticated
  using (from_owner = (select auth.uid()) or to_owner = (select auth.uid()));

drop policy if exists pa_blocks_own on public.pa_blocks;
create policy pa_blocks_own on public.pa_blocks for all to authenticated
  using (owner = (select auth.uid())) with check (owner = (select auth.uid()));

drop policy if exists pa_audit_own on public.pa_audit;
create policy pa_audit_own on public.pa_audit for select to authenticated using (owner = (select auth.uid()));
-- pa_rate has RLS on and no policies: only the security-definer functions below touch it.

-- ---------- helpers ----------
create or replace function public.pa_tags(a text[], max_n int default 12) returns text[]
language sql immutable set search_path = '' as $$
  select coalesce(array_agg(t order by first_pos), '{}') from (
    select t, min(pos) as first_pos from (
      select left(lower(btrim(regexp_replace(x, '\s+', ' ', 'g'))), 40) as t, pos
      from unnest(coalesce(a, '{}')) with ordinality as u(x, pos)
    ) s where t <> '' group by t order by min(pos) limit max_n
  ) d;
$$;

create or replace function public.pa_cards_before() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.offers    := public.pa_tags(new.offers);
  new.needs     := public.pa_tags(new.needs);
  new.interests := public.pa_tags(new.interests);
  new.languages := public.pa_tags(new.languages, 6);
  new.open_to   := array(select x from unnest(public.pa_tags(new.open_to, 8)) x
                         where x in ('introductions', 'mentoring', 'volunteering', 'events', 'neighbour_help', 'learning', 'collaborate'));
  new.display_name := btrim(new.display_name);
  new.region := btrim(new.region);
  new.fts := setweight(to_tsvector('simple', array_to_string(new.offers, ' ')), 'A')
          || setweight(to_tsvector('simple', array_to_string(new.needs, ' ') || ' ' || array_to_string(new.interests, ' ')), 'B')
          || setweight(to_tsvector('simple', new.bio || ' ' || new.region || ' ' || array_to_string(new.languages, ' ')), 'C');
  new.updated_at := now();
  return new;
end $$;
drop trigger if exists pa_cards_before on public.pa_cards;
create trigger pa_cards_before before insert or update on public.pa_cards for each row execute function public.pa_cards_before();

create or replace function public.pa_log(p_owner uuid, p_action text, p_resource text, p_detail jsonb default '{}'::jsonb) returns void
language sql security definer set search_path = '' as $$
  insert into public.pa_audit (owner, action, resource, detail) values (p_owner, p_action, coalesce(p_resource, ''), coalesce(p_detail, '{}'::jsonb));
$$;

create or replace function public.pa_audit_changes() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_table_name = 'pa_sios' then
    perform public.pa_log(coalesce(new.owner, old.owner),
      case tg_op when 'INSERT' then 'member.sio.provisioned' when 'DELETE' then 'member.sio.terminated' else 'member.sio.updated' end,
      coalesce(new.handle, old.handle));
  else
    perform public.pa_log(coalesce(new.owner, old.owner),
      case when tg_op = 'DELETE' then 'agent.capability.removed'
           when new.visible and (tg_op = 'INSERT' or not old.visible) then 'agent.capability.published'
           when not new.visible and tg_op = 'UPDATE' and old.visible then 'agent.capability.hidden'
           else 'agent.capability.updated' end,
      coalesce(new.sio_id, old.sio_id)::text);
  end if;
  return null;
end $$;
drop trigger if exists pa_sios_audit on public.pa_sios;
create trigger pa_sios_audit after insert or update or delete on public.pa_sios for each row execute function public.pa_audit_changes();
drop trigger if exists pa_cards_audit on public.pa_cards;
create trigger pa_cards_audit after insert or update or delete on public.pa_cards for each row execute function public.pa_audit_changes();

create or replace function public.pa_rate_hit(p_action text, p_max int, p_window interval) returns void
language plpgsql security definer set search_path = '' as $$
declare uid uuid := auth.uid(); n int;
begin
  insert into public.pa_rate as r (owner, action, window_start, hits) values (uid, p_action, now(), 1)
  on conflict (owner, action) do update set
    hits = case when r.window_start < now() - p_window then 1 else r.hits + 1 end,
    window_start = case when r.window_start < now() - p_window then now() else r.window_start end
  returning hits into n;
  if n > p_max then
    perform public.pa_log(uid, 'security.policy.denied', p_action, jsonb_build_object('reason', 'rate_limit'));
    raise exception 'pa_rate_limited: too many % requests, try again later', p_action using errcode = 'P0001';
  end if;
end $$;

create or replace function public.pa_my_sio() returns uuid
language sql stable security definer set search_path = '' as $$
  select id from public.pa_sios where owner = auth.uid() and status = 'active';
$$;

-- ---------- discovery (Level A: read-only, no side effects beyond quota) ----------
create or replace function public.pa_discover(q text default null, p_region text default null, p_open_to text default null, lim int default 12)
returns table (sio_id uuid, handle text, display_name text, region text, bio text, offers text[], needs text[],
               interests text[], languages text[], open_to text[], score real)
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.pa_my_sio(); tsq tsquery; qq text := nullif(btrim(coalesce(q, '')), '');
begin
  if me is null then raise exception 'pa_no_sio: create your SIO first' using errcode = 'P0001'; end if;
  if qq is null and nullif(btrim(coalesce(p_region, '')), '') is null and p_open_to is null then
    raise exception 'pa_query_required: say what you are looking for' using errcode = 'P0001';
  end if;
  perform public.pa_rate_hit('discover', 120, interval '10 minutes');
  if qq is not null then
    select to_tsquery('simple', string_agg(w || ':*', ' | ')) into tsq
    from (select regexp_split_to_table(lower(regexp_replace(qq, '[^[:alnum:][:space:]]', ' ', 'g')), '\s+') w) s where length(w) > 1;
  end if;
  -- Bounded work, like a fixed-width chip pipeline: rank at most 400 candidates per query, so cost stays flat as the network grows.
  return query
    with cand as (
      select c.* from public.pa_cards c
      where c.visible and c.sio_id <> me
        and (tsq is null or c.fts @@ tsq)
        and (p_open_to is null or p_open_to = any (c.open_to))
        and (qq is not null or p_region is null or lower(c.region) = lower(btrim(p_region)))
      limit 400
    )
    select c.sio_id, s.handle, c.display_name, c.region, c.bio, c.offers, c.needs, c.interests, c.languages, c.open_to,
           (coalesce(ts_rank(c.fts, tsq), 0) + case when p_region is not null and lower(c.region) = lower(btrim(p_region)) then .3 else 0 end)::real
    from cand c join public.pa_sios s on s.id = c.sio_id and s.status = 'active'
    where not exists (select 1 from public.pa_blocks b where (b.owner = auth.uid() and b.blocked_sio = c.sio_id)
                                                        or (b.owner = c.owner and b.blocked_sio = me))
    order by 11 desc, c.updated_at desc
    limit least(greatest(coalesce(lim, 12), 1), 20);
end $$;

-- Reciprocal matching: my needs against their offers, my offers against their needs, shared interests, same region.
create or replace function public.pa_matches(lim int default 12)
returns table (sio_id uuid, handle text, display_name text, region text, bio text, offers text[], needs text[],
               interests text[], languages text[], open_to text[], score real, they_offer text[], they_need text[], shared_interests text[])
language plpgsql stable security definer set search_path = '' as $$
declare me uuid := public.pa_my_sio(); mine public.pa_cards;
begin
  if me is null then raise exception 'pa_no_sio: create your SIO first' using errcode = 'P0001'; end if;
  select * into mine from public.pa_cards where pa_cards.sio_id = me;
  if mine.sio_id is null then return; end if;
  perform public.pa_rate_hit('matches', 60, interval '10 minutes');
  return query
    with m as (
      select c.*, s.handle,
        array(select unnest(c.offers) intersect select unnest(mine.needs)) as t_offer,
        array(select unnest(c.needs) intersect select unnest(mine.offers)) as t_need,
        array(select unnest(c.interests) intersect select unnest(mine.interests)) as t_int
      from (select * from public.pa_cards c0
            where c0.visible and c0.sio_id <> me
              and (c0.offers && mine.needs or c0.needs && mine.offers or c0.interests && mine.interests)
            limit 600) c                              -- bounded candidate set (see pa_discover)
      join public.pa_sios s on s.id = c.sio_id and s.status = 'active'
      where not exists (select 1 from public.pa_blocks b where (b.owner = auth.uid() and b.blocked_sio = c.sio_id)
                                                          or (b.owner = c.owner and b.blocked_sio = me))
    )
    select m.sio_id, m.handle, m.display_name, m.region, m.bio, m.offers, m.needs, m.interests, m.languages, m.open_to,
           (2 * cardinality(m.t_offer) + 2 * cardinality(m.t_need) + cardinality(m.t_int)
             + case when mine.region <> '' and lower(m.region) = lower(mine.region) then 1 else 0 end)::real,
           m.t_offer, m.t_need, m.t_int
    from m order by 11 desc, m.updated_at desc
    limit least(greatest(coalesce(lim, 12), 1), 20);
end $$;

-- ---------- introductions (Level C: sent only after the member approves exactly what is shared) ----------
create or replace function public.pa_request_intro(p_to_sio uuid, p_purpose text, p_message text, p_share text[],
                                                   p_contact text default '', p_idempotency_key uuid default gen_random_uuid())
returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := public.pa_my_sio(); mine public.pa_cards; target public.pa_cards; existing uuid; snap jsonb := '{}'::jsonb; new_id uuid;
begin
  if me is null then raise exception 'pa_no_sio: create your SIO first' using errcode = 'P0001'; end if;
  select id into existing from public.pa_intros where idempotency_key = p_idempotency_key and from_owner = auth.uid();
  if existing is not null then return existing; end if;               -- retry-safe
  select * into mine from public.pa_cards where sio_id = me;
  select * into target from public.pa_cards where sio_id = p_to_sio and visible;
  if target.sio_id is null or target.sio_id = me then raise exception 'pa_not_found: that SIO is not available' using errcode = 'P0001'; end if;
  if not ('introductions' = any (target.open_to)) then raise exception 'pa_closed: this member is not taking introductions' using errcode = 'P0001'; end if;
  if exists (select 1 from public.pa_blocks b where (b.owner = target.owner and b.blocked_sio = me) or (b.owner = auth.uid() and b.blocked_sio = p_to_sio)) then
    raise exception 'pa_not_found: that SIO is not available' using errcode = 'P0001';
  end if;
  if exists (select 1 from public.pa_intros where from_sio = me and to_sio = p_to_sio and state = 'INTRODUCTION_REQUESTED' and expires_at > now()) then
    raise exception 'pa_pending: you already have an introduction waiting with this member' using errcode = 'P0001';
  end if;
  perform public.pa_rate_hit('introduce', 20, interval '1 day');
  -- data minimisation: copy only the fields the member ticked, from their own card
  if mine.sio_id is not null then
    if 'display_name' = any (p_share) then snap := snap || jsonb_build_object('display_name', mine.display_name); end if;
    if 'region'       = any (p_share) then snap := snap || jsonb_build_object('region', mine.region); end if;
    if 'bio'          = any (p_share) then snap := snap || jsonb_build_object('bio', mine.bio); end if;
    if 'offers'       = any (p_share) then snap := snap || jsonb_build_object('offers', to_jsonb(mine.offers)); end if;
    if 'needs'        = any (p_share) then snap := snap || jsonb_build_object('needs', to_jsonb(mine.needs)); end if;
    if 'interests'    = any (p_share) then snap := snap || jsonb_build_object('interests', to_jsonb(mine.interests)); end if;
  end if;
  if 'contact' = any (p_share) and nullif(btrim(coalesce(p_contact, '')), '') is not null then
    snap := snap || jsonb_build_object('contact', left(btrim(p_contact), 120));
  end if;
  insert into public.pa_intros (from_sio, to_sio, from_owner, to_owner, purpose, message, shared, idempotency_key)
  values (me, p_to_sio, auth.uid(), target.owner, p_purpose, left(coalesce(p_message, ''), 500), snap, p_idempotency_key)
  returning id into new_id;
  perform public.pa_log(auth.uid(), 'agent.introduction.requested', new_id::text,
    jsonb_build_object('to', p_to_sio, 'purpose', p_purpose, 'fields_shared', (select coalesce(jsonb_agg(k), '[]') from jsonb_object_keys(snap) k)));
  perform public.pa_log(target.owner, 'agent.introduction.received', new_id::text, jsonb_build_object('from', me, 'purpose', p_purpose));
  return new_id;
end $$;

create or replace function public.pa_respond_intro(p_id uuid, p_accept boolean, p_reply text default '', p_share text[] default '{}', p_contact text default '')
returns text
language plpgsql security definer set search_path = '' as $$
declare i public.pa_intros; mine public.pa_cards; snap jsonb := '{}'::jsonb; st text;
begin
  select * into i from public.pa_intros where id = p_id and to_owner = auth.uid() for update;
  if i.id is null then raise exception 'pa_not_found: introduction not found' using errcode = 'P0001'; end if;
  if i.state <> 'INTRODUCTION_REQUESTED' then raise exception 'pa_closed: this introduction is already %', lower(i.state) using errcode = 'P0001'; end if;
  if i.expires_at <= now() then raise exception 'pa_expired: this introduction has expired' using errcode = 'P0001'; end if;
  st := case when p_accept then 'ACCEPTED' else 'DECLINED' end;
  if p_accept then
    select * into mine from public.pa_cards where sio_id = i.to_sio;
    if 'display_name' = any (p_share) then snap := snap || jsonb_build_object('display_name', mine.display_name); end if;
    if 'region'       = any (p_share) then snap := snap || jsonb_build_object('region', mine.region); end if;
    if 'bio'          = any (p_share) then snap := snap || jsonb_build_object('bio', mine.bio); end if;
    if 'contact' = any (p_share) and nullif(btrim(coalesce(p_contact, '')), '') is not null then
      snap := snap || jsonb_build_object('contact', left(btrim(p_contact), 120));
    end if;
  end if;
  update public.pa_intros set state = st, reply = left(coalesce(p_reply, ''), 500), reply_shared = snap, responded_at = now() where id = p_id;
  perform public.pa_log(auth.uid(), case when p_accept then 'agent.introduction.accepted' else 'agent.introduction.declined' end, p_id::text,
    jsonb_build_object('fields_shared', (select coalesce(jsonb_agg(k), '[]') from jsonb_object_keys(snap) k)));
  perform public.pa_log(i.from_owner, case when p_accept then 'agent.introduction.accepted' else 'agent.introduction.declined' end, p_id::text, '{}'::jsonb);
  return st;
end $$;

create or replace function public.pa_cancel_intro(p_id uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  update public.pa_intros set state = 'CANCELLED', responded_at = now()
   where id = p_id and from_owner = auth.uid() and state = 'INTRODUCTION_REQUESTED';
  if not found then raise exception 'pa_not_found: nothing to cancel' using errcode = 'P0001'; end if;
  perform public.pa_log(auth.uid(), 'agent.introduction.cancelled', p_id::text);
  return 'CANCELLED';
end $$;

create or replace function public.pa_block(p_sio uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if public.pa_my_sio() is null then raise exception 'pa_no_sio: create your SIO first' using errcode = 'P0001'; end if;
  insert into public.pa_blocks (owner, blocked_sio) values (auth.uid(), p_sio) on conflict do nothing;
  update public.pa_intros set state = 'DECLINED', responded_at = now()
   where to_owner = auth.uid() and from_sio = p_sio and state = 'INTRODUCTION_REQUESTED';
  perform public.pa_log(auth.uid(), 'member.counterparty.blocked', p_sio::text);
end $$;

-- ---------- network pulse: aggregate counts only, tags shown only when 3 or more members use them ----------
create or replace function public.pa_network_pulse()
returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'sios', (select count(*) from public.pa_sios where status = 'active'),
    'published', (select count(*) from public.pa_cards where visible),
    'intros_accepted_30d', (select count(*) from public.pa_intros where state = 'ACCEPTED' and responded_at > now() - interval '30 days'),
    'top_interests', coalesce((select jsonb_agg(jsonb_build_object('tag', t, 'n', n) order by n desc, t)
       from (select t, count(*) n from public.pa_cards c, unnest(c.interests || c.offers) t where c.visible group by t having count(*) >= 3 order by 2 desc, 1 limit 16) x), '[]'::jsonb)
  );
$$;

-- ---------- grants ----------
revoke all on function public.pa_log(uuid, text, text, jsonb) from public, anon, authenticated;
revoke all on function public.pa_rate_hit(text, int, interval) from public, anon, authenticated;
revoke all on function public.pa_audit_changes() from public, anon, authenticated;
revoke all on function public.pa_my_sio() from public, anon;
revoke all on function public.pa_discover(text, text, text, int) from public, anon;
revoke all on function public.pa_matches(int) from public, anon;
revoke all on function public.pa_request_intro(uuid, text, text, text[], text, uuid) from public, anon;
revoke all on function public.pa_respond_intro(uuid, boolean, text, text[], text) from public, anon;
revoke all on function public.pa_cancel_intro(uuid) from public, anon;
revoke all on function public.pa_block(uuid) from public, anon;
grant execute on function public.pa_my_sio(), public.pa_discover(text, text, text, int), public.pa_matches(int),
  public.pa_request_intro(uuid, text, text, text[], text, uuid), public.pa_respond_intro(uuid, boolean, text, text[], text),
  public.pa_cancel_intro(uuid), public.pa_block(uuid) to authenticated;
grant execute on function public.pa_network_pulse() to anon, authenticated;

-- Live inbox: Supabase Realtime delivers pa_intros changes to the two parties only (RLS applies).
do $$ begin
  if exists (select 1 from pg_publication where pubname = 'supabase_realtime')
     and not exists (select 1 from pg_publication_tables where pubname = 'supabase_realtime' and tablename = 'pa_intros') then
    execute 'alter publication supabase_realtime add table public.pa_intros';
  end if;
end $$;

-- ---------- undo (run by hand only if this slice is withdrawn) ----------
-- drop function if exists public.pa_network_pulse(), public.pa_block(uuid), public.pa_cancel_intro(uuid),
--   public.pa_respond_intro(uuid, boolean, text, text[], text), public.pa_request_intro(uuid, text, text, text[], text, uuid),
--   public.pa_matches(int), public.pa_discover(text, text, text, int), public.pa_my_sio(), public.pa_rate_hit(text, int, interval),
--   public.pa_audit_changes(), public.pa_log(uuid, text, text, jsonb), public.pa_cards_before(), public.pa_tags(text[], int) cascade;
-- drop table if exists public.pa_audit, public.pa_rate, public.pa_blocks, public.pa_intros, public.pa_cards, public.pa_sios cascade;
