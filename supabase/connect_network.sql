-- Digital Valley Connect: the members' professional network.
-- Additive only. Every table is cn_*, RLS on, no anonymous access.
-- One community model shared with Digital Bricks Studio: profession communities are
-- cn_groups rows with kind = 'profession', keyed by the NAICS code the studio and
-- members.html already use (cn_professions holds the 1,000 published professions).

create table if not exists public.cn_professions (
  code text primary key,
  title text not null,
  position int not null,
  sector text not null
);

create table if not exists public.cn_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null check (char_length(display_name) between 2 and 60),
  headline text not null default '' check (char_length(headline) <= 120),
  profession_code text references public.cn_professions(code),
  country text not null default '' check (char_length(country) <= 60),
  city text not null default '' check (char_length(city) <= 60),
  about text not null default '' check (char_length(about) <= 2000),
  skills text[] not null default '{}' check (cardinality(skills) <= 20),
  languages text[] not null default '{}' check (cardinality(languages) <= 12),
  open_to text[] not null default '{}' check (open_to <@ array['collaborate','hire','be_hired','mentor','be_mentored','invest','partner']::text[]),
  pronouns text not null default '' check (char_length(pronouns) <= 30),
  website text not null default '' check (website = '' or website ~ '^https://[^\s<>"]{3,200}$'),
  hue int not null default 38 check (hue between 0 and 359),
  visibility text not null default 'members' check (visibility in ('members','connections')),
  allow_requests text not null default 'everyone' check (allow_requests in ('everyone','profession','nobody')),
  messages_from text not null default 'connections' check (messages_from in ('connections','nobody')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.cn_verifications (
  user_id uuid primary key references auth.users(id) on delete cascade,
  level text not null check (level in ('verified','gip_team','partner')),
  note text not null default '',
  verified_by uuid references auth.users(id),
  verified_at timestamptz not null default now()
);

create table if not exists public.cn_connections (
  id uuid primary key default gen_random_uuid(),
  requester uuid not null references auth.users(id) on delete cascade,
  addressee uuid not null references auth.users(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','accepted')),
  note text not null default '' check (char_length(note) <= 300),
  created_at timestamptz not null default now(),
  responded_at timestamptz,
  check (requester <> addressee)
);
create unique index if not exists cn_connections_pair on public.cn_connections (least(requester,addressee), greatest(requester,addressee));
create index if not exists cn_connections_addressee on public.cn_connections (addressee, status);

create table if not exists public.cn_blocks (
  blocker uuid not null references auth.users(id) on delete cascade,
  blocked uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker, blocked),
  check (blocker <> blocked)
);

create table if not exists public.cn_groups (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('profession','member')),
  profession_code text references public.cn_professions(code),
  name text not null check (char_length(name) between 3 and 80),
  about text not null default '' check (char_length(about) <= 1000),
  privacy text not null default 'open' check (privacy in ('open','request')),
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  check ((kind = 'profession') = (profession_code is not null))
);
create unique index if not exists cn_groups_profession on public.cn_groups (profession_code) where kind = 'profession';

create table if not exists public.cn_group_members (
  group_id uuid not null references public.cn_groups(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner','moderator','member')),
  status text not null default 'active' check (status in ('active','pending')),
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);
create index if not exists cn_group_members_user on public.cn_group_members (user_id);

create table if not exists public.cn_posts (
  id uuid primary key default gen_random_uuid(),
  author uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 3000),
  audience text not null default 'members' check (audience in ('members','connections','group')),
  group_id uuid references public.cn_groups(id) on delete cascade,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  edited_at timestamptz,
  check ((audience = 'group') = (group_id is not null))
);
create index if not exists cn_posts_created on public.cn_posts (created_at desc);
create index if not exists cn_posts_group on public.cn_posts (group_id, created_at desc);
create index if not exists cn_posts_author on public.cn_posts (author, created_at desc);

create table if not exists public.cn_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.cn_posts(id) on delete cascade,
  author uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 1500),
  hidden boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists cn_comments_post on public.cn_comments (post_id, created_at);

create table if not exists public.cn_reactions (
  post_id uuid not null references public.cn_posts(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('appreciate','insightful','support','celebrate')),
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

create table if not exists public.cn_messages (
  id uuid primary key default gen_random_uuid(),
  sender uuid not null references auth.users(id) on delete cascade,
  recipient uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(btrim(body)) between 1 and 2000),
  created_at timestamptz not null default now(),
  read_at timestamptz,
  check (sender <> recipient)
);
create index if not exists cn_messages_pair on public.cn_messages (least(sender,recipient), greatest(sender,recipient), created_at desc);
create index if not exists cn_messages_unread on public.cn_messages (recipient) where read_at is null;

create table if not exists public.cn_reports (
  id uuid primary key default gen_random_uuid(),
  reporter uuid not null references auth.users(id) on delete cascade,
  target_kind text not null check (target_kind in ('person','post','comment','message','group')),
  target_id uuid not null,
  reason text not null check (reason in ('spam','harassment','hate','impersonation','scam','unsafe','other')),
  details text not null default '' check (char_length(details) <= 1000),
  status text not null default 'open' check (status in ('open','actioned','dismissed')),
  handled_by uuid references auth.users(id),
  handled_at timestamptz,
  created_at timestamptz not null default now()
);
create unique index if not exists cn_reports_once on public.cn_reports (reporter, target_kind, target_id) where status = 'open';

alter table public.cn_professions enable row level security;
alter table public.cn_profiles enable row level security;
alter table public.cn_verifications enable row level security;
alter table public.cn_connections enable row level security;
alter table public.cn_blocks enable row level security;
alter table public.cn_groups enable row level security;
alter table public.cn_group_members enable row level security;
alter table public.cn_posts enable row level security;
alter table public.cn_comments enable row level security;
alter table public.cn_reactions enable row level security;
alter table public.cn_messages enable row level security;
alter table public.cn_reports enable row level security;

-- Direct table access is read-mostly and narrow; writes that need checks go through the functions below.
revoke all on public.cn_professions, public.cn_profiles, public.cn_verifications, public.cn_connections, public.cn_blocks,
  public.cn_groups, public.cn_group_members, public.cn_posts, public.cn_comments, public.cn_reactions, public.cn_messages, public.cn_reports from anon, authenticated;
grant select on public.cn_professions to anon, authenticated;
create policy cn_professions_read on public.cn_professions for select using (true);
grant select, insert, update on public.cn_profiles to authenticated;
grant select, insert, delete on public.cn_blocks to authenticated;

-- Helpers (security definer, fixed search path).
create or replace function public.cn_blocked(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cn_blocks where (blocker = a and blocked = b) or (blocker = b and blocked = a));
$$;
create or replace function public.cn_connected(a uuid, b uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cn_connections where status = 'accepted' and least(requester,addressee) = least(a,b) and greatest(requester,addressee) = greatest(a,b));
$$;
create or replace function public.cn_can_see(viewer uuid, target uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select viewer is not null and (viewer = target or (
    not public.cn_blocked(viewer, target)
    and exists (select 1 from public.cn_profiles p where p.id = target and (p.visibility = 'members' or public.cn_connected(viewer, target)))));
$$;
create or replace function public.cn_in_group(g uuid, u uuid) returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.cn_group_members where group_id = g and user_id = u and status = 'active');
$$;
create or replace function public.cn_group_role(g uuid, u uuid) returns text language sql stable security definer set search_path = '' as $$
  select role from public.cn_group_members where group_id = g and user_id = u and status = 'active';
$$;

create policy cn_profiles_read on public.cn_profiles for select to authenticated using (public.cn_can_see((select auth.uid()), id));
create policy cn_profiles_insert on public.cn_profiles for insert to authenticated with check (id = (select auth.uid()));
create policy cn_profiles_update on public.cn_profiles for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));
create policy cn_blocks_own on public.cn_blocks for select to authenticated using (blocker = (select auth.uid()));
create policy cn_blocks_add on public.cn_blocks for insert to authenticated with check (blocker = (select auth.uid()));
create policy cn_blocks_remove on public.cn_blocks for delete to authenticated using (blocker = (select auth.uid()));

create or replace function public.cn_touch() returns trigger language plpgsql set search_path = '' as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists cn_profiles_touch on public.cn_profiles;
create trigger cn_profiles_touch before update on public.cn_profiles for each row execute function public.cn_touch();

-- Blocking removes any connection between the two people.
create or replace function public.cn_after_block() returns trigger language plpgsql security definer set search_path = '' as $$
begin
  delete from public.cn_connections where least(requester,addressee) = least(new.blocker,new.blocked) and greatest(requester,addressee) = greatest(new.blocker,new.blocked);
  return new;
end $$;
drop trigger if exists cn_blocks_after on public.cn_blocks;
create trigger cn_blocks_after after insert on public.cn_blocks for each row execute function public.cn_after_block();

create or replace function public.cn_daily_limit(tbl text, col text, lim int) returns void language plpgsql security definer set search_path = '' as $$
declare n int;
begin
  execute format('select count(*) from public.%I where %I = $1 and created_at > now() - interval ''1 day''', tbl, col) into n using auth.uid();
  if n >= lim then raise exception 'Daily limit reached. You can do this again tomorrow.' using errcode = 'P0001'; end if;
end $$;
revoke all on function public.cn_daily_limit(text,text,int) from public, anon, authenticated;

create or replace function public.cn_me_required() returns uuid language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.cn_profiles where id = me) then raise exception 'Create your profile first.' using errcode = 'P0001'; end if;
  return me;
end $$;
revoke all on function public.cn_me_required() from public, anon;

-- A person card, as the viewer may see it.
create or replace function public.cn_card(viewer uuid, p public.cn_profiles) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'id', p.id, 'name', p.display_name, 'headline', p.headline, 'profession_code', p.profession_code,
    'profession', (select title from public.cn_professions where code = p.profession_code),
    'country', p.country, 'city', p.city, 'hue', p.hue, 'pronouns', p.pronouns, 'open_to', to_jsonb(p.open_to),
    'verified', (select level from public.cn_verifications v where v.user_id = p.id),
    'email_confirmed', (select u.email_confirmed_at is not null from auth.users u where u.id = p.id),
    'connection', case when viewer = p.id then 'self' else (
      select case when c.status = 'accepted' then 'connected' when c.requester = viewer then 'sent' else 'received' end
      from public.cn_connections c where least(c.requester,c.addressee) = least(viewer,p.id) and greatest(c.requester,c.addressee) = greatest(viewer,p.id)) end,
    'connection_id', (select c.id from public.cn_connections c where least(c.requester,c.addressee) = least(viewer,p.id) and greatest(c.requester,c.addressee) = greatest(viewer,p.id)),
    'joined', p.created_at);
$$;
revoke all on function public.cn_card(uuid, public.cn_profiles) from public, anon, authenticated;

create or replace function public.cn_profile(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); p public.cn_profiles; c jsonb;
begin
  select * into p from public.cn_profiles where id = p_id;
  if p.id is null or not public.cn_can_see(me, p_id) then return null; end if;
  c := public.cn_card(me, p);
  return c || jsonb_build_object('about', p.about, 'skills', to_jsonb(p.skills), 'languages', to_jsonb(p.languages), 'website', p.website,
    'connections', (select count(*) from public.cn_connections where status = 'accepted' and p_id in (requester, addressee)),
    'mutual', (select count(*) from public.cn_connections a join public.cn_connections b on b.status = 'accepted' and a.status = 'accepted'
        and (case when a.requester = me then a.addressee else a.requester end) = (case when b.requester = p_id then b.addressee else b.requester end)
        where me in (a.requester, a.addressee) and p_id in (b.requester, b.addressee) and me <> p_id),
    'can_message', me <> p_id and p.messages_from = 'connections' and public.cn_connected(me, p_id),
    'can_request', me <> p_id and p.allow_requests <> 'nobody' and (p.allow_requests = 'everyone' or exists (select 1 from public.cn_profiles m where m.id = me and m.profession_code = p.profession_code)),
    'blocked_by_me', exists (select 1 from public.cn_blocks where blocker = me and blocked = p_id),
    'groups', coalesce((select jsonb_agg(jsonb_build_object('id', g.id, 'name', g.name, 'kind', g.kind) order by g.name) from public.cn_group_members gm join public.cn_groups g on g.id = gm.group_id
        where gm.user_id = p_id and gm.status = 'active' and (g.privacy = 'open' or public.cn_in_group(g.id, me))), '[]'::jsonb));
end $$;

create or replace function public.cn_people(p_q text default '', p_profession text default null, p_country text default '', p_open_to text default '', p_limit int default 24, p_offset int default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); q text := nullif(btrim(coalesce(p_q,'')), '');
begin
  if me is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(public.cn_card(me, x.prof) order by x.same desc, (x.prof).created_at desc)
    from (select p as prof, (p.profession_code is not distinct from (select m.profession_code from public.cn_profiles m where m.id = me)) same from public.cn_profiles p where p.id <> me and public.cn_can_see(me, p.id)
      and (q is null or p.display_name ilike '%' || q || '%' or p.headline ilike '%' || q || '%' or array_to_string(p.skills, ' ') ilike '%' || q || '%'
           or exists (select 1 from public.cn_professions pr where pr.code = p.profession_code and pr.title ilike '%' || q || '%'))
      and (p_profession is null or p.profession_code = p_profession)
      and (coalesce(p_country,'') = '' or p.country = p_country)
      and (coalesce(p_open_to,'') = '' or p_open_to = any(p.open_to))
      order by p.created_at desc limit least(greatest(p_limit,1),60) offset greatest(p_offset,0)) x), '[]'::jsonb);
end $$;

-- People the viewer may know: same profession, same country, or friends of connections.
create or replace function public.cn_suggestions(p_limit int default 8) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); mine public.cn_profiles;
begin
  select * into mine from public.cn_profiles where id = me;
  if mine.id is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(public.cn_card(me, x.prof) || jsonb_build_object('why', x.why) order by x.score desc, (x.prof).created_at desc) from (
    select p as prof, (case when p.profession_code = mine.profession_code then 3 else 0 end + case when p.country <> '' and p.country = mine.country then 2 else 0 end
      + (select count(*) from public.cn_connections a join public.cn_connections b on a.status='accepted' and b.status='accepted'
          and (case when a.requester = me then a.addressee else a.requester end) = (case when b.requester = p.id then b.addressee else b.requester end)
          where me in (a.requester,a.addressee) and p.id in (b.requester,b.addressee))) score,
      case when p.profession_code = mine.profession_code then 'Same profession' when p.country <> '' and p.country = mine.country then 'Also in ' || p.country else 'New to Connect' end why
    from public.cn_profiles p where p.id <> me and public.cn_can_see(me, p.id)
      and not exists (select 1 from public.cn_connections c where least(c.requester,c.addressee) = least(me,p.id) and greatest(c.requester,c.addressee) = greatest(me,p.id))
    order by 2 desc, p.created_at desc limit least(greatest(p_limit,1),24)) x), '[]'::jsonb);
end $$;

-- Connections.
create or replace function public.cn_request(p_to uuid, p_note text default '') returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required(); t public.cn_profiles; existing public.cn_connections;
begin
  select * into t from public.cn_profiles where id = p_to;
  if t.id is null or p_to = me or not public.cn_can_see(me, p_to) then raise exception 'This member can''t be found.' using errcode = 'P0001'; end if;
  select * into existing from public.cn_connections where least(requester,addressee) = least(me,p_to) and greatest(requester,addressee) = greatest(me,p_to);
  if existing.id is not null then
    if existing.status = 'pending' and existing.addressee = me then
      update public.cn_connections set status = 'accepted', responded_at = now() where id = existing.id;
      return jsonb_build_object('status', 'connected');
    end if;
    return jsonb_build_object('status', case when existing.status = 'accepted' then 'connected' else 'sent' end);
  end if;
  if t.allow_requests = 'nobody' or (t.allow_requests = 'profession' and not exists (select 1 from public.cn_profiles m where m.id = me and m.profession_code = t.profession_code)) then
    raise exception 'This member isn''t taking connection requests right now.' using errcode = 'P0001';
  end if;
  perform public.cn_daily_limit('cn_connections', 'requester', 30);
  if (select count(*) from public.cn_connections where requester = me and status = 'pending') >= 100 then
    raise exception 'You have 100 requests waiting. Withdraw some before sending more.' using errcode = 'P0001';
  end if;
  insert into public.cn_connections (requester, addressee, note) values (me, p_to, left(btrim(coalesce(p_note,'')), 300));
  return jsonb_build_object('status', 'sent');
end $$;

create or replace function public.cn_respond(p_id uuid, p_accept boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required();
begin
  if p_accept then
    update public.cn_connections set status = 'accepted', responded_at = now() where id = p_id and addressee = me and status = 'pending';
  else
    delete from public.cn_connections where id = p_id and addressee = me and status = 'pending';
  end if;
  if not found then raise exception 'That request is no longer waiting.' using errcode = 'P0001'; end if;
end $$;

-- Withdraw a request you sent, or remove a connection.
create or replace function public.cn_disconnect(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  delete from public.cn_connections where id = p_id and (requester = me or (addressee = me and status = 'accepted'));
end $$;

create or replace function public.cn_network() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return null; end if;
  return jsonb_build_object(
    'received', coalesce((select jsonb_agg(public.cn_card(me, p) || jsonb_build_object('note', c.note, 'at', c.created_at) order by c.created_at desc)
        from public.cn_connections c join public.cn_profiles p on p.id = c.requester where c.addressee = me and c.status = 'pending' and not public.cn_blocked(me, p.id)), '[]'::jsonb),
    'sent', coalesce((select jsonb_agg(public.cn_card(me, p) || jsonb_build_object('at', c.created_at) order by c.created_at desc)
        from public.cn_connections c join public.cn_profiles p on p.id = c.addressee where c.requester = me and c.status = 'pending'), '[]'::jsonb),
    'connections', coalesce((select jsonb_agg(public.cn_card(me, p) || jsonb_build_object('since', c.responded_at) order by p.display_name)
        from public.cn_connections c join public.cn_profiles p on p.id = case when c.requester = me then c.addressee else c.requester end
        where me in (c.requester, c.addressee) and c.status = 'accepted'), '[]'::jsonb));
end $$;

-- Groups and profession communities.
create or replace function public.cn_group_card(me uuid, g public.cn_groups) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', g.id, 'kind', g.kind, 'name', g.name, 'about', g.about, 'privacy', g.privacy, 'profession_code', g.profession_code,
    'sector', (select sector from public.cn_professions where code = g.profession_code),
    'members', (select count(*) from public.cn_group_members where group_id = g.id and status = 'active'),
    'posts', (select count(*) from public.cn_posts where group_id = g.id and not hidden),
    'my_role', (select case when status = 'pending' then 'pending' else role end from public.cn_group_members where group_id = g.id and user_id = me),
    'created_at', g.created_at);
$$;
revoke all on function public.cn_group_card(uuid, public.cn_groups) from public, anon, authenticated;

create or replace function public.cn_community(p_code text) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.cn_groups; pr public.cn_professions;
begin
  select * into pr from public.cn_professions where code = p_code;
  if pr.code is null then return null; end if;
  select * into g from public.cn_groups where kind = 'profession' and profession_code = p_code;
  if g.id is null then
    if me is null then return jsonb_build_object('kind','profession','name',pr.title,'profession_code',pr.code,'sector',pr.sector,'members',0,'posts',0); end if;
    insert into public.cn_groups (kind, profession_code, name, about, privacy)
      values ('profession', pr.code, pr.title, 'The Digital Valley community for ' || pr.title || '. Join to talk shop, share work and find collaborators in your profession.', 'open')
      on conflict do nothing;
    select * into g from public.cn_groups where kind = 'profession' and profession_code = p_code;
  end if;
  return public.cn_group_card(me, g);
end $$;

create or replace function public.cn_group(p_id uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.cn_groups;
begin
  if me is null then return null; end if;
  select * into g from public.cn_groups where id = p_id;
  if g.id is null then return null; end if;
  return public.cn_group_card(me, g) || jsonb_build_object(
    'people', case when g.privacy = 'open' or public.cn_in_group(g.id, me) then coalesce((select jsonb_agg(public.cn_card(me, p) || jsonb_build_object('role', gm.role) order by gm.role <> 'owner', gm.role <> 'moderator', gm.joined_at)
      from (select * from public.cn_group_members where group_id = g.id and status = 'active' order by joined_at limit 60) gm join public.cn_profiles p on p.id = gm.user_id where public.cn_can_see(me, p.id)), '[]'::jsonb) else '[]'::jsonb end,
    'pending', case when public.cn_group_role(g.id, me) in ('owner','moderator') then coalesce((select jsonb_agg(public.cn_card(me, p)) from public.cn_group_members gm join public.cn_profiles p on p.id = gm.user_id where gm.group_id = g.id and gm.status = 'pending'), '[]'::jsonb) else '[]'::jsonb end);
end $$;

create or replace function public.cn_groups_list(p_q text default '', p_mine boolean default false, p_sector text default '', p_limit int default 30, p_offset int default 0)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); q text := nullif(btrim(coalesce(p_q,'')), '');
begin
  if me is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(public.cn_group_card(me, x.grp) order by x.mc desc, (x.grp).created_at desc) from (
    select g as grp, (select count(*) from public.cn_group_members m where m.group_id = g.id and m.status = 'active') mc from public.cn_groups g
    where (not p_mine or exists (select 1 from public.cn_group_members m where m.group_id = g.id and m.user_id = me))
      and (q is null or g.name ilike '%' || q || '%' or g.about ilike '%' || q || '%')
      and (coalesce(p_sector,'') = '' or exists (select 1 from public.cn_professions pr where pr.code = g.profession_code and pr.sector = p_sector))
    order by 2 desc, g.created_at desc limit least(greatest(p_limit,1),60) offset greatest(p_offset,0)) x), '[]'::jsonb);
end $$;

create or replace function public.cn_create_group(p_name text, p_about text, p_privacy text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required(); gid uuid;
begin
  if (select count(*) from public.cn_groups where created_by = me and created_at > now() - interval '1 day') >= 3 then
    raise exception 'You can start up to 3 groups a day.' using errcode = 'P0001';
  end if;
  insert into public.cn_groups (kind, name, about, privacy, created_by) values ('member', btrim(p_name), btrim(coalesce(p_about,'')), case when p_privacy = 'request' then 'request' else 'open' end, me) returning id into gid;
  insert into public.cn_group_members (group_id, user_id, role) values (gid, me, 'owner');
  return gid;
end $$;

create or replace function public.cn_join(p_group uuid) returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required(); g public.cn_groups; st text;
begin
  select * into g from public.cn_groups where id = p_group;
  if g.id is null then raise exception 'That group no longer exists.' using errcode = 'P0001'; end if;
  st := case when g.privacy = 'request' then 'pending' else 'active' end;
  insert into public.cn_group_members (group_id, user_id, status) values (g.id, me, st) on conflict (group_id, user_id) do nothing;
  return (select case when status = 'pending' then 'pending' else role end from public.cn_group_members where group_id = g.id and user_id = me);
end $$;

create or replace function public.cn_leave(p_group uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if public.cn_group_role(p_group, me) = 'owner' and (select count(*) from public.cn_group_members where group_id = p_group and role = 'owner' and status = 'active') = 1
     and (select count(*) from public.cn_group_members where group_id = p_group and status = 'active') > 1 then
    raise exception 'Make another member an owner before you leave.' using errcode = 'P0001';
  end if;
  delete from public.cn_group_members where group_id = p_group and user_id = me;
end $$;

-- Owners and moderators: approve or turn away a join request, remove someone, or change a role.
create or replace function public.cn_moderate_member(p_group uuid, p_user uuid, p_action text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); my text := public.cn_group_role(p_group, me); their text := public.cn_group_role(p_group, p_user);
begin
  if my not in ('owner','moderator') and not public.dv_is_admin() then raise exception 'Only the group''s owners and moderators can do that.' using errcode = 'P0001'; end if;
  if p_action = 'approve' then update public.cn_group_members set status = 'active', joined_at = now() where group_id = p_group and user_id = p_user and status = 'pending';
  elsif p_action in ('decline','remove') then
    if their = 'owner' and my <> 'owner' then raise exception 'A moderator can''t remove an owner.' using errcode = 'P0001'; end if;
    delete from public.cn_group_members where group_id = p_group and user_id = p_user and user_id <> me;
  elsif p_action in ('moderator','member','owner') then
    if my <> 'owner' and not public.dv_is_admin() then raise exception 'Only an owner can change roles.' using errcode = 'P0001'; end if;
    update public.cn_group_members set role = p_action where group_id = p_group and user_id = p_user and status = 'active';
  else raise exception 'Unknown action.' using errcode = 'P0001'; end if;
end $$;

-- Posts, comments and reactions.
create or replace function public.cn_can_read_post(me uuid, p public.cn_posts) returns boolean language sql stable security definer set search_path = '' as $$
  select me is not null and not p.hidden and not public.cn_blocked(me, p.author) and (
    p.author = me or p.audience = 'members'
    or (p.audience = 'connections' and public.cn_connected(me, p.author))
    or (p.audience = 'group' and (public.cn_in_group(p.group_id, me) or exists (select 1 from public.cn_groups g where g.id = p.group_id and g.privacy = 'open'))));
$$;
revoke all on function public.cn_can_read_post(uuid, public.cn_posts) from public, anon, authenticated;

create or replace function public.cn_post_card(me uuid, p public.cn_posts) returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('id', p.id, 'body', p.body, 'audience', p.audience, 'created_at', p.created_at, 'edited_at', p.edited_at,
    'author', (select public.cn_card(me, a) from public.cn_profiles a where a.id = p.author),
    'group', (select jsonb_build_object('id', g.id, 'name', g.name, 'kind', g.kind, 'profession_code', g.profession_code) from public.cn_groups g where g.id = p.group_id),
    'reactions', coalesce((select jsonb_object_agg(kind, n) from (select kind, count(*) n from public.cn_reactions r where r.post_id = p.id group by kind) x), '{}'::jsonb),
    'my_reaction', (select kind from public.cn_reactions r where r.post_id = p.id and r.user_id = me),
    'comments', (select count(*) from public.cn_comments c where c.post_id = p.id and not c.hidden and not public.cn_blocked(me, c.author)),
    'mine', p.author = me,
    'can_moderate', p.group_id is not null and public.cn_group_role(p.group_id, me) in ('owner','moderator'));
$$;
revoke all on function public.cn_post_card(uuid, public.cn_posts) from public, anon, authenticated;

create or replace function public.cn_feed(p_scope text default 'all', p_group uuid default null, p_author uuid default null, p_before timestamptz default null, p_limit int default 20)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(public.cn_post_card(me, x.post) order by (x.post).created_at desc) from (
    select p as post from public.cn_posts p
    where public.cn_can_read_post(me, p) and (p_before is null or p.created_at < p_before)
      and (p_group is null or p.group_id = p_group)
      and (p_author is null or p.author = p_author)
      and (p_group is not null or p_author is not null or (case p_scope
        when 'network' then p.author = me or public.cn_connected(me, p.author)
        when 'groups' then p.group_id is not null and public.cn_in_group(p.group_id, me)
        else p.group_id is null or public.cn_in_group(p.group_id, me) end))
    order by p.created_at desc limit least(greatest(p_limit,1),40)) x), '[]'::jsonb);
end $$;

create or replace function public.cn_create_post(p_body text, p_audience text default 'members', p_group uuid default null) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required(); pid uuid;
begin
  if p_group is not null and not public.cn_in_group(p_group, me) then raise exception 'Join the group to post in it.' using errcode = 'P0001'; end if;
  perform public.cn_daily_limit('cn_posts', 'author', 20);
  insert into public.cn_posts (author, body, audience, group_id)
    values (me, btrim(p_body), case when p_group is not null then 'group' when p_audience = 'connections' then 'connections' else 'members' end, p_group) returning id into pid;
  return pid;
end $$;

create or replace function public.cn_edit_post(p_id uuid, p_body text) returns void language plpgsql security definer set search_path = '' as $$
begin
  update public.cn_posts set body = btrim(p_body), edited_at = now() where id = p_id and author = auth.uid();
  if not found then raise exception 'You can only edit your own posts.' using errcode = 'P0001'; end if;
end $$;

create or replace function public.cn_delete_post(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); p public.cn_posts;
begin
  select * into p from public.cn_posts where id = p_id;
  if p.id is null then return; end if;
  if p.author = me then delete from public.cn_posts where id = p_id;
  elsif (p.group_id is not null and public.cn_group_role(p.group_id, me) in ('owner','moderator')) or public.dv_is_admin() then update public.cn_posts set hidden = true where id = p_id;
  else raise exception 'You can only remove your own posts.' using errcode = 'P0001'; end if;
end $$;

create or replace function public.cn_react(p_post uuid, p_kind text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required(); p public.cn_posts;
begin
  select * into p from public.cn_posts where id = p_post;
  if p.id is null or not public.cn_can_read_post(me, p) then raise exception 'That post is no longer available.' using errcode = 'P0001'; end if;
  if p_kind is null or p_kind = '' then delete from public.cn_reactions where post_id = p_post and user_id = me;
  else insert into public.cn_reactions (post_id, user_id, kind) values (p_post, me, p_kind) on conflict (post_id, user_id) do update set kind = excluded.kind, created_at = now(); end if;
end $$;

create or replace function public.cn_comments_for(p_post uuid) returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid(); p public.cn_posts;
begin
  select * into p from public.cn_posts where id = p_post;
  if p.id is null or not public.cn_can_read_post(me, p) then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', c.id, 'body', c.body, 'created_at', c.created_at, 'mine', c.author = me,
      'author', (select public.cn_card(me, a) from public.cn_profiles a where a.id = c.author)) order by c.created_at)
    from public.cn_comments c where c.post_id = p_post and not c.hidden and not public.cn_blocked(me, c.author)), '[]'::jsonb);
end $$;

create or replace function public.cn_comment(p_post uuid, p_body text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required(); p public.cn_posts; cid uuid;
begin
  select * into p from public.cn_posts where id = p_post;
  if p.id is null or not public.cn_can_read_post(me, p) then raise exception 'That post is no longer available.' using errcode = 'P0001'; end if;
  if p.group_id is not null and not public.cn_in_group(p.group_id, me) then raise exception 'Join the group to comment.' using errcode = 'P0001'; end if;
  perform public.cn_daily_limit('cn_comments', 'author', 100);
  insert into public.cn_comments (post_id, author, body) values (p_post, me, btrim(p_body)) returning id into cid;
  return cid;
end $$;

create or replace function public.cn_delete_comment(p_id uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c public.cn_comments; p public.cn_posts;
begin
  select * into c from public.cn_comments where id = p_id;
  if c.id is null then return; end if;
  select * into p from public.cn_posts where id = c.post_id;
  if c.author = me or p.author = me then delete from public.cn_comments where id = p_id;
  elsif (p.group_id is not null and public.cn_group_role(p.group_id, me) in ('owner','moderator')) or public.dv_is_admin() then update public.cn_comments set hidden = true where id = p_id;
  else raise exception 'You can only remove your own comments.' using errcode = 'P0001'; end if;
end $$;

-- Messages: only between connected members, never with someone either of you blocked.
create or replace function public.cn_send(p_to uuid, p_body text) returns uuid language plpgsql security definer set search_path = '' as $$
declare me uuid := public.cn_me_required(); mid uuid;
begin
  if public.cn_blocked(me, p_to) or not public.cn_connected(me, p_to) or exists (select 1 from public.cn_profiles where id = p_to and messages_from = 'nobody') then
    raise exception 'You can message a member once you are connected.' using errcode = 'P0001';
  end if;
  perform public.cn_daily_limit('cn_messages', 'sender', 300);
  insert into public.cn_messages (sender, recipient, body) values (me, p_to, btrim(p_body)) returning id into mid;
  return mid;
end $$;

create or replace function public.cn_inbox() returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return '[]'::jsonb; end if;
  return coalesce((select jsonb_agg(x order by (x->>'at') desc) from (
    select jsonb_build_object('person', public.cn_card(me, p), 'last', m.body, 'at', m.created_at, 'from_me', m.sender = me,
      'unread', (select count(*) from public.cn_messages u where u.sender = p.id and u.recipient = me and u.read_at is null)) x
    from (select distinct on (case when sender = me then recipient else sender end) * from public.cn_messages
          where me in (sender, recipient) order by case when sender = me then recipient else sender end, created_at desc) m
    join public.cn_profiles p on p.id = case when m.sender = me then m.recipient else m.sender end
    where not public.cn_blocked(me, p.id)) t), '[]'::jsonb);
end $$;

create or replace function public.cn_thread(p_with uuid, p_before timestamptz default null) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null or public.cn_blocked(me, p_with) then return '[]'::jsonb; end if;
  update public.cn_messages set read_at = now() where sender = p_with and recipient = me and read_at is null;
  return coalesce((select jsonb_agg(jsonb_build_object('id', id, 'body', body, 'at', created_at, 'mine', sender = me, 'read', read_at is not null) order by created_at) from (
    select * from public.cn_messages where least(sender,recipient) = least(me,p_with) and greatest(sender,recipient) = greatest(me,p_with)
      and (p_before is null or created_at < p_before) order by created_at desc limit 80) m), '[]'::jsonb);
end $$;

create or replace function public.cn_counts() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object(
    'requests', (select count(*) from public.cn_connections c where c.addressee = auth.uid() and c.status = 'pending' and not public.cn_blocked(auth.uid(), c.requester)),
    'unread', (select count(*) from public.cn_messages m where m.recipient = auth.uid() and m.read_at is null and not public.cn_blocked(auth.uid(), m.sender)),
    'has_profile', exists (select 1 from public.cn_profiles where id = auth.uid()),
    'admin', public.dv_is_admin());
$$;

-- Reports.
create or replace function public.cn_report(p_kind text, p_target uuid, p_reason text, p_details text default '') returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'Sign in first.' using errcode = 'P0001'; end if;
  if (select count(*) from public.cn_reports where reporter = me and created_at > now() - interval '1 day') >= 20 then
    raise exception 'You have sent 20 reports today. Our team is reviewing them.' using errcode = 'P0001';
  end if;
  insert into public.cn_reports (reporter, target_kind, target_id, reason, details) values (me, p_kind, p_target, p_reason, left(btrim(coalesce(p_details,'')), 1000))
    on conflict do nothing;
end $$;

-- Admin (Digital Valley admins only).
create or replace function public.cn_admin_reports(p_status text default 'open') returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.dv_is_admin() then raise exception 'Admins only.' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'kind', r.target_kind, 'target', r.target_id, 'reason', r.reason, 'details', r.details, 'status', r.status, 'at', r.created_at,
      'reporter', (select display_name from public.cn_profiles where id = r.reporter),
      'content', case r.target_kind when 'post' then (select body from public.cn_posts where id = r.target_id) when 'comment' then (select body from public.cn_comments where id = r.target_id)
        when 'message' then (select body from public.cn_messages where id = r.target_id and r.reporter in (sender, recipient)) when 'group' then (select name || ' · ' || about from public.cn_groups where id = r.target_id)
        when 'person' then (select display_name || ' · ' || headline from public.cn_profiles where id = r.target_id) end,
      'hidden', case r.target_kind when 'post' then (select hidden from public.cn_posts where id = r.target_id) when 'comment' then (select hidden from public.cn_comments where id = r.target_id) end)
    order by r.created_at desc) from public.cn_reports r where r.status = p_status), '[]'::jsonb);
end $$;

create or replace function public.cn_admin_resolve(p_id uuid, p_action text) returns void language plpgsql security definer set search_path = '' as $$
declare r public.cn_reports;
begin
  if not public.dv_is_admin() then raise exception 'Admins only.' using errcode = 'P0001'; end if;
  select * into r from public.cn_reports where id = p_id;
  if r.id is null then return; end if;
  if p_action = 'hide' then
    if r.target_kind = 'post' then update public.cn_posts set hidden = true where id = r.target_id;
    elsif r.target_kind = 'comment' then update public.cn_comments set hidden = true where id = r.target_id; end if;
    update public.cn_reports set status = 'actioned', handled_by = auth.uid(), handled_at = now() where target_kind = r.target_kind and target_id = r.target_id and status = 'open';
  elsif p_action = 'dismiss' then update public.cn_reports set status = 'dismissed', handled_by = auth.uid(), handled_at = now() where id = p_id;
  elsif p_action = 'actioned' then update public.cn_reports set status = 'actioned', handled_by = auth.uid(), handled_at = now() where id = p_id;
  else raise exception 'Unknown action.' using errcode = 'P0001'; end if;
end $$;

create or replace function public.cn_admin_verify(p_user uuid, p_level text, p_note text default '') returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.dv_is_admin() then raise exception 'Admins only.' using errcode = 'P0001'; end if;
  if p_level is null or p_level = '' then delete from public.cn_verifications where user_id = p_user;
  else insert into public.cn_verifications (user_id, level, note, verified_by) values (p_user, p_level, left(coalesce(p_note,''), 300), auth.uid())
    on conflict (user_id) do update set level = excluded.level, note = excluded.note, verified_by = excluded.verified_by, verified_at = now(); end if;
end $$;

create or replace function public.cn_admin_members() returns jsonb language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.dv_is_admin() then raise exception 'Admins only.' using errcode = 'P0001'; end if;
  return coalesce((select jsonb_agg(public.cn_card(auth.uid(), p) order by p.created_at desc) from public.cn_profiles p), '[]'::jsonb);
end $$;

create or replace function public.cn_stats() returns jsonb language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('members', (select count(*) from public.cn_profiles), 'professions', (select count(*) from public.cn_professions),
    'countries', (select count(distinct country) from public.cn_profiles where country <> ''), 'communities', (select count(*) from public.cn_groups where kind = 'profession'),
    'groups', (select count(*) from public.cn_groups where kind = 'member'));
$$;

-- Execute rights: signed-in members call the public functions; helpers stay private.
do $$ declare f record; begin
  for f in select p.oid::regprocedure sig, p.proname from pg_proc p where p.pronamespace = 'public'::regnamespace and p.proname like 'cn\_%' loop
    execute format('revoke all on function %s from public, anon', f.sig);
    if f.proname in ('cn_blocked','cn_connected','cn_in_group','cn_group_role','cn_daily_limit','cn_me_required','cn_card','cn_group_card','cn_can_read_post','cn_post_card') then
      execute format('revoke all on function %s from authenticated', f.sig);
    else
      execute format('grant execute on function %s to authenticated', f.sig);
    end if;
  end loop;
end $$;
grant execute on function public.cn_stats() to anon;
grant execute on function public.cn_community(text) to anon;
