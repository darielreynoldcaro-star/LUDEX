-- LUDEX · Resumen administrativo de registros (solo cifras agregadas).
-- La función verifica el usuario administrador en el servidor y nunca devuelve datos personales.

create or replace function public.admin_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_now timestamptz := pg_catalog.now();
  v_today_start timestamptz := pg_catalog.timezone(
    'America/Havana',
    pg_catalog.date_trunc('day', pg_catalog.timezone('America/Havana', pg_catalog.now()))
  );
  v_result jsonb;
begin
  if auth.uid() is null
     or not exists (
       select 1
       from public.admins a
       where a.user_id = auth.uid()
     ) then
    raise exception 'No autorizado';
  end if;

  select pg_catalog.jsonb_build_object(
    'registered_total',
      (select count(*)::integer from auth.users),
    'active_30d',
      (select count(*)::integer from auth.users
       where last_sign_in_at >= v_now - interval '30 days'),
    'new_today',
      (select count(*)::integer from auth.users
       where created_at >= v_today_start),
    'new_7d',
      (select count(*)::integer from auth.users
       where created_at >= v_now - interval '7 days'),
    'new_30d',
      (select count(*)::integer from auth.users
       where created_at >= v_now - interval '30 days'),
    'creators',
      (select count(*)::integer from public.profiles
       where role = 'creator'),
    'registrations_14d',
      (select coalesce(
        pg_catalog.jsonb_agg(
          pg_catalog.jsonb_build_object(
            'date', pg_catalog.to_char(d.day at time zone 'America/Havana', 'YYYY-MM-DD'),
            'count', coalesce(x.total, 0)
          ) order by d.day
        ),
        '[]'::jsonb
      )
      from pg_catalog.generate_series(
        v_today_start - interval '13 days',
        v_today_start,
        interval '1 day'
      ) as d(day)
      left join lateral (
        select count(*)::integer as total
        from auth.users u
        where u.created_at >= d.day
          and u.created_at < d.day + interval '1 day'
      ) x on true)
  ) into v_result;

  return v_result;
end;
$function$;

revoke all on function public.admin_stats() from public, anon, authenticated;
grant execute on function public.admin_stats() to authenticated;
