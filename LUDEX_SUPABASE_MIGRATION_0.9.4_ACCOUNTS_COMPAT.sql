-- LUDEX 0.9.4 · Compatibilidad de copias previas al endurecimiento.
-- Evita duplicar una copia que ya existía con el hash calculado por el cliente antiguo.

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

  if p_content_hash is null or p_content_hash !~ '^[0-9a-f]{64}$' then
    raise exception 'Identificador de copia no válido.';
  end if;

  -- Compatibilidad con copias anteriores: comparar el contenido, no el formato del hash antiguo.
  if exists (
    select 1 from public.ludex_user_data
    where user_id = v_user and payload = p_payload
  ) then
    return pg_catalog.jsonb_build_object('already_imported', true);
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
