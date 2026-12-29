-- LUDEX 0.9.4 · Endurecimiento adicional y optimización RLS.
-- Seguro para aplicar sobre el esquema actual: no borra datos ni cambia el modelo de acceso.

begin;

-- Los usuarios no deben poder invocar directamente una función que solo corresponde
-- a los triggers de control de frecuencia.
create or replace function public.limit_rate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if tg_table_name = 'suggestions' then
    if (
      select count(*)
      from public.suggestions
      where device = new.device
        and created_at > pg_catalog.now() - interval '1 hour'
    ) >= 5 then
      raise exception 'Demasiadas sugerencias seguidas';
    end if;
  else
    new.ts := pg_catalog.least(
      pg_catalog.coalesce(new.ts, pg_catalog.now()),
      pg_catalog.now()
    );
    if new.ts < pg_catalog.now() - interval '30 days' then
      new.ts := pg_catalog.now();
    end if;
    if (
      select count(*)
      from public.events
      where device = new.device
        and ts > pg_catalog.now() - interval '1 hour'
    ) >= 300 then
      raise exception 'Demasiados eventos seguidos';
    end if;
  end if;
  return new;
end;
$function$;

revoke all on function public.limit_rate() from public, anon, authenticated;

-- Las comprobaciones de identidad se evalúan una sola vez por consulta,
-- en lugar de repetirse por cada fila examinada.
drop policy if exists ludex_data_read_own on public.ludex_user_data;
create policy ludex_data_read_own
  on public.ludex_user_data
  for select
  to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists ludex_profile_read_own on public.profiles;
create policy ludex_profile_read_own
  on public.profiles
  for select
  to authenticated
  using (id = (select auth.uid()));

-- Evita resolver nombres en el esquema public desde funciones SECURITY DEFINER.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.admins
    where user_id = (select auth.uid())
  );
$function$;

create or replace function public.is_ludex_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select exists (
    select 1 from public.admins
    where user_id = (select auth.uid())
  );
$function$;

commit;
