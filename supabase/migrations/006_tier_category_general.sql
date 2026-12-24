-- Add 'general' category to tier_lists
alter table public.tier_lists drop constraint if exists tier_lists_category_check;
alter table public.tier_lists add constraint tier_lists_category_check check (category in ('general', 'pve', 'raid', 'pvp', 'beginner'));
