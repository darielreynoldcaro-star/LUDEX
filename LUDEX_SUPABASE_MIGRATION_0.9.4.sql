-- LUDEX 0.9.4 · cuentas, perfiles, roles y copia inicial no destructiva.
-- Ejecutar en Supabase SQL Editor como propietario del proyecto.
-- No modifica ni elimina suggestions, errores, admins ni datos locales de dispositivos.

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  role text not null default 'user' check (role in ('user','creator','admin')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ludex_user_data (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  content_hash text not null check (length(content_hash) = 64),
  payload jsonb not null,
  imported_at timestamptz not null default now(),
  unique(user_id, content_hash)
);

alter table public.profiles enable row level security;
alter table public.ludex_user_data enable row level security;

drop policy if exists ludex_profile_read_own on public.profiles;
create policy ludex_profile_read_own on public.profiles for select to authenticated using (id = auth.uid());
drop policy if exists ludex_data_read_own on public.ludex_user_data;
create policy ludex_data_read_own on public.ludex_user_data for select to authenticated using (user_id = auth.uid());

revoke all on public.profiles from anon;
revoke all on public.ludex_user_data from anon;
grant select on public.profiles to authenticated;
grant select on public.ludex_user_data to authenticated;

create or replace function public.ludex_new_profile()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.profiles(id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name',''), 'user')
  on conflict (id) do nothing;
  return new;
end; $$;
drop trigger if exists ludex_auth_profile_created on auth.users;
create trigger ludex_auth_profile_created after insert on auth.users
for each row execute function public.ludex_new_profile();

-- Crea perfiles para cuentas que ya existían antes de instalar esta migración.
insert into public.profiles(id, display_name, role)
select u.id, coalesce(u.raw_user_meta_data->>'display_name',''), 'user'
from auth.users u on conflict (id) do nothing;

-- Conserva el rol de administrador ya registrado en la tabla admins de LUDEX 0.9.3.
update public.profiles p set role = 'admin', updated_at = now()
from public.admins a where a.user_id = p.id;

create or replace function public.request_ludex_creator()
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión.'; end if;
  update public.profiles set role = 'creator', updated_at = now()
  where id = auth.uid() and role = 'user';
  if not found and not exists(select 1 from public.profiles where id=auth.uid() and role in ('creator','admin')) then
    raise exception 'No se pudo actualizar el perfil.';
  end if;
end; $$;
revoke all on function public.request_ludex_creator() from public, anon;
grant execute on function public.request_ludex_creator() to authenticated;

create or replace function public.import_ludex_local_data(p_payload jsonb, p_content_hash text)
returns jsonb language plpgsql security definer set search_path = public as $$
declare v_user uuid := auth.uid(); v_id uuid;
begin
  if v_user is null then raise exception 'Debes iniciar sesión.'; end if;
  if p_payload is null or jsonb_typeof(p_payload) <> 'object' then raise exception 'Datos locales no válidos.'; end if;
  if p_content_hash !~ '^[0-9a-f]{64}$' then raise exception 'Identificador de copia no válido.'; end if;
  insert into public.ludex_user_data(user_id, content_hash, payload)
  values(v_user, p_content_hash, p_payload)
  on conflict(user_id, content_hash) do nothing
  returning id into v_id;
  if v_id is null then return jsonb_build_object('already_imported', true); end if;
  return jsonb_build_object('already_imported', false, 'id', v_id);
end; $$;
revoke all on function public.import_ludex_local_data(jsonb,text) from public, anon;
grant execute on function public.import_ludex_local_data(jsonb,text) to authenticated;
