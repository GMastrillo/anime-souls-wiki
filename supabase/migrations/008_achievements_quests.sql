-- ============================================================================
-- Anime Souls Wiki -> Lote 2 & 3: Achievements (Bronze->Platinum),
-- Weekly Quests, Profile Checklist & Live Progress RPCs
-- Migration 008
-- ============================================================================

alter table public.profiles
  add column if not exists profile_checklist_claimed boolean not null default false;

create table if not exists public.achievements (
  id text primary key,
  category text not null check (category in ('community', 'streak', 'collection', 'progression', 'secret')),
  name_en text not null,
  name_pt text not null,
  name_es text not null,
  desc_en text not null,
  desc_pt text not null,
  desc_es text not null,
  metric text not null check (metric in (
    'posts_count', 'tier_lists_count', 'comments_count',
    'likes_received', 'streak_days', 'xp', 'shop_items_owned'
  )),
  tiers jsonb not null,
  is_secret boolean not null default false,
  sort_order integer not null default 0
);

create table if not exists public.user_achievement_claims (
  user_id uuid not null references public.profiles (id) on delete cascade,
  achievement_id text not null references public.achievements (id) on delete cascade,
  tier text not null check (tier in ('bronze', 'silver', 'gold', 'platinum')),
  claimed_at timestamptz not null default now(),
  primary key (user_id, achievement_id, tier)
);

create table if not exists public.weekly_quest_claims (
  user_id uuid not null references public.profiles (id) on delete cascade,
  week_key text not null,
  quest_id text not null,
  claimed_at timestamptz not null default now(),
  primary key (user_id, week_key, quest_id)
);

alter table public.achievements enable row level security;
alter table public.user_achievement_claims enable row level security;
alter table public.weekly_quest_claims enable row level security;

drop policy if exists "achievements_select_public" on public.achievements;
create policy "achievements_select_public" on public.achievements for select using (true);

drop policy if exists "user_ach_claims_select_public" on public.user_achievement_claims;
create policy "user_ach_claims_select_public" on public.user_achievement_claims for select using (true);

drop policy if exists "weekly_quest_claims_select_own" on public.weekly_quest_claims;
create policy "weekly_quest_claims_select_own" on public.weekly_quest_claims for select using (auth.uid() = user_id);

-- Seed Achievements (Bronze -> Silver -> Gold -> Platinum)
insert into public.achievements (id, category, name_en, name_pt, name_es, desc_en, desc_pt, desc_es, metric, tiers, is_secret, sort_order) values
  ('first_voice', 'community', 'First Voice', 'Primeira Voz', 'Primera Voz',
    'Publish posts in the Community Feed.', 'Publique posts no Feed da Comunidade.', 'Publica posts en el Feed.',
    'posts_count', '[{"tier":"bronze","target":1,"xp":20,"coins":30},{"tier":"silver","target":5,"xp":45,"coins":60},{"tier":"gold","target":15,"xp":90,"coins":120},{"tier":"platinum","target":30,"xp":180,"coins":240}]'::jsonb, false, 10),
  ('tier_architect', 'community', 'Tier Architect', 'Arquiteto de Tiers', 'Arquitecto de Tiers',
    'Publish Community Tier Lists.', 'Publique Tier Lists na Comunidade.', 'Publica Tier Lists en la Comunidad.',
    'tier_lists_count', '[{"tier":"bronze","target":1,"xp":25,"coins":40},{"tier":"silver","target":3,"xp":60,"coins":80},{"tier":"gold","target":8,"xp":120,"coins":160},{"tier":"platinum","target":20,"xp":240,"coins":320}]'::jsonb, false, 20),
  ('good_talk', 'community', 'Good Talk', 'Papo Bom', 'Buena Charla',
    'Help members by commenting on posts.', 'Ajude membros comentando nos posts.', 'Ayuda a miembros comentando posts.',
    'comments_count', '[{"tier":"bronze","target":3,"xp":15,"coins":25},{"tier":"silver","target":15,"xp":40,"coins":55},{"tier":"gold","target":40,"xp":80,"coins":110},{"tier":"platinum","target":100,"xp":160,"coins":220}]'::jsonb, false, 30),
  ('appreciated', 'community', 'Appreciated', 'Apreciado', 'Apreciado',
    'Receive Likes on your content.', 'Receba Likes nas suas publicações.', 'Recibe Likes en tu contenido.',
    'likes_received', '[{"tier":"bronze","target":1,"xp":20,"coins":30},{"tier":"silver","target":10,"xp":50,"coins":75},{"tier":"gold","target":30,"xp":110,"coins":160},{"tier":"platinum","target":75,"xp":220,"coins":300}]'::jsonb, false, 40),
  ('daily_devotion', 'streak', 'Daily Devotion', 'Sequência Diária', 'Racha Diaria',
    'Keep your daily check-in streak alive.', 'Mantenha sua sequência de check-in diário.', 'Mantén tu racha de check-in diario.',
    'streak_days', '[{"tier":"bronze","target":3,"xp":25,"coins":40},{"tier":"silver","target":7,"xp":60,"coins":90},{"tier":"gold","target":14,"xp":120,"coins":180},{"tier":"platinum","target":30,"xp":250,"coins":380}]'::jsonb, false, 50),
  ('stylish', 'collection', 'Stylish', 'Estiloso', 'Con Estilo',
    'Buy cosmetics in the Soul Shop.', 'Compre cosméticos na Soul Shop.', 'Compra cosméticos en la Soul Shop.',
    'shop_items_owned', '[{"tier":"bronze","target":1,"xp":20,"coins":25},{"tier":"silver","target":3,"xp":50,"coins":65},{"tier":"gold","target":6,"xp":100,"coins":130},{"tier":"platinum","target":12,"xp":200,"coins":260}]'::jsonb, false, 60),
  ('rising_legend', 'progression', 'Rising Legend', 'Lenda em Ascensão', 'Leyenda en Ascenso',
    'Earn total XP in the Community Hub.', 'Acumule XP total no Hub da Comunidade.', 'Acumula XP total en el Hub.',
    'xp', '[{"tier":"bronze","target":100,"xp":30,"coins":45},{"tier":"silver","target":400,"xp":70,"coins":100},{"tier":"gold","target":1000,"xp":140,"coins":200},{"tier":"platinum","target":2500,"xp":300,"coins":450}]'::jsonb, false, 70),
  ('secret_oracle', 'secret', 'Secret Oracle', 'Oráculo Secreto', 'Oráculo Secreto',
    'Reach 50 likes received across your guides.', 'Receba 50 likes somados nos seus guias.', 'Recibe 50 likes en tus guías.',
    'likes_received', '[{"tier":"gold","target":50,"xp":150,"coins":250}]'::jsonb, true, 80)
on conflict (id) do update
  set category = excluded.category,
      name_en = excluded.name_en,
      name_pt = excluded.name_pt,
      name_es = excluded.name_es,
      desc_en = excluded.desc_en,
      desc_pt = excluded.desc_pt,
      desc_es = excluded.desc_es,
      metric = excluded.metric,
      tiers = excluded.tiers,
      is_secret = excluded.is_secret,
      sort_order = excluded.sort_order;

-- Live user progress (all-time + current ISO week UTC)
create or replace function public.get_user_progress(p_user_id uuid)
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_profile record;
  v_posts integer;
  v_tiers integer;
  v_comments integer;
  v_items integer;
  v_rank integer;
  v_total_members integer;
  v_week_start timestamptz := date_trunc('week', now() at time zone 'utc');
  v_week_posts integer;
  v_week_tiers integer;
  v_week_comments integer;
  v_week_checkins integer;
  v_week_key text := to_char(now() at time zone 'utc', 'IYYY-IW');
begin
  select * into v_profile from public.profiles where id = p_user_id;
  if not found then return '{}'::jsonb; end if;

  select count(*)::integer into v_posts from public.community_posts where user_id = p_user_id;
  select count(*)::integer into v_tiers from public.tier_lists where user_id = p_user_id;
  select count(*)::integer into v_comments from public.post_comments where user_id = p_user_id;
  select count(*)::integer into v_items from public.user_inventory where user_id = p_user_id;

  select count(*)::integer into v_total_members from public.profiles;
  select (count(*) + 1)::integer into v_rank
  from public.profiles
  where xp > v_profile.xp or (xp = v_profile.xp and created_at < v_profile.created_at);

  select count(*)::integer into v_week_posts from public.community_posts where user_id = p_user_id and created_at >= v_week_start;
  select count(*)::integer into v_week_tiers from public.tier_lists where user_id = p_user_id and created_at >= v_week_start;
  select count(*)::integer into v_week_comments from public.post_comments where user_id = p_user_id and created_at >= v_week_start;
  select count(*)::integer into v_week_checkins from public.xp_events where user_id = p_user_id and reason = 'daily_checkin' and created_at >= v_week_start;

  return jsonb_build_object(
    'posts_count', v_posts,
    'tier_lists_count', v_tiers,
    'comments_count', v_comments,
    'likes_received', coalesce(v_profile.reputation, 0),
    'streak_days', coalesce(v_profile.streak_days, 0),
    'xp', coalesce(v_profile.xp, 0),
    'coins', coalesce(v_profile.coins, 0),
    'shop_items_owned', v_items,
    'rank_position', v_rank,
    'total_members', v_total_members,
    'week_key', v_week_key,
    'week_posts', v_week_posts,
    'week_tier_lists', v_week_tiers,
    'week_comments', v_week_comments,
    'week_checkins', v_week_checkins,
    'has_avatar', coalesce(v_profile.avatar_url, '') <> '',
    'has_bio', char_length(trim(coalesce(v_profile.bio, ''))) >= 5,
    'has_handle', (char_length(trim(coalesce(v_profile.roblox_username, ''))) > 0 or char_length(trim(coalesce(v_profile.discord_handle, ''))) > 0),
    'has_content', (v_posts + v_tiers) > 0,
    'profile_checklist_claimed', coalesce(v_profile.profile_checklist_claimed, false)
  );
end;
$$;

-- % of profiles who unlocked at least 1 tier of each achievement
create or replace function public.get_achievement_stats()
returns table (achievement_id text, unlocked_count bigint, total_profiles bigint)
language sql
stable
security definer
set search_path = public
as $$
  with tot as (select greatest(1, count(*))::bigint as cnt from public.profiles)
  select
    a.id as achievement_id,
    count(distinct c.user_id)::bigint as unlocked_count,
    (select cnt from tot) as total_profiles
  from public.achievements a
  left join public.user_achievement_claims c on c.achievement_id = a.id
  group by a.id;
$$;

-- Claim Achievement Tier RPC (server-validated)
create or replace function public.claim_achievement_tier(p_achievement_id text, p_tier text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_ach record;
  v_tier_obj jsonb;
  v_target integer;
  v_xp integer;
  v_coins integer;
  v_prog jsonb;
  v_current integer;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;

  select * into v_ach from public.achievements where id = p_achievement_id;
  if not found then raise exception 'Achievement not found.'; end if;

  if exists (select 1 from public.user_achievement_claims where user_id = v_uid and achievement_id = p_achievement_id and tier = p_tier) then
    raise exception 'Already claimed.';
  end if;

  select elem into v_tier_obj from jsonb_array_elements(v_ach.tiers) elem where elem->>'tier' = p_tier limit 1;
  if v_tier_obj is null then raise exception 'Tier not found.'; end if;

  v_target := (v_tier_obj->>'target')::integer;
  v_xp := (v_tier_obj->>'xp')::integer;
  v_coins := (v_tier_obj->>'coins')::integer;

  v_prog := public.get_user_progress(v_uid);
  v_current := coalesce((v_prog->>v_ach.metric)::integer, 0);

  if v_current < v_target then
    raise exception 'Achievement target not reached yet.';
  end if;

  insert into public.user_achievement_claims (user_id, achievement_id, tier)
  values (v_uid, p_achievement_id, p_tier);

  update public.profiles
    set xp = xp + v_xp,
        coins = coins + v_coins
    where id = v_uid;

  insert into public.xp_events (user_id, amount, coin_delta, reason)
  values (v_uid, v_xp, v_coins, 'achievement_' || p_achievement_id || '_' || p_tier);

  return jsonb_build_object('xp_gained', v_xp, 'coins_gained', v_coins);
end;
$$;

-- Claim Weekly Quest RPC (server-validated)
create or replace function public.claim_weekly_quest(p_quest_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prog jsonb;
  v_week_key text;
  v_val integer;
  v_target integer;
  v_xp integer;
  v_coins integer;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  v_prog := public.get_user_progress(v_uid);
  v_week_key := v_prog->>'week_key';

  if exists (select 1 from public.weekly_quest_claims where user_id = v_uid and week_key = v_week_key and quest_id = p_quest_id) then
    raise exception 'Already claimed this week.';
  end if;

  if p_quest_id = 'q_comments' then
    v_val := (v_prog->>'week_comments')::integer; v_target := 3; v_xp := 35; v_coins := 40;
  elsif p_quest_id = 'q_post' then
    v_val := (v_prog->>'week_posts')::integer; v_target := 1; v_xp := 50; v_coins := 65;
  elsif p_quest_id = 'q_tier_or_checkin' then
    v_val := greatest((v_prog->>'week_tier_lists')::integer * 5, (v_prog->>'week_checkins')::integer);
    v_target := 5; v_xp := 80; v_coins := 110;
  else
    raise exception 'Unknown quest.';
  end if;

  if v_val < v_target then
    raise exception 'Quest target not reached yet.';
  end if;

  insert into public.weekly_quest_claims (user_id, week_key, quest_id)
  values (v_uid, v_week_key, p_quest_id);

  update public.profiles set xp = xp + v_xp, coins = coins + v_coins where id = v_uid;
  insert into public.xp_events (user_id, amount, coin_delta, reason)
  values (v_uid, v_xp, v_coins, 'weekly_' || p_quest_id);

  return jsonb_build_object('xp_gained', v_xp, 'coins_gained', v_coins);
end;
$$;

-- Claim Profile Checklist RPC (one-time)
create or replace function public.claim_profile_checklist()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_prog jsonb;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  v_prog := public.get_user_progress(v_uid);

  if (v_prog->>'profile_checklist_claimed')::boolean then
    raise exception 'Already claimed.';
  end if;

  if not ((v_prog->>'has_avatar')::boolean and (v_prog->>'has_bio')::boolean and (v_prog->>'has_handle')::boolean and (v_prog->>'has_content')::boolean) then
    raise exception 'Complete all 4 checklist items first.';
  end if;

  update public.profiles
    set profile_checklist_claimed = true,
        xp = xp + 25,
        coins = coins + 40
    where id = v_uid;

  insert into public.xp_events (user_id, amount, coin_delta, reason)
  values (v_uid, 25, 40, 'profile_checklist');

  return jsonb_build_object('xp_gained', 25, 'coins_gained', 40);
end;
$$;
