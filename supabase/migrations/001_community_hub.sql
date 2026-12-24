-- ============================================================================
-- Anime Souls Wiki -> Community Hub
-- Migration 001: Profiles, Tier Lists, Community Posts, Votes, Chat & Reports
-- ============================================================================

create extension if not exists "pgcrypto";

-- ============================================================================
-- 1. PROFILES
-- ============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null unique,
  avatar_url text,
  role text not null default 'user' check (role in ('user', 'mod', 'admin')),
  reputation integer not null default 0,
  xp integer not null default 0,
  banner_id text not null default 'default',
  frame_id text not null default 'none',
  bio text not null default '' check (char_length(bio) <= 240),
  created_at timestamptz not null default now()
);

-- Helper function to check mod/admin role without infinite RLS recursion
create or replace function public.is_staff(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = uid
      and role in ('mod', 'admin')
  );
$$;

create index if not exists idx_profiles_username on public.profiles (lower(username));
create index if not exists idx_profiles_reputation on public.profiles (reputation desc);

-- Trigger: auto-create profile on auth.users signup (Discord / Google metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_name text;
  clean_name text;
  final_name text;
  raw_avatar text;
begin
  raw_name := coalesce(
    new.raw_user_meta_data ->> 'preferred_username',
    new.raw_user_meta_data ->> 'user_name',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'player'), '@', 1)
  );

  clean_name := regexp_replace(lower(trim(raw_name)), '[^a-z0-9_.-]+', '_', 'g');
  clean_name := trim(both '_' from clean_name);
  if char_length(clean_name) < 3 then
    clean_name := 'player';
  end if;

  final_name := left(clean_name, 22);
  if exists (select 1 from public.profiles where lower(username) = lower(final_name)) then
    final_name := left(clean_name, 16) || '_' || left(replace(new.id::text, '-', ''), 5);
  end if;

  raw_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );

  insert into public.profiles (id, username, avatar_url)
  values (new.id, final_name, raw_avatar)
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Prevent regular users from escalating their own role, reputation, or xp
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null and not public.is_staff(auth.uid()) then
    new.role := old.role;
    new.reputation := old.reputation;
    new.xp := old.xp;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_profile_update on public.profiles;
create trigger trg_guard_profile_update
  before update on public.profiles
  for each row execute function public.guard_profile_update();

-- ============================================================================
-- 2. TIER LISTS
-- ============================================================================
create table if not exists public.tier_lists (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title text not null check (char_length(trim(title)) between 3 and 100),
  category text not null check (category in ('pve', 'raid', 'pvp', 'beginner')),
  patch text not null default '179 Heróis (Natal)',
  tiers jsonb not null default '{"S":[],"A":[],"B":[],"C":[],"D":[]}'::jsonb,
  upvotes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_tier_lists_user on public.tier_lists (user_id);
create index if not exists idx_tier_lists_category_votes on public.tier_lists (category, upvotes_count desc, created_at desc);

-- ============================================================================
-- 3. COMMUNITY POSTS (TIPS & TEAMS)
-- ============================================================================
create table if not exists public.community_posts (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  type text not null check (type in ('tip', 'team')),
  title text not null check (char_length(trim(title)) between 3 and 120),
  content text not null check (char_length(trim(content)) between 10 and 3000),
  character_ids text[] not null default '{}',
  metadata jsonb not null default '{}'::jsonb,
  upvotes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_community_posts_user on public.community_posts (user_id);
create index if not exists idx_community_posts_type_votes on public.community_posts (type, upvotes_count desc, created_at desc);
create index if not exists idx_community_posts_characters on public.community_posts using gin (character_ids);

-- ============================================================================
-- 4. VOTES (UPVOTES + AUTO COUNTER + AUTHOR REPUTATION/XP)
-- ============================================================================
create table if not exists public.votes (
  user_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null,
  target_type text not null check (target_type in ('tier_list', 'post')),
  created_at timestamptz not null default now(),
  primary key (user_id, target_id, target_type)
);

create index if not exists idx_votes_target on public.votes (target_type, target_id);

create or replace function public.sync_vote_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  delta integer;
  v_target_id uuid;
  v_target_type text;
  v_author_id uuid;
begin
  if tg_op = 'INSERT' then
    delta := 1;
    v_target_id := new.target_id;
    v_target_type := new.target_type;
  elsif tg_op = 'DELETE' then
    delta := -1;
    v_target_id := old.target_id;
    v_target_type := old.target_type;
  else
    return null;
  end if;

  if v_target_type = 'tier_list' then
    update public.tier_lists
      set upvotes_count = greatest(0, upvotes_count + delta)
      where id = v_target_id
      returning user_id into v_author_id;
  elsif v_target_type = 'post' then
    update public.community_posts
      set upvotes_count = greatest(0, upvotes_count + delta)
      where id = v_target_id
      returning user_id into v_author_id;
  end if;

  if v_author_id is not null then
    update public.profiles
      set reputation = greatest(0, reputation + delta),
          xp = greatest(0, xp + (delta * 10))
      where id = v_author_id;
  end if;

  return coalesce(new, old);
end;
$$;

drop trigger if exists trg_votes_sync on public.votes;
create trigger trg_votes_sync
  after insert or delete on public.votes
  for each row execute function public.sync_vote_counts();

-- Reward XP on publishing a tier list (+25 XP) or community post (+15 XP)
create or replace function public.reward_creation_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_table_name = 'tier_lists' then
    update public.profiles set xp = xp + 25 where id = new.user_id;
  elsif tg_table_name = 'community_posts' then
    update public.profiles set xp = xp + 15 where id = new.user_id;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_tier_list_xp on public.tier_lists;
create trigger trg_tier_list_xp
  after insert on public.tier_lists
  for each row execute function public.reward_creation_xp();

drop trigger if exists trg_post_xp on public.community_posts;
create trigger trg_post_xp
  after insert on public.community_posts
  for each row execute function public.reward_creation_xp();

-- ============================================================================
-- 5. CHAT MESSAGES (REALTIME + ANTI-LINK + 5s SLOW MODE)
-- ============================================================================
create table if not exists public.chat_messages (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  room text not null check (room in ('geral', 'montar-time', 'duvidas')),
  content text not null check (
    char_length(trim(content)) between 1 and 400
    and content !~* '(https?://|www\.|discord\.gg/|bit\.ly/|t\.me/)'
  ),
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_room_created on public.chat_messages (room, created_at desc);
create index if not exists idx_chat_messages_user_created on public.chat_messages (user_id, created_at desc);

create or replace function public.enforce_chat_slow_mode()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  last_msg_at timestamptz;
begin
  if public.is_staff(new.user_id) then
    return new;
  end if;

  select created_at
    into last_msg_at
    from public.chat_messages
    where user_id = new.user_id
    order by created_at desc
    limit 1;

  if last_msg_at is not null and (now() - last_msg_at) < interval '5 seconds' then
    raise exception 'Aguarde 5 segundos entre mensagens.' using errcode = 'P0001';
  end if;

  return new;
end;
$$;

drop trigger if exists trg_chat_slow_mode on public.chat_messages;
create trigger trg_chat_slow_mode
  before insert on public.chat_messages
  for each row execute function public.enforce_chat_slow_mode();

-- Enable Supabase Realtime for chat_messages
do $$
begin
  if not exists (
    select 1
    from pg_publication_tables
    where pubname = 'supabase_realtime'
      and schemaname = 'public'
      and tablename = 'chat_messages'
  ) then
    alter publication supabase_realtime add table public.chat_messages;
  end if;
end;
$$;

-- ============================================================================
-- 6. REPORTS (MODERATION)
-- ============================================================================
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  target_id uuid not null,
  target_type text not null check (target_type in ('tier_list', 'post', 'chat_message')),
  reason text not null check (char_length(trim(reason)) between 3 and 500),
  status text not null default 'open' check (status in ('open', 'reviewed', 'dismissed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_reports_status on public.reports (status, created_at desc);

-- ============================================================================
-- 7. ROW LEVEL SECURITY (RLS)
-- ============================================================================
alter table public.profiles enable row level security;
alter table public.tier_lists enable row level security;
alter table public.community_posts enable row level security;
alter table public.votes enable row level security;
alter table public.chat_messages enable row level security;
alter table public.reports enable row level security;

-- PROFILES
create policy "profiles_select_public" on public.profiles
  for select using (true);

create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

create policy "profiles_update_own_or_staff" on public.profiles
  for update using (auth.uid() = id or public.is_staff(auth.uid()))
  with check (auth.uid() = id or public.is_staff(auth.uid()));

-- TIER LISTS
create policy "tier_lists_select_public" on public.tier_lists
  for select using (true);

create policy "tier_lists_insert_auth" on public.tier_lists
  for insert with check (auth.uid() = user_id);

create policy "tier_lists_update_own_or_staff" on public.tier_lists
  for update using (auth.uid() = user_id or public.is_staff(auth.uid()))
  with check (auth.uid() = user_id or public.is_staff(auth.uid()));

create policy "tier_lists_delete_own_or_staff" on public.tier_lists
  for delete using (auth.uid() = user_id or public.is_staff(auth.uid()));

-- COMMUNITY POSTS
create policy "community_posts_select_public" on public.community_posts
  for select using (true);

create policy "community_posts_insert_auth" on public.community_posts
  for insert with check (auth.uid() = user_id);

create policy "community_posts_update_own_or_staff" on public.community_posts
  for update using (auth.uid() = user_id or public.is_staff(auth.uid()))
  with check (auth.uid() = user_id or public.is_staff(auth.uid()));

create policy "community_posts_delete_own_or_staff" on public.community_posts
  for delete using (auth.uid() = user_id or public.is_staff(auth.uid()));

-- VOTES
create policy "votes_select_public" on public.votes
  for select using (true);

create policy "votes_insert_own" on public.votes
  for insert with check (auth.uid() = user_id);

create policy "votes_delete_own" on public.votes
  for delete using (auth.uid() = user_id);

-- CHAT MESSAGES
create policy "chat_messages_select_public" on public.chat_messages
  for select using (true);

create policy "chat_messages_insert_auth" on public.chat_messages
  for insert with check (auth.uid() = user_id);

create policy "chat_messages_delete_own_or_staff" on public.chat_messages
  for delete using (auth.uid() = user_id or public.is_staff(auth.uid()));

-- REPORTS
create policy "reports_select_staff_or_own" on public.reports
  for select using (auth.uid() = reporter_id or public.is_staff(auth.uid()));

create policy "reports_insert_auth" on public.reports
  for insert with check (auth.uid() = reporter_id);

create policy "reports_update_staff" on public.reports
  for update using (public.is_staff(auth.uid()))
  with check (public.is_staff(auth.uid()));
