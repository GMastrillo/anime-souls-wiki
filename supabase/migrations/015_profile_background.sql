-- ============================================================================
-- Migration 015: Steam-style Full-Page Profile Background
-- ============================================================================

alter table public.profiles
  add column if not exists profile_bg_url text,
  add column if not exists profile_bg_opacity integer not null default 88
    check (profile_bg_opacity between 30 and 100);
