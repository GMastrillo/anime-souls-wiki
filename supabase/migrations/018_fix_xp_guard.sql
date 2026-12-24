-- ============================================================================
-- Migration 018: Fix guard_profile_update silently blocking XP/reputation
-- updates from SECURITY DEFINER triggers & RPCs for non-staff users.
-- ============================================================================

create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security invoker
set search_path = public
as $$
begin
  -- Block direct client REST updates to privileged columns.
  -- SECURITY DEFINER triggers/RPCs execute as postgres/owner, not authenticated/anon.
  if current_user in ('authenticated', 'anon') and auth.uid() is not null then
    if not public.is_admin(auth.uid()) then
      new.role := old.role;
    end if;
    if not public.is_staff(auth.uid()) then
      new.reputation := old.reputation;
      new.xp := old.xp;
    end if;
  end if;
  return new;
end;
$$;

-- Reconcile profiles.xp from xp_events for every user
update public.profiles p
set xp = greatest(0, coalesce((
  select sum(e.amount)::integer from public.xp_events e where e.user_id = p.id
), 0))
where exists (select 1 from public.xp_events e where e.user_id = p.id);

-- Reconcile profiles.reputation from actual live votes on user content
update public.profiles p
set reputation = coalesce((
  select count(*)::integer
  from public.votes v
  where (v.target_type = 'post' and exists (select 1 from public.community_posts cp where cp.id = v.target_id and cp.user_id = p.id))
     or (v.target_type = 'tier_list' and exists (select 1 from public.tier_lists tl where tl.id = v.target_id and tl.user_id = p.id))
     or (v.target_type = 'comment' and exists (select 1 from public.post_comments pc where pc.id = v.target_id and pc.user_id = p.id))
), 0);
