-- ============================================================================
-- Anime Souls Wiki -> XP System v2, Anti-Cheat, Clawback & Wiki Soul Shop
-- Migration 007
-- ============================================================================

-- 1. PROFILES: Soul Coins, Check-in streak, Nick color
alter table public.profiles
  add column if not exists coins integer not null default 0,
  add column if not exists streak_days integer not null default 0,
  add column if not exists last_checkin_at timestamptz,
  add column if not exists nick_color text;

-- 2. XP EVENTS: add coin_delta, source_type, source_id for exact clawback
alter table public.xp_events
  add column if not exists coin_delta integer not null default 0,
  add column if not exists source_type text,
  add column if not exists source_id uuid;

create index if not exists idx_xp_events_source
  on public.xp_events (source_type, source_id);

-- Reconcile existing profiles.xp with xp_events so Shiro-style drift is fixed
update public.profiles p
set xp = greatest(0, coalesce((
  select sum(e.amount)::integer from public.xp_events e where e.user_id = p.id
), p.xp))
where exists (select 1 from public.xp_events e where e.user_id = p.id);

-- Seed starter coins proportionally for existing active members (1 coin per existing XP, min 0)
update public.profiles
set coins = greatest(coins, xp)
where coins = 0 and xp > 0;

-- 3. SHOP ITEMS & USER INVENTORY (Wiki-only cosmetics)
create table if not exists public.shop_items (
  id text primary key,
  category text not null check (category in ('frame', 'banner', 'title', 'nick_color')),
  name_en text not null,
  name_pt text not null,
  name_es text not null,
  rarity text not null check (rarity in ('rare', 'epic', 'mythic', 'divine', 'monarch')),
  price integer not null check (price >= 0),
  preview_value text not null,
  is_active boolean not null default true,
  sort_order integer not null default 0
);

create table if not exists public.user_inventory (
  user_id uuid not null references public.profiles (id) on delete cascade,
  item_id text not null references public.shop_items (id) on delete cascade,
  purchased_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

alter table public.shop_items enable row level security;
alter table public.user_inventory enable row level security;

drop policy if exists "shop_items_select_public" on public.shop_items;
create policy "shop_items_select_public" on public.shop_items
  for select using (true);

drop policy if exists "user_inventory_select_public" on public.user_inventory;
create policy "user_inventory_select_public" on public.user_inventory
  for select using (true);

-- Seed Shop Items (Wiki-only)
insert into public.shop_items (id, category, name_en, name_pt, name_es, rarity, price, preview_value, sort_order) values
  -- Frames
  ('frame_cyan', 'frame', 'Cyan Pulse', 'Pulso Ciano', 'Pulso Cian', 'rare', 120, '3px solid #009eec', 10),
  ('frame_crimson', 'frame', 'Crimson Oath', 'Juramento Carmesim', 'Juramento Carmesí', 'epic', 240, '3px solid #ef4444', 20),
  ('frame_aurora', 'frame', 'Aurora Prism', 'Prisma Aurora', 'Prisma Aurora', 'mythic', 420, '3px solid #38bdf8; box-shadow: 0 0 12px rgba(56,189,248,0.65)', 30),
  ('frame_solar', 'frame', 'Solar Gold', 'Ouro Solar', 'Oro Solar', 'divine', 650, '3px solid #f5c451; box-shadow: 0 0 14px rgba(245,196,81,0.7)', 40),
  ('frame_monarch', 'frame', 'Monarch Eclipse', 'Eclipse Monarch', 'Eclipse Monarch', 'monarch', 1100, '3px solid #c084fc; box-shadow: 0 0 18px rgba(192,132,252,0.85)', 50),
  -- Nick Colors
  ('color_sky', 'nick_color', 'Sky Blade', 'Lâmina Celeste', 'Hoja Celeste', 'rare', 100, '#38bdf8', 110),
  ('color_emerald', 'nick_color', 'Emerald Spirit', 'Espírito Esmeralda', 'Espíritu Esmeralda', 'rare', 100, '#34d399', 120),
  ('color_amber', 'nick_color', 'Amber Flame', 'Chama Âmbar', 'Llama Ámbar', 'epic', 220, '#fbbf24', 130),
  ('color_rose', 'nick_color', 'Rose Blossom', 'Flor Carmesim', 'Flor Carmesí', 'epic', 220, '#fb7185', 140),
  ('color_violet', 'nick_color', 'Cosmic Violet', 'Violeta Cósmico', 'Violeta Cósmico', 'mythic', 380, '#c084fc', 150),
  ('color_monarch', 'nick_color', 'Monarch Gold', 'Ouro Monarch', 'Oro Monarch', 'monarch', 850, '#fde047', 160),
  -- Titles
  ('title_strategist', 'title', 'Master Strategist', 'Estrategista Mestre', 'Estratega Maestro', 'rare', 140, '#38bdf8', 210),
  ('title_tower_climber', 'title', 'Spire Runner', 'Corredor da Torre', 'Corredor de Torre', 'epic', 260, '#fb923c', 220),
  ('title_theorycrafter', 'title', 'Theorycrafter', 'Mestre da Meta', 'Maestro del Meta', 'mythic', 450, '#c084fc', 230),
  ('title_boss_slayer', 'title', 'Nightmare Slayer', 'Caçador Nightmare', 'Cazador Nightmare', 'divine', 700, '#f5c451', 240),
  ('title_wiki_monarch', 'title', 'Wiki Monarch', 'Monarch da Wiki', 'Monarch de la Wiki', 'monarch', 1200, '#fde047', 250),
  -- Banners
  ('banner_camp', 'banner', 'Hero Camp', 'Acampamento', 'Campamento', 'rare', 180, '/assets/banners/hero_camp.jpg', 310),
  ('banner_group', 'banner', 'Squad Lineup', 'Esquadrão', 'Escuadrón', 'epic', 320, '/assets/banners/hero_group.jpg', 320)
on conflict (id) do update
  set name_en = excluded.name_en,
      name_pt = excluded.name_pt,
      name_es = excluded.name_es,
      rarity = excluded.rarity,
      price = excluded.price,
      preview_value = excluded.preview_value,
      sort_order = excluded.sort_order;

-- 4. ANTI-CHEAT: Block self-votes before insert
create or replace function public.prevent_self_vote()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_author_id uuid;
begin
  if new.target_type = 'tier_list' then
    select user_id into v_author_id from public.tier_lists where id = new.target_id;
  elsif new.target_type = 'post' then
    select user_id into v_author_id from public.community_posts where id = new.target_id;
  elsif new.target_type = 'comment' then
    select user_id into v_author_id from public.post_comments where id = new.target_id;
  end if;

  if v_author_id is not null and v_author_id = new.user_id then
    raise exception 'You cannot like your own content.';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_prevent_self_vote on public.votes;
create trigger trg_prevent_self_vote
  before insert on public.votes
  for each row execute function public.prevent_self_vote();

-- 5. CREATION REWARD TRIGGER with DAILY CAPS (anti-spam)
create or replace function public.reward_creation_xp()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_xp integer := 0;
  v_coins integer := 0;
  v_cap integer := 0;
  v_reason text := '';
  v_source_type text := '';
  v_today_count integer := 0;
begin
  if tg_table_name = 'tier_lists' then
    v_xp := 35; v_coins := 50; v_cap := 2; v_reason := 'create_tier_lists'; v_source_type := 'tier_list';
  elsif tg_table_name = 'community_posts' then
    v_xp := 20; v_coins := 30; v_cap := 3; v_reason := 'create_community_posts'; v_source_type := 'post';
  elsif tg_table_name = 'post_comments' then
    v_xp := 8; v_coins := 10; v_cap := 10; v_reason := 'create_post_comments'; v_source_type := 'comment';
  end if;

  if v_xp > 0 then
    select count(*) into v_today_count
    from public.xp_events
    where user_id = new.user_id
      and reason = v_reason
      and created_at >= date_trunc('day', now() at time zone 'utc');

    if v_today_count < v_cap then
      update public.profiles
        set xp = xp + v_xp,
            coins = coins + v_coins
        where id = new.user_id;

      insert into public.xp_events (user_id, amount, coin_delta, reason, source_type, source_id)
      values (new.user_id, v_xp, v_coins, v_reason, v_source_type, new.id);
    end if;
  end if;

  return new;
end;
$$;

-- 6. VOTE SYNC TRIGGER (XP + Coins, logs source_type & source_id)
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
          xp = greatest(0, xp + (delta * 10)),
          coins = greatest(0, coins + (delta * 15))
      where id = v_author_id;

    insert into public.xp_events (user_id, amount, coin_delta, reason, source_type, source_id)
    values (v_author_id, delta * 10, delta * 15, 'like_' || v_target_type, v_target_type, v_target_id);
  end if;

  return coalesce(new, old);
end;
$$;

-- 7. EXACT CLAWBACK TRIGGER ON DELETE (posts, tier_lists, comments)
create or replace function public.clawback_deleted_rewards()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source_type text;
  v_xp_sum integer := 0;
  v_coin_sum integer := 0;
  v_like_count integer := 0;
begin
  if tg_table_name = 'tier_lists' then
    v_source_type := 'tier_list';
  elsif tg_table_name = 'community_posts' then
    v_source_type := 'post';
  elsif tg_table_name = 'post_comments' then
    v_source_type := 'comment';
  else
    return old;
  end if;

  select
    coalesce(sum(amount), 0)::integer,
    coalesce(sum(coin_delta), 0)::integer,
    coalesce(sum(case when reason = 'like_' || v_source_type and amount > 0 then 1 when reason = 'like_' || v_source_type and amount < 0 then -1 else 0 end), 0)::integer
  into v_xp_sum, v_coin_sum, v_like_count
  from public.xp_events
  where user_id = old.user_id
    and source_type = v_source_type
    and source_id = old.id;

  if v_xp_sum <> 0 or v_coin_sum <> 0 or v_like_count > 0 then
    update public.profiles
      set xp = greatest(0, xp - greatest(0, v_xp_sum)),
          coins = greatest(0, coins - greatest(0, v_coin_sum)),
          reputation = greatest(0, reputation - greatest(0, v_like_count))
      where id = old.user_id;

    delete from public.xp_events
    where user_id = old.user_id
      and source_type = v_source_type
      and source_id = old.id;
  end if;

  -- Also remove any dangling votes targeting the deleted content
  delete from public.votes
  where target_type = v_source_type and target_id = old.id;

  return old;
end;
$$;

drop trigger if exists trg_tier_list_clawback on public.tier_lists;
create trigger trg_tier_list_clawback
  after delete on public.tier_lists
  for each row execute function public.clawback_deleted_rewards();

drop trigger if exists trg_post_clawback on public.community_posts;
create trigger trg_post_clawback
  after delete on public.community_posts
  for each row execute function public.clawback_deleted_rewards();

drop trigger if exists trg_comment_clawback on public.post_comments;
create trigger trg_comment_clawback
  after delete on public.post_comments
  for each row execute function public.clawback_deleted_rewards();

-- 8. DAILY CHECK-IN RPC (+15 XP, +30 Coins, +50 bonus every 7 streak days)
create or replace function public.claim_daily_checkin()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_last timestamptz;
  v_streak integer;
  v_today date := (now() at time zone 'utc')::date;
  v_xp integer := 15;
  v_coins integer := 30;
  v_bonus integer := 0;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select last_checkin_at, streak_days into v_last, v_streak
  from public.profiles where id = v_uid for update;

  if v_last is not null and (v_last at time zone 'utc')::date = v_today then
    raise exception 'Already checked in today.';
  end if;

  if v_last is not null and (v_last at time zone 'utc')::date = (v_today - 1) then
    v_streak := v_streak + 1;
  else
    v_streak := 1;
  end if;

  if v_streak % 7 = 0 then
    v_bonus := 50;
  end if;

  update public.profiles
    set xp = xp + v_xp,
        coins = coins + v_coins + v_bonus,
        streak_days = v_streak,
        last_checkin_at = now()
    where id = v_uid;

  insert into public.xp_events (user_id, amount, coin_delta, reason)
  values (v_uid, v_xp, v_coins + v_bonus, 'daily_checkin');

  return jsonb_build_object(
    'xp_gained', v_xp,
    'coins_gained', v_coins + v_bonus,
    'bonus_coins', v_bonus,
    'streak_days', v_streak
  );
end;
$$;

-- 9. PURCHASE & EQUIP SHOP ITEM RPCs
create or replace function public.purchase_shop_item(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item record;
  v_coins integer;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_item from public.shop_items where id = p_item_id and is_active = true;
  if not found then
    raise exception 'Item not found.';
  end if;

  if exists (select 1 from public.user_inventory where user_id = v_uid and item_id = p_item_id) then
    raise exception 'Item already owned.';
  end if;

  select coins into v_coins from public.profiles where id = v_uid for update;
  if v_coins < v_item.price then
    raise exception 'Not enough Soul Coins.';
  end if;

  update public.profiles set coins = coins - v_item.price where id = v_uid;
  insert into public.user_inventory (user_id, item_id) values (v_uid, p_item_id);

  return jsonb_build_object('item_id', p_item_id, 'remaining_coins', v_coins - v_item.price);
end;
$$;

create or replace function public.equip_shop_item(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item record;
begin
  if v_uid is null then
    raise exception 'Authentication required.';
  end if;

  select * into v_item from public.shop_items where id = p_item_id and is_active = true;
  if not found then
    raise exception 'Item not found.';
  end if;

  if not exists (select 1 from public.user_inventory where user_id = v_uid and item_id = p_item_id) then
    raise exception 'You do not own this item.';
  end if;

  if v_item.category = 'frame' then
    update public.profiles set frame_id = v_item.id where id = v_uid;
  elsif v_item.category = 'title' then
    update public.profiles set title_id = v_item.id where id = v_uid;
  elsif v_item.category = 'nick_color' then
    update public.profiles set nick_color = v_item.preview_value where id = v_uid;
  elsif v_item.category = 'banner' then
    update public.profiles set custom_banner_url = v_item.preview_value where id = v_uid;
  end if;

  return jsonb_build_object('equipped', p_item_id, 'category', v_item.category);
end;
$$;

-- 10. UPDATE LEADERBOARD RPC (return coins & nick_color too)
drop function if exists public.get_xp_leaderboard(integer);
create or replace function public.get_xp_leaderboard(period_days integer default null)
returns table (
  id uuid,
  username text,
  avatar_url text,
  role text,
  frame_id text,
  title_id text,
  nick_color text,
  coins integer,
  streak_days integer,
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
    p.nick_color,
    p.coins,
    p.streak_days,
    p.xp as total_xp,
    case
      when period_days is null then p.xp::bigint
      else greatest(0, coalesce((
        select sum(e.amount)::bigint
        from public.xp_events e
        where e.user_id = p.id
          and e.created_at >= now() - make_interval(days => period_days)
      ), 0))
    end as period_xp,
    p.reputation
  from public.profiles p
  order by period_xp desc, p.xp desc, p.created_at asc
  limit 100;
$$;

-- 11. Tighten RLS so logged-out users can ONLY SELECT (never insert/update/delete)
drop policy if exists "votes_insert_auth" on public.votes;
create policy "votes_insert_auth" on public.votes
  for insert with check (auth.uid() is not null and auth.uid() = user_id);

drop policy if exists "post_comments_insert_auth" on public.post_comments;
create policy "post_comments_insert_auth" on public.post_comments
  for insert with check (auth.uid() is not null and auth.uid() = user_id);
