-- ============================================================================
-- Migration 012: Admin Soul Coins tool + Staff full shop unlock
-- ============================================================================

create or replace function public.admin_add_coins(target_user_id uuid, amount integer)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_new_coins integer;
begin
  if v_uid is null or not exists (
    select 1 from public.profiles where id = v_uid and role = 'admin'
  ) then
    raise exception 'Admin role required.';
  end if;

  if amount = 0 or abs(amount) > 1000000 then
    raise exception 'Invalid coin amount.';
  end if;

  update public.profiles
    set coins = greatest(0, coins + amount)
    where id = target_user_id
    returning coins into v_new_coins;

  if not found then
    raise exception 'Target user not found.';
  end if;

  insert into public.xp_events (user_id, amount, coin_delta, reason)
  values (target_user_id, 0, amount, 'admin_coins');

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (v_uid, 'add_coins', 'profile', target_user_id::text, format('%s%s coins (balance: %s)', case when amount > 0 then '+' else '' end, amount, v_new_coins));

  return v_new_coins;
end;
$$;

-- Staff (mod/admin) can equip any active shop item without buying it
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

  if not public.is_staff(v_uid)
     and not exists (select 1 from public.user_inventory where user_id = v_uid and item_id = p_item_id) then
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
