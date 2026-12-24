-- ============================================================================
-- Migration 013: Name Styles (Solid / Gradient / Holographic) + New Titles
-- ============================================================================

alter table public.profiles
  add column if not exists nick_style text not null default 'solid';

-- Backfill nick_style from any existing encoded nick_color
update public.profiles
set nick_style = case
  when nick_color like 'holo:%' then 'holographic'
  when nick_color like 'grad:%' then 'gradient'
  else 'solid'
end;

-- Update equip_shop_item to sync nick_style + keep Staff full unlock
create or replace function public.equip_shop_item(p_item_id text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item record;
  v_style text := 'solid';
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;

  select * into v_item from public.shop_items where id = p_item_id and is_active = true;
  if not found then raise exception 'Item not found.'; end if;

  if not public.is_staff(v_uid)
     and not exists (select 1 from public.user_inventory where user_id = v_uid and item_id = p_item_id) then
    raise exception 'You do not own this item.';
  end if;

  if v_item.category = 'frame' then
    update public.profiles set frame_id = v_item.id where id = v_uid;
  elsif v_item.category = 'title' then
    update public.profiles set title_id = v_item.id where id = v_uid;
  elsif v_item.category = 'nick_color' then
    if v_item.preview_value like 'holo:%' then
      v_style := 'holographic';
    elsif v_item.preview_value like 'grad:%' then
      v_style := 'gradient';
    else
      v_style := 'solid';
    end if;
    update public.profiles set nick_color = v_item.preview_value, nick_style = v_style where id = v_uid;
  elsif v_item.category = 'banner' then
    update public.profiles set custom_banner_url = v_item.preview_value where id = v_uid;
  end if;

  return jsonb_build_object('equipped', p_item_id, 'category', v_item.category, 'nick_style', v_style);
end;
$$;

-- Update leaderboard RPC to include nick_style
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
  nick_style text,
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
    p.id, p.username, p.avatar_url, p.role, p.frame_id, p.title_id,
    p.nick_color, p.nick_style, p.coins, p.streak_days,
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

-- Seed Gradient & Holographic Name Colors + 12 New Distinct Titles
insert into public.shop_items (id, category, name_en, name_pt, name_es, rarity, price, preview_value, sort_order) values
  -- Solid extras (cheaper entry tier)
  ('color_crimson', 'nick_color', 'Crimson Edge', 'Corte Carmesim', 'Filo Carmesí', 'rare', 90, '#ef4444', 10105),
  ('color_ice', 'nick_color', 'Glacier White', 'Gelo Glacial', 'Hielo Glacial', 'rare', 90, '#e0f2fe', 10108),

  -- Gradients (mid tier)
  ('grad_sunset', 'nick_color', 'Sunset Blaze', 'Pôr do Sol', 'Atardecer', 'epic', 260, 'grad:#fb923c:#f43f5e', 10130),
  ('grad_ocean', 'nick_color', 'Abyssal Tide', 'Maré Abissal', 'Marea Abisal', 'epic', 260, 'grad:#38bdf8:#6366f1', 10135),
  ('grad_emerald', 'nick_color', 'Jade Gale', 'Vento de Jade', 'Viento de Jade', 'epic', 280, 'grad:#34d399:#22d3ee', 10140),
  ('grad_sakura', 'nick_color', 'Sakura Glow', 'Brilho Sakura', 'Brillo Sakura', 'mythic', 360, 'grad:#f472b6:#fbcfe8', 10145),
  ('grad_amethyst', 'nick_color', 'Void Amethyst', 'Ametista do Vazio', 'Amatista del Vacío', 'mythic', 380, 'grad:#a855f7:#38bdf8', 10150),
  ('grad_solar', 'nick_color', 'Solar Flare', 'Erupção Solar', 'Llamarada Solar', 'divine', 450, 'grad:#fde047:#f97316', 10155),

  -- Holographic (premium tier, heavy glow & animated prism)
  ('holo_prism', 'nick_color', 'Holo Prism', 'Prisma Holográfico', 'Prisma Holográfico', 'monarch', 950, 'holo:#38bdf8:#f472b6:#fde047', 10170),
  ('holo_cyber', 'nick_color', 'Holo Cyber Neon', 'Cyber Neon Holo', 'Cyber Neón Holo', 'monarch', 980, 'holo:#00f5d4:#00bbf9:#f15bb5', 10175),
  ('holo_aurora', 'nick_color', 'Holo Aurora Boreal', 'Aurora Boreal Holo', 'Aurora Boreal Holo', 'monarch', 1050, 'holo:#34d399:#38bdf8:#c084fc', 10180),
  ('holo_inferno', 'nick_color', 'Holo Phoenix', 'Fênix Holográfica', 'Fénix Holográfico', 'monarch', 1100, 'holo:#ff4d6d:#fb923c:#fde047', 10185),
  ('holo_void', 'nick_color', 'Holo Eclipse', 'Eclipse Holográfico', 'Eclipse Holográfico', 'monarch', 1200, 'holo:#818cf8:#ec4899:#38bdf8', 10190),
  ('holo_emerald', 'nick_color', 'Holo Spirit Jade', 'Jade Espiritual Holo', 'Jade Espiritual Holo', 'monarch', 980, 'holo:#2dd4bf:#a3e635:#38bdf8', 10195),
  ('holo_monarch', 'nick_color', 'Holo Monarch Crown', 'Coroa Monarch Holo', 'Corona Monarch Holo', 'monarch', 1500, 'holo:#fde047:#f472b6:#38bdf8', 10199),

  -- 12 New Distinct Titles
  ('title_collector', 'title', 'Soul Collector', 'Colecionador', 'Coleccionista', 'rare', 120, '#60a5fa', 10205),
  ('title_explorer', 'title', 'Rift Explorer', 'Explorador da Fenda', 'Explorador de Grieta', 'rare', 130, '#34d399', 10212),
  ('title_summoner', 'title', 'Lucky Summoner', 'Invocador Sortudo', 'Invocador Suertudo', 'epic', 240, '#f472b6', 10218),
  ('title_abyss_walker', 'title', 'Abyss Walker', 'Andarilho do Abismo', 'Caminante del Abismo', 'epic', 280, '#818cf8', 10224),
  ('title_night_owl', 'title', 'Night Owl', 'Coruja Noturna', 'Búho Nocturno', 'epic', 260, '#94a3b8', 10228),
  ('title_carry', 'title', 'Main Carry', 'Main Carry', 'Main Carry', 'mythic', 420, '#fb7185', 10234),
  ('title_whale', 'title', 'Mythic Hunter', 'Caçador Mítico', 'Cazador Mítico', 'mythic', 480, '#c084fc', 10238),
  ('title_speedrunner', 'title', 'Hourglass Runner', 'Rei do Tempo', 'Rey del Tiempo', 'divine', 650, '#38bdf8', 10244),
  ('title_masked', 'title', 'Masked Sovereign', 'Soberano Mascarado', 'Soberano Enmascarado', 'divine', 760, '#f97316', 10248),
  ('title_aurora_saint', 'title', 'Aurora Saint', 'Santo da Aurora', 'Santo de la Aurora', 'divine', 820, '#2dd4bf', 10254),
  ('title_immortal', 'title', 'Immortal Soul', 'Alma Imortal', 'Alma Inmortal', 'monarch', 1150, '#f5c451', 10260),
  ('title_godslayer', 'title', 'Godslayer', 'Assassino de Deuses', 'Asesino de Dioses', 'monarch', 1400, '#fde047', 10265)
on conflict (id) do update set
  name_en = excluded.name_en, name_pt = excluded.name_pt, name_es = excluded.name_es,
  rarity = excluded.rarity, price = excluded.price, preview_value = excluded.preview_value, sort_order = excluded.sort_order;
