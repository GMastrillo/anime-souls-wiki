-- ============================================================================
-- Anime Souls Wiki -> Banner personalizado: GIF + limites + moderação
-- Migration 011
-- ============================================================================

-- 1. Bucket profile-media: aceita GIF e sobe o limite do bucket para 3 MB
--    (o cliente aplica 2 MB para GIF e 3 MB para PNG/JPG/WebP)
update storage.buckets
set file_size_limit = 3145728,
    allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
where id = 'profile-media';

-- 2. Denúncias também podem apontar para o banner personalizado de um perfil
alter table public.reports drop constraint if exists reports_target_type_check;
alter table public.reports
  add constraint reports_target_type_check
  check (target_type in ('tier_list', 'post', 'chat_message', 'profile_banner'));

-- 3. RPC de moderação: limpa o banner personalizado, registra auditoria e
--    devolve a URL antiga para o painel remover o arquivo do Storage
create or replace function public.admin_clear_custom_banner(target_user_id uuid)
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  v_username text;
  v_url text;
begin
  if not public.is_staff(auth.uid()) then
    raise exception 'Staff access required.' using errcode = '42501';
  end if;

  select username, custom_banner_url
    into v_username, v_url
    from public.profiles
   where id = target_user_id
   for update;

  if not found then
    raise exception 'Profile not found.' using errcode = 'P0002';
  end if;

  update public.profiles
     set custom_banner_url = null
   where id = target_user_id;

  insert into public.admin_audit_logs (actor_id, action, target_type, target_id, details)
  values (
    auth.uid(),
    'clear_custom_banner',
    'profile',
    target_user_id::text,
    'Removed custom banner from @' || v_username
  );

  return v_url;
end;
$$;

revoke all on function public.admin_clear_custom_banner(uuid) from public;
grant execute on function public.admin_clear_custom_banner(uuid) to authenticated;
