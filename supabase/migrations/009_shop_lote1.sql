-- ============================================================================
-- Anime Souls Wiki -> Lote 1: Soul Shop Upgrade (Promo Codes, New Animated
-- Circular Frames & Real Game Banners)
-- Migration 009
-- ============================================================================

create table if not exists public.promo_codes (
  code text primary key,
  coins_reward integer not null default 0 check (coins_reward >= 0),
  xp_reward integer not null default 0 check (xp_reward >= 0),
  item_reward_id text references public.shop_items (id) on delete set null,
  max_uses integer,
  uses_count integer not null default 0,
  expires_at timestamptz,
  is_active boolean not null default true,
  created_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create table if not exists public.promo_code_claims (
  user_id uuid not null references public.profiles (id) on delete cascade,
  code text not null references public.promo_codes (code) on delete cascade,
  claimed_at timestamptz not null default now(),
  primary key (user_id, code)
);

alter table public.promo_codes enable row level security;
alter table public.promo_code_claims enable row level security;

drop policy if exists "promo_codes_staff_select" on public.promo_codes;
create policy "promo_codes_staff_select" on public.promo_codes
  for select using (public.is_staff(auth.uid()));

drop policy if exists "promo_code_claims_select_own" on public.promo_code_claims;
create policy "promo_code_claims_select_own" on public.promo_code_claims
  for select using (auth.uid() = user_id or public.is_staff(auth.uid()));

create or replace function public.redeem_promo_code(p_code text)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean text := upper(trim(coalesce(p_code, '')));
  v_row record;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  if v_clean = '' then raise exception 'Enter a valid code.'; end if;

  select * into v_row from public.promo_codes where upper(code) = v_clean and is_active = true for update;
  if not found then raise exception 'Invalid or expired code.'; end if;

  if v_row.expires_at is not null and v_row.expires_at < now() then
    raise exception 'This code has expired.';
  end if;

  if v_row.max_uses is not null and v_row.uses_count >= v_row.max_uses then
    raise exception 'This code has reached its usage limit.';
  end if;

  if exists (select 1 from public.promo_code_claims where user_id = v_uid and code = v_row.code) then
    raise exception 'You already redeemed this code.';
  end if;

  insert into public.promo_code_claims (user_id, code) values (v_uid, v_row.code);
  update public.promo_codes set uses_count = uses_count + 1 where code = v_row.code;

  if v_row.coins_reward > 0 or v_row.xp_reward > 0 then
    update public.profiles
      set coins = coins + v_row.coins_reward,
          xp = xp + v_row.xp_reward
      where id = v_uid;

    insert into public.xp_events (user_id, amount, coin_delta, reason)
    values (v_uid, v_row.xp_reward, v_row.coins_reward, 'promo_' || lower(v_row.code));
  end if;

  if v_row.item_reward_id is not null then
    insert into public.user_inventory (user_id, item_id)
    values (v_uid, v_row.item_reward_id)
    on conflict (user_id, item_id) do nothing;
  end if;

  return jsonb_build_object(
    'code', v_row.code,
    'coins_gained', v_row.coins_reward,
    'xp_gained', v_row.xp_reward,
    'item_reward_id', v_row.item_reward_id
  );
end;
$$;

-- Seed additional animated circular frames (CSS class token) + real game banners
insert into public.shop_items (id, category, name_en, name_pt, name_es, rarity, price, preview_value, sort_order) values
  ('frame_frost', 'frame', 'Frost Ring', 'Anel Glacial', 'Anillo Glacial', 'rare', 150, 'anim:frost', 15),
  ('frame_sakura', 'frame', 'Sakura Drift', 'Pétalas Sakura', 'Pétalos Sakura', 'epic', 260, 'anim:sakura', 25),
  ('frame_lightning', 'frame', 'Storm Arc', 'Arco Elétrico', 'Arco Eléctrico', 'mythic', 460, 'anim:lightning', 35),
  ('frame_inferno', 'frame', 'Inferno Halo', 'Auréola Infernal', 'Halo Infernal', 'divine', 680, 'anim:inferno', 45),
  ('frame_cosmos', 'frame', 'Cosmic Vortex', 'Vórtice Cósmico', 'Vórtice Cósmico', 'monarch', 1150, 'anim:cosmos', 55),
  ('banner_town', 'banner', 'Dawn Village', 'Vila do Amanhecer', 'Aldea del Alba', 'rare', 160, '/assets/banners/hero_town.jpg', 305),
  ('banner_plaza', 'banner', 'Starlight Plaza', 'Praça Estelar', 'Plaza Estelar', 'epic', 290, '/assets/banners/hero_plaza.jpg', 315),
  ('banner_summon', 'banner', 'Prism Summon', 'Invocação Prisma', 'Invocación Prisma', 'mythic', 480, '/assets/banners/hero_summon.jpg', 330)
on conflict (id) do update set
  name_en = excluded.name_en, name_pt = excluded.name_pt, name_es = excluded.name_es,
  rarity = excluded.rarity, price = excluded.price, preview_value = excluded.preview_value, sort_order = excluded.sort_order;
