-- ============================================================================
-- Migration 017: Cloud-synced Hero Collection (owned_hero_ids) on profiles
-- ============================================================================

alter table public.profiles
  add column if not exists owned_hero_ids integer[] not null default '{}';

create or replace function public.set_owned_heroes(p_hero_ids integer[])
returns integer[]
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_clean integer[];
begin
  if v_uid is null then raise exception 'Authentication required.'; end if;
  select coalesce(array_agg(distinct x order by x), '{}')
    into v_clean
    from unnest(coalesce(p_hero_ids, '{}')) as x
    where x > 0 and x < 10000;

  update public.profiles
    set owned_hero_ids = v_clean
    where id = v_uid;

  return v_clean;
end;
$$;
