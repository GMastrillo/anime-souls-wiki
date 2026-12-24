-- ============================================================================
-- Migration 014: Discord-style Custom Solid & Gradient Name Colors
-- ============================================================================

insert into public.shop_items (id, category, name_en, name_pt, name_es, rarity, price, preview_value, sort_order) values
  ('style_gradient_unlock', 'nick_color', 'Custom Gradient Picker', 'Seletor Gradiente Custom', 'Selector Degradado Custom', 'epic', 250, 'grad:#38bdf8:#c084fc', 10125)
on conflict (id) do update set
  name_en = excluded.name_en, name_pt = excluded.name_pt, name_es = excluded.name_es,
  rarity = excluded.rarity, price = excluded.price, preview_value = excluded.preview_value, sort_order = excluded.sort_order;

create or replace function public.set_custom_nick_color(
  p_style text,
  p_color1 text,
  p_color2 text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_c1 text := lower(trim(coalesce(p_color1, '')));
  v_c2 text := lower(trim(coalesce(p_color2, '')));
  v_final text;
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  if v_c1 !~ '^#[0-9a-f]{6}$' then raise exception 'Invalid primary hex color.'; end if;

  if p_style = 'solid' then
    v_final := v_c1;
    update public.profiles set nick_color = v_final, nick_style = 'solid' where id = v_uid;
  elsif p_style = 'gradient' then
    if not public.is_staff(v_uid)
       and not exists (
         select 1 from public.user_inventory
         where user_id = v_uid and (item_id = 'style_gradient_unlock' or item_id like 'grad_%')
       ) then
      raise exception 'Unlock Custom Gradient first (250 Soul Coins).';
    end if;
    if v_c2 !~ '^#[0-9a-f]{6}$' then raise exception 'Invalid secondary hex color.'; end if;
    v_final := 'grad:' || v_c1 || ':' || v_c2;
    update public.profiles set nick_color = v_final, nick_style = 'gradient' where id = v_uid;
  else
    raise exception 'Unsupported custom style.';
  end if;

  return jsonb_build_object('nick_color', v_final, 'nick_style', p_style);
end;
$$;
