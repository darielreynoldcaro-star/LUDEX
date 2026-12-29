-- LUDEX 0.9.4 · Historial de sincronización y restauración segura.
-- Conserva las últimas 10 revisiones anteriores por cuenta. No borra datos locales
-- ni modifica las copias manuales existentes.

create table if not exists public.ludex_sync_history (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  revision bigint not null,
  payload jsonb not null,
  content_hash text not null,
  created_at timestamptz not null default pg_catalog.now(),
  unique (user_id, revision)
);

alter table public.ludex_sync_history enable row level security;
revoke all on public.ludex_sync_history from anon, authenticated;

create index if not exists ludex_sync_history_user_revision_idx
  on public.ludex_sync_history(user_id, revision desc);

create or replace function public.ludex_archive_sync_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if old.revision is distinct from new.revision
     and old.payload is distinct from new.payload then
    insert into public.ludex_sync_history(user_id, revision, payload, content_hash, created_at)
    values (old.user_id, old.revision, old.payload, old.content_hash, old.updated_at)
    on conflict (user_id, revision) do nothing;

    delete from public.ludex_sync_history h
    where h.user_id = old.user_id
      and h.id not in (
        select keep.id
        from public.ludex_sync_history keep
        where keep.user_id = old.user_id
        order by keep.revision desc
        limit 10
      );
  end if;
  return new;
end;
$function$;

revoke all on function public.ludex_archive_sync_revision() from public, anon, authenticated;

drop trigger if exists ludex_sync_archive_before_update on public.ludex_sync_state;
create trigger ludex_sync_archive_before_update
after update on public.ludex_sync_state
for each row execute function public.ludex_archive_sync_revision();

create or replace function public.ludex_list_sync_history()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_result jsonb;
begin
  if v_user is null then raise exception 'Debes iniciar sesión.'; end if;

  select coalesce(
    pg_catalog.jsonb_agg(
      pg_catalog.jsonb_build_object(
        'revision', h.revision,
        'created_at', h.created_at,
        'routines', case when pg_catalog.jsonb_typeof(h.payload->'routines') = 'array'
          then pg_catalog.jsonb_array_length(h.payload->'routines') else 0 end,
        'workouts', case when pg_catalog.jsonb_typeof(h.payload->'workouts') = 'array'
          then pg_catalog.jsonb_array_length(h.payload->'workouts') else 0 end
      ) order by h.revision desc
    ),
    '[]'::jsonb
  ) into v_result
  from public.ludex_sync_history h
  where h.user_id = v_user;

  return v_result;
end;
$function$;

create or replace function public.ludex_restore_sync_revision(p_revision bigint)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user uuid := auth.uid();
  v_current_revision bigint;
  v_target jsonb;
  v_new_revision bigint;
  v_hash text;
  v_now timestamptz := pg_catalog.now();
begin
  if v_user is null then raise exception 'Debes iniciar sesión.'; end if;
  if p_revision is null or p_revision < 1 then raise exception 'Revisión no válida.'; end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user::text, 0)
  );

  select s.revision into v_current_revision
  from public.ludex_sync_state s
  where s.user_id = v_user
  for update;

  if not found then raise exception 'No existe una sincronización para esta cuenta.'; end if;
  if p_revision = v_current_revision then
    raise exception 'Esta revisión ya es la versión actual.';
  end if;

  select h.payload into v_target
  from public.ludex_sync_history h
  where h.user_id = v_user and h.revision = p_revision;

  if not found then raise exception 'La copia solicitada ya no está disponible.'; end if;

  v_hash := pg_catalog.encode(
    extensions.digest(pg_catalog.convert_to(v_target::text, 'UTF8'), 'sha256'),
    'hex'
  );
  v_new_revision := v_current_revision + 1;

  update public.ludex_sync_state
  set payload = v_target,
      content_hash = v_hash,
      revision = v_new_revision,
      updated_at = v_now
  where user_id = v_user;

  return pg_catalog.jsonb_build_object(
    'ok', true,
    'revision', v_new_revision,
    'restored_from', p_revision,
    'payload', v_target
  );
end;
$function$;

revoke all on function public.ludex_list_sync_history() from public, anon, authenticated;
revoke all on function public.ludex_restore_sync_revision(bigint) from public, anon, authenticated;
grant execute on function public.ludex_list_sync_history() to authenticated;
grant execute on function public.ludex_restore_sync_revision(bigint) to authenticated;
