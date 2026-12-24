-- ============================================================================
-- Anime Souls Wiki -> Social Hub v2
-- Migration 002: Comments, XP Events, Leaderboard RPC, Titles, Pinned Posts,
--                and Supabase Storage bucket (profile-media, Lv 3+ upload)
-- ============================================================================

-- 1. PROFILES: equippable title + custom uploaded banner URL
alter table public.profiles
  add column if not exists title_id text not null default 'novato',
  add column if not exists custom_banner_url text;

-- 2. COMMUNITY POSTS: pinned flag, comments counter, expanded types
alter table public.community_posts
  add column if not exists is_pinned boolean not null default false,
  add column if not exists comments_count integer not null default 0;

alter table public.community_posts
  drop constraint if exists community_posts_type_check;

alter table public.community_posts
  add constraint community_posts_type_check
  check (type in ('tip', 'team', 'question', 'showcase'));

create index if not exists idx_community_posts_pinned_hot
  on public.community_posts (is_pinned desc, upvotes_count desc, comments_count desc, created_at desc);

-- 3. POST COMMENTS
create table if not exists public.post_comments (
  id uuid primary key default gen_random_uuid(),
  post_id uuid not null references public.community_posts (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(trim(content)) between 2 and 1200),
  upvotes_count integer not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists idx_post_comments_post_created
  on public.post_comments (post_id, created_at asc);

alter table public.post_comments enable row level security;

create policy "post_comments_select_public" on public.post_comments
  for select using (true);

create policy "post_comments_insert_auth" on public.post_comments
  for insert with check (auth.uid() = user_id);

create policy "post_comments_delete_own_or_staff" on public.post_comments
  for delete using (auth.uid() = user_id or public.is_staff(auth.uid()));

-- 4. XP EVENTS (powers 7-day, 30-day & all-time leaderboard)
create table if not exists public.xp_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  amount integer not null,
  reason text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_xp_events_created_user
  on public.xp_events (created_at desc, user_id);

alter table public.xp_events enable row level security;

create policy "xp_events_select_public" on public.xp_events
  for select using (true);

-- 5. VOTES: allow voting on comments as well
alter table public.votes
  drop constraint if exists votes_target_type_check;

alter table public.votes
  add constraint votes_target_type_check
  check (target_type in ('tier_list', 'post', 'comment'));

-- Update vote sync trigger to support comments + record xp_events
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
  elsif v_target_type = 'comment' then
    update public.post_comments
      set upvotes_count = greatest(0, upvotes_count + delta)
      where id = v_target_id
      returning user_id into v_author_id;
  end if;

  if v_author_id is not null then
    update public.profiles
      set reputation = greatest(0, reputation + delta),
          xp = greatest(0, xp + (delta * 10))
      where id = v_author_id;

    insert into public.xp_events (user_id, amount, reason)
    values (v_author_id, delta * 10, 'like_' || v_target_type);
  end if;

  return coalesce(new, old);
end;
$$;

-- Update creation XP trigger to log xp_events too
create or replace function public.reward_creation_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  pts integer := 0;
begin
  if tg_table_name = 'tier_lists' then
    pts := 25;
  elsif tg_table_name = 'community_posts' then
    pts := 15;
  elsif tg_table_name = 'post_comments' then
    pts := 5;
  end if;

  if pts > 0 then
    update public.profiles set xp = xp + pts where id = new.user_id;
    insert into public.xp_events (user_id, amount, reason)
    values (new.user_id, pts, 'create_' || tg_table_name);
  end if;

  return new;
end;
$$;

-- Sync comments_count on community_posts + reward +5 XP on comment insert
create or replace function public.sync_comment_counts()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if tg_op = 'INSERT' then
    update public.community_posts
      set comments_count = comments_count + 1
      where id = new.post_id;
    return new;
  elsif tg_op = 'DELETE' then
    update public.community_posts
      set comments_count = greatest(0, comments_count - 1)
      where id = old.post_id;
    return old;
  end if;
  return null;
end;
$$;

drop trigger if exists trg_post_comments_count on public.post_comments;
create trigger trg_post_comments_count
  after insert or delete on public.post_comments
  for each row execute function public.sync_comment_counts();

drop trigger if exists trg_post_comments_xp on public.post_comments;
create trigger trg_post_comments_xp
  after insert on public.post_comments
  for each row execute function public.reward_creation_xp();

-- 6. LEADERBOARD RPC (7d, 30d, all)
create or replace function public.get_xp_leaderboard(period_days integer default null)
returns table (
  id uuid,
  username text,
  avatar_url text,
  role text,
  frame_id text,
  title_id text,
  total_xp integer,
  period_xp bigint,
  reputation integer
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id,
    p.username,
    p.avatar_url,
    p.role,
    p.frame_id,
    p.title_id,
    p.xp as total_xp,
    case
      when period_days is null then p.xp::bigint
      else coalesce((
        select sum(e.amount)::bigint
        from public.xp_events e
        where e.user_id = p.id
          and e.created_at >= now() - make_interval(days => period_days)
      ), 0)
    end as period_xp,
    p.reputation
  from public.profiles p
  order by period_xp desc, p.xp desc, p.created_at asc
  limit 100;
$$;

-- 7. STORAGE BUCKET: profile-media (public read, Lv 3+ / 40+ XP or staff upload, 2MB max)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'profile-media',
  'profile-media',
  true,
  2097152,
  array['image/png', 'image/jpeg', 'image/webp']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "profile_media_public_read" on storage.objects;
create policy "profile_media_public_read" on storage.objects
  for select using (bucket_id = 'profile-media');

drop policy if exists "profile_media_lv3_insert" on storage.objects;
create policy "profile_media_lv3_insert" on storage.objects
  for insert with check (
    bucket_id = 'profile-media'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
    and exists (
      select 1 from public.profiles
      where id = auth.uid()
        and (xp >= 40 or role in ('mod', 'admin'))
    )
  );

drop policy if exists "profile_media_lv3_update" on storage.objects;
create policy "profile_media_lv3_update" on storage.objects
  for update using (
    bucket_id = 'profile-media'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "profile_media_lv3_delete" on storage.objects;
create policy "profile_media_lv3_delete" on storage.objects
  for delete using (
    bucket_id = 'profile-media'
    and auth.uid() is not null
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff(auth.uid()))
  );
