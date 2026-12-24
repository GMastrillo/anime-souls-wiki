-- ============================================================================
-- Migration 016: Allow MP4/WebM video uploads in profile-media (15 MB max)
-- ============================================================================

update storage.buckets
set file_size_limit = 15728640,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'video/mp4', 'video/webm']
where id = 'profile-media';
