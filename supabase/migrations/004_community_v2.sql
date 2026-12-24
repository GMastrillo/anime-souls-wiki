-- ============================================================================
-- Anime Souls Wiki -> Community 2.0
-- Migration 004: Post image uploads (community_posts.image_url + bucket),
--                Profile Roblox/Discord handles
-- ============================================================================

alter table public.profiles
  add column if not exists roblox_username text not null default '' check (char_length(roblox_username) <= 40),
  add column if not exists discord_handle text not null default '' check (char_length(discord_handle) <= 40);

alter table public.community_posts
  add column if not exists image_url text;

-- Storage bucket for post screenshots/images (authenticated upload, 4MB max)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'community-media',
  'community-media',
  true,
  4194304,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
  set public = excluded.public,
      file_size_limit = excluded.file_size_limit,
      allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "community_media_public_read" on storage.objects;
create policy "community_media_public_read" on storage.objects
  for select using (bucket_id = 'community-media');

drop policy if exists "community_media_auth_insert" on storage.objects;
create policy "community_media_auth_insert" on storage.objects
  for insert with check (
    bucket_id = 'community-media'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "community_media_own_or_staff_delete" on storage.objects;
create policy "community_media_own_or_staff_delete" on storage.objects
  for delete using (
    bucket_id = 'community-media'
    and auth.uid() is not null
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_staff(auth.uid()))
  );
