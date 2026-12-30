create or replace function public.ludex_set_market_listing_status(p_listing_id uuid,p_status text)
returns void language plpgsql security definer set search_path=''
as $function$
declare
  v_user uuid:=auth.uid();
  v_seller uuid;
  v_current_status text;
  v_admin boolean;
begin
  if v_user is null then raise exception 'Inicia sesión.'; end if;
  if p_status not in ('published','paused','removed') then raise exception 'Estado no válido.'; end if;
  v_admin:=public.is_ludex_admin();
  select seller_id,status into v_seller,v_current_status
  from public.ludex_market_listings where id=p_listing_id for update;
  if not found then raise exception 'La publicación no existe.'; end if;
  if v_seller<>v_user and not v_admin then raise exception 'No tienes permiso para modificar esta publicación.'; end if;
  if v_seller=v_user and not v_admin and v_current_status='removed' then
    raise exception 'Esta publicación fue retirada por administración y no puede reactivarse desde la cuenta del creador.';
  end if;
  if v_seller=v_user and not v_admin and p_status='removed' then
    raise exception 'Solicita a soporte la retirada definitiva de una publicación.';
  end if;
  update public.ludex_market_listings set status=p_status,updated_at=now() where id=p_listing_id;
end;
$function$;
revoke all on function public.ludex_set_market_listing_status(uuid,text) from public,anon;
grant execute on function public.ludex_set_market_listing_status(uuid,text) to authenticated;