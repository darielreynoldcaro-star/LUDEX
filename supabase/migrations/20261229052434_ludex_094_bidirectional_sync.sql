-- LUDEX 0.9.4 · Sincronización bidireccional segura.
-- Añade almacenamiento aislado por usuario. No altera ni elimina copias existentes.
create table if not exists public.ludex_sync_state (
  user_id uuid primary key references auth.users(id) on delete cascade,
  revision bigint not null default 0 check (revision >= 0),
  payload jsonb not null check (jsonb_typeof(payload) = 'object'),
  content_hash text not null check (content_hash ~ '^[0-9a-f]{64}$'),
  updated_at timestamptz not null default now()
);

alter table public.ludex_sync_state enable row level security;
revoke all on table public.ludex_sync_state from anon, authenticated;
comment on table public.ludex_sync_state is
  'LUDEX: snapshot de sincronización por cuenta. Acceso exclusivamente mediante RPC autenticada.';

create or replace function public.ludex_sync_data(
  p_payload jsonb,
  p_expected_revision bigint
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_current_revision bigint;
  v_current_payload jsonb;
  v_revision bigint;
  v_hash text;
  v_backup jsonb;
  v_now timestamptz := pg_catalog.now();
begin
  if v_user is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  if p_expected_revision is null or p_expected_revision < 0 then
    raise exception 'Revisión de sincronización no válida.';
  end if;

  if p_payload is null or pg_catalog.jsonb_typeof(p_payload) <> 'object' then
    raise exception 'Datos de sincronización no válidos.';
  end if;

  if pg_catalog.octet_length(pg_catalog.convert_to(p_payload::text, 'UTF8')) > 5242880 then
    raise exception 'Los datos superan el tamaño máximo permitido de 5 MB.';
  end if;

  -- Serializa las escrituras por cuenta, incluso cuando la fila todavía no existe.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text, 0)
  );

  select s.revision, s.payload
    into v_current_revision, v_current_payload
  from public.ludex_sync_state s
  where s.user_id = v_user
  for update;

  if not found then
    -- Migra de forma no destructiva la última copia manual ya guardada.
    select d.payload into v_backup
    from public.ludex_user_data d
    where d.user_id = v_user
    order by d.imported_at desc
    limit 1;

    if v_backup is not null and pg_catalog.jsonb_typeof(v_backup) = 'object' then
      v_hash := pg_catalog.encode(
        extensions.digest(pg_catalog.convert_to(v_backup::text, 'UTF8'), 'sha256'),
        'hex'
      );
      insert into public.ludex_sync_state(user_id, revision, payload, content_hash, updated_at)
      values (v_user, 1, v_backup, v_hash, v_now);
      return pg_catalog.jsonb_build_object(
        'ok', false, 'conflict', true, 'revision', 1,
        'payload', v_backup, 'updated_at', v_now, 'source', 'legacy_backup'
      );
    end if;

    if p_expected_revision <> 0 then
      return pg_catalog.jsonb_build_object(
        'ok', false, 'conflict', true, 'revision', 0, 'payload', null
      );
    end if;

    v_hash := pg_catalog.encode(
      extensions.digest(pg_catalog.convert_to(p_payload::text, 'UTF8'), 'sha256'),
      'hex'
    );
    insert into public.ludex_sync_state(user_id, revision, payload, content_hash, updated_at)
    values (v_user, 1, p_payload, v_hash, v_now);
    return pg_catalog.jsonb_build_object(
      'ok', true, 'conflict', false, 'revision', 1,
      'payload', p_payload, 'updated_at', v_now
    );
  end if;

  if p_expected_revision <> v_current_revision then
    return pg_catalog.jsonb_build_object(
      'ok', false, 'conflict', true, 'revision', v_current_revision,
      'payload', v_current_payload
    );
  end if;

  v_hash := pg_catalog.encode(
    extensions.digest(pg_catalog.convert_to(p_payload::text, 'UTF8'), 'sha256'),
    'hex'
  );
  v_revision := v_current_revision + 1;

  update public.ludex_sync_state
  set payload = p_payload,
      content_hash = v_hash,
      revision = v_revision,
      updated_at = v_now
  where user_id = v_user;

  return pg_catalog.jsonb_build_object(
    'ok', true, 'conflict', false, 'revision', v_revision,
    'payload', p_payload, 'updated_at', v_now
  );
end;
$function$;

revoke all on function public.ludex_sync_data(jsonb, bigint) from public, anon;
grant execute on function public.ludex_sync_data(jsonb, bigint) to authenticated;
