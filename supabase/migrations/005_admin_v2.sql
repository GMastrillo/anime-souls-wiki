-- ============================================================================
-- Anime Souls Wiki -> Admin Panel 2.0
-- Migration 005: Ban/Mute + RLS enforcement, Global Announcements, Audit Logs,
--                and Staff RPCs (role, ban, xp, title, bulk chat purge)
-- ============================================================================

-- 1. PROFILES: ban/mute column
alter table public.profiles
  add column if not exists banned_until timestamptz,
  add column if not exists ban_reason text not null default '';

create or replace function public.is_not_banned(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select not exists (
    select 1
    from public.profiles
    where id = uid
      and banned_until is not null
      and banned_until > now()
  );
$$;

-- Enforce ban/mute on content creation tables
drop policy if exists "tier_lists_insert_auth" on public.tier_lists;
create policy "tier_lists_insert_auth" on public.tier_lists
  for insert with check (auth.uid() = user_id and public.is_not_banned(auth.uid()));

drop policy if exists "community_posts_insert_auth" on public.community_posts;
create policy "community_posts_insert_auth" on public.community_posts
  for insert with check (auth.uid() = user_id and public.is_not_banned(auth.uid()));

drop policy if exists "post_comments_insert_auth" on public.post_comments;
create policy "post_comments_insert_auth" on public.post_comments
  for insert with check (auth.uid() = user_id and public.is_not_banned(auth.uid()));

drop policy if exists "chat_messages_insert_auth" on public.chat_messages;
create policy "chat_messages_insert_auth" on public.chat_messages
  for insert with check (auth.uid() = user_id and public.is_not_banned(auth.uid()));

-- 2. GLOBAL ANNOUNCEMENTS
create table if not exists public.site_announcements (
  id uuid primary key default gen_random_uuid(),
  message text not null check (char_length(trim(message)) between 3 and 280),
  kind text not null default 'event' check (kind in ('info', 'event', 'warning')),
  link_url text,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

alter table public.site_announcements enable row level security;

drop policy if exists "announcements_select_public" on public.site_announcements;
create policy "announcements_select_public" on public.site_announcements
  for select using (true);

drop policy if exists "announcements_manage_staff" on public.site_announcements;
create policy "announcements_manage_staff" on public.site_announcements
  for all using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));

-- 3. ADMIN AUDIT LOGS
create table if not exists public.admin_audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references public.profiles (id) on delete set null,
  action text not null,
  target_type text not null,
  target_id text not null,
  details text not null default '',
  created_at timestamptz not null default now()
);

create index if not exists idx_admin_audit_logs_created
  on public.admin_audit_logs (created_at desc);

alter table public.admin_audit_logs enable row level security;

drop policy if exists "audit_logs_select_staff" on public.admin_audit_logs;
create policy "audit_logs_select_staff" on public.admin_audit_logs
  for select using (public.is_staff(auth.uid()));

drop policy if exists "audit_logs_insert_staff" on public.admin_audit_logs;
create policy "audit_logs_insert_staff" on public.admin_audit_logs
  for insert with check (public.is_staff(auth.uid()));

-- 4. ADMIN RPCS WITH AUDIT LOGGING
create or replace function public.admin_set_user_role(target_user_id uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Only admins can change roles.' using errcode = '42501';
  end if;
  if new_role not in ('user', 'mod', 'admin') then
    raise exception 'Invalid role.' using errcode = '22023';
  end if;
  update public.profiles set role = new_role where id = target_user_id;
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'set_role', 'profile', target_user_id::text, 'role -> ' || new_role);
end;
$$;

create or replace function public.admin_set_ban(target_user_id uuid, duration_hours integer, reason text default '')
returns timestamptz
language plpgsql
security definer
set search_path = public
as $$
declare
  new_until timestamptz;
begin
  if not public.is_staff(auth.uid()) then
    raise exception 'Staff access required.' using errcode = '42501';
  end if;
  if duration_hours = 0 then
    new_until := null;
  elsif duration_hours < 0 then
    new_until := '9999-12-31T23:59:59Z'::timestamptz;
  else
    new_until := now() + make_interval(hours => duration_hours);
  end if;
  update public.profiles
    set banned_until = new_until,
        ban_reason = case when new_until is null then '' else left(coalesce(reason, ''), 200) end
    where id = target_user_id;
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    case when new_until is null then 'unban' when duration_hours < 0 then 'ban_perm' else 'mute_' || duration_hours || 'h' end,
    'profile',
    target_user_id::text,
    left(coalesce(reason, ''), 200)
  );
  return new_until;
end;
$$;

create or replace function public.admin_set_xp(target_user_id uuid, new_xp integer)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clamped integer := greatest(0, new_xp);
begin
  if not public.is_staff(auth.uid()) then
    raise exception 'Staff access required.' using errcode = '42501';
  end if;
  update public.profiles set xp = clamped where id = target_user_id;
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'set_xp', 'profile', target_user_id::text, 'xp -> ' || clamped);
end;
$$;

create or replace function public.admin_set_title(target_user_id uuid, new_title text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_staff(auth.uid()) then
    raise exception 'Staff access required.' using errcode = '42501';
  end if;
  update public.profiles set title_id = new_title where id = target_user_id;
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'set_title', 'profile', target_user_id::text, 'title -> ' || new_title);
end;
$$;

create or replace function public.admin_purge_user_chat(target_user_id uuid)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  deleted_count integer := 0;
begin
  if not public.is_staff(auth.uid()) then
    raise exception 'Staff access required.' using errcode = '42501';
  end if;
  with del as (
    delete from public.chat_messages
    where user_id = target_user_id
    returning id
  )
  select count(*) into deleted_count from del;
  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (auth.uid(), 'purge_chat', 'profile', target_user_id::text, 'deleted ' || deleted_count || ' msgs');
  return deleted_count;
end;
$$;
