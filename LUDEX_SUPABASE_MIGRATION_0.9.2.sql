-- LUDEX 0.9.2 · permisos mínimos para sugerencias, diagnóstico y panel de administración.
-- Ejecutar en Supabase SQL Editor usando una cuenta propietaria del proyecto.
-- No crea ni modifica las columnas de suggestions, errores o admins.

-- Función segura: el cliente solo puede consultar si su propio usuario está en admins.
create or replace function public.is_ludex_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.admins a
    where a.user_id = auth.uid()
  );
$$;

revoke all on function public.is_ludex_admin() from public;
grant execute on function public.is_ludex_admin() to authenticated;

-- RLS: los visitantes pueden enviar sugerencias y errores; solo administradores los leen/actualizan.
alter table public.suggestions enable row level security;
alter table public.errores enable row level security;

-- Retira políticas antiguas con estos nombres, si existieran, para aplicar reglas inequívocas.
drop policy if exists sug_admin_select on public.suggestions;
drop policy if exists sug_admin_update on public.suggestions;
drop policy if exists ludex_admin_select_suggestions on public.suggestions;
drop policy if exists ludex_admin_update_suggestions on public.suggestions;
drop policy if exists ludex_public_insert_errors on public.errores;
drop policy if exists ludex_admin_select_errors on public.errores;
drop policy if exists ludex_admin_update_errors on public.errores;

-- Reafirma la política de inserción de sugerencias sin conceder lectura pública.
drop policy if exists sug_insert on public.suggestions;
create policy sug_insert on public.suggestions
  for insert to anon, authenticated
  with check (true);

create policy ludex_admin_select_suggestions on public.suggestions
  for select to authenticated
  using (public.is_ludex_admin());
create policy ludex_admin_update_suggestions on public.suggestions
  for update to authenticated
  using (public.is_ludex_admin())
  with check (public.is_ludex_admin());

create policy ludex_public_insert_errors on public.errores
  for insert to anon, authenticated
  with check (true);
create policy ludex_admin_select_errors on public.errores
  for select to authenticated
  using (public.is_ludex_admin());
create policy ludex_admin_update_errors on public.errores
  for update to authenticated
  using (public.is_ludex_admin())
  with check (public.is_ludex_admin());

grant insert on public.suggestions to anon, authenticated;
grant select, update on public.suggestions to authenticated;
grant insert on public.errores to anon, authenticated;
grant select, update on public.errores to authenticated;
