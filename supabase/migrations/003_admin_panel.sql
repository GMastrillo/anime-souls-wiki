-- ============================================================================
-- Anime Souls Wiki -> Admin Panel & Owner Auto-Admin
-- Migration 003: Owner Discord ID + Google Email auto-admin, role security,
--                and Admin management RPCs
-- ============================================================================

create or replace function public.is_admin(uid uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = uid
      and role = 'admin'
  );
$$;

create or replace function public.is_owner_account(u_email text, u_meta jsonb)
returns boolean
language sql
immutable
as $$
  select
    lower(coalesce(u_email, '')) = 'gabrielmastrillomiranda@gmail.com'
    or coalesce(u_meta ->> 'provider_id', '') = '1526634040109695036'
    or coalesce(u_meta ->> 'sub', '') = '1526634040109695036';
$$;

-- Update handle_new_user to auto-promote owner on signup
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_name text;
  clean_name text;
  final_name text;
  raw_avatar text;
  initial_role text := 'user';
  initial_title text := 'novato';
begin
  if public.is_owner_account(new.email, new.raw_user_meta_data) then
    initial_role := 'admin';
    initial_title := 'staff';
  end if;

  raw_name := coalesce(
    new.raw_user_meta_data ->> 'preferred_username',
    new.raw_user_meta_data ->> 'user_name',
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'player'), '@', 1)
  );

  clean_name := regexp_replace(lower(trim(raw_name)), '[^a-z0-9_.-]+', '_', 'g');
  clean_name := trim(both '_' from clean_name);
  if char_length(clean_name) < 3 then
    clean_name := 'player';
  end if;

  final_name := left(clean_name, 22);
  if exists (select 1 from public.profiles where lower(username) = lower(final_name)) then
    final_name := left(clean_name, 16) || '_' || left(replace(new.id::text, '-', ''), 5);
  end if;

  raw_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );

  insert into public.profiles (id, username, avatar_url, role, title_id)
  values (new.id, final_name, raw_avatar, initial_role, initial_title)
  on conflict (id) do nothing;

  return new;
end;
$$;

-- Tighten guard_profile_update: only ADMIN can change roles
create or replace function public.guard_profile_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is not null then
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

-- RPC called on login: ensures owner accounts always have admin role
create or replace function public.sync_owner_admin()
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  u_email text;
  u_meta jsonb;
begin
  if auth.uid() is null then
    return false;
  end if;

  select email, raw_user_meta_data
    into u_email, u_meta
    from auth.users
    where id = auth.uid();

  if public.is_owner_account(u_email, u_meta) then
    update public.profiles
      set role = 'admin',
          title_id = case when title_id = 'novato' then 'staff' else title_id end
      where id = auth.uid();
    return true;
  end if;

  return false;
end;
$$;

-- Retroactively promote owner if already signed up
update public.profiles p
set role = 'admin',
    title_id = case when p.title_id = 'novato' then 'staff' else p.title_id end
from auth.users u
where u.id = p.id
  and public.is_owner_account(u.email, u.raw_user_meta_data);

-- Admin RPC: set another user's role safely
create or replace function public.admin_set_user_role(target_user_id uuid, new_role text)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin(auth.uid()) then
    raise exception 'Apenas administradores podem alterar cargos.' using errcode = '42501';
  end if;

  if new_role not in ('user', 'mod', 'admin') then
    raise exception 'Cargo inválido.' using errcode = '22023';
  end if;

  update public.profiles
    set role = new_role
    where id = target_user_id;
end;
$$;
