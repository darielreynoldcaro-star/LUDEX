-- LUDEX 0.9.4 · Endurecimiento de funciones de cuentas y copias.
-- No modifica ni elimina copias existentes ni datos locales.
-- El hash se calcula en servidor a partir del JSONB normalizado: el cliente no puede
-- provocar duplicados o bloquear copias distintas reutilizando un hash arbitrario.

create or replace function public.import_ludex_local_data(p_payload jsonb, p_content_hash text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_id uuid;
  v_hash text;
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  if p_payload is null or pg_catalog.jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Datos locales no válidos.';
  end if;

  if pg_catalog.octet_length(pg_catalog.convert_to(p_payload::text, 'UTF8')) > 5242880 then
    raise exception 'La copia supera el tamaño máximo permitido de 5 MB.';
  end if;

  -- Mantiene compatibilidad con clientes 0.9.4; la identidad real la genera el servidor.
  if p_content_hash is null or p_content_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Identificador de copia no válido.';
  end if;

  v_hash := pg_catalog.encode(
    extensions.digest(pg_catalog.convert_to(p_payload::text, 'UTF8'), 'sha256'),
    'hex'
  );

  insert into public.ludex_user_data(user_id, content_hash, payload)
  values (v_user, v_hash, p_payload)
  on conflict (user_id, content_hash) do nothing
  returning id into v_id;

  if v_id is null then
    return pg_catalog.jsonb_build_object('already_imported', true);
  end if;

  return pg_catalog.jsonb_build_object('already_imported', false);
end;
$function$;

revoke all on function public.import_ludex_local_data(jsonb, text) from public, anon, authenticated;
grant execute on function public.import_ludex_local_data(jsonb, text) to authenticated;

create or replace function public.request_ludex_creator()
returns void
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  update public.profiles
  set role = 'creator', updated_at = pg_catalog.now()
  where id = auth.uid() and role = 'user';

  if not found and not exists (
    select 1 from public.profiles
    where id = auth.uid() and role in ('creator', 'admin')
  ) then
    raise exception 'No se pudo actualizar el perfil.';
  end if;
end;
$function$;

revoke all on function public.request_ludex_creator() from public, anon, authenticated;
grant execute on function public.request_ludex_creator() to authenticated;

create or replace function public.ludex_new_profile()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  insert into public.profiles(id, display_name, role)
  values (new.id, coalesce(new.raw_user_meta_data->>'display_name', ''), 'user')
  on conflict (id) do nothing;
  return new;
end;
$function$;

revoke all on function public.ludex_new_profile() from public, anon, authenticated;
