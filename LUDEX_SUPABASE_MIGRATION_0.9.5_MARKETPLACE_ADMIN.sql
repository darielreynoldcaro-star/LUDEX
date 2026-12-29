-- LUDEX 0.9.5 · Administración del marketplace y saldo sandbox.
begin;

create or replace function public.ludex_market_admin_requests()
returns jsonb
language plpgsql
stable
security definer
set search_path=''
as $function$
declare
  v_uid uuid:=auth.uid();
  v_topups jsonb;
  v_withdrawals jsonb;
  v_listings jsonb;
begin
  if v_uid is null or not public.is_ludex_admin() then
    raise exception 'Acceso administrativo denegado.';
  end if;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',t.id,'user_id',t.user_id,'email',u.email,'amount_credits',t.amount_credits,
    'method',t.method,'payment_reference',t.payment_reference,'status',t.status,
    'admin_note',t.admin_note,'created_at',t.created_at
  ) order by t.created_at desc),'[]'::jsonb)
  into v_topups from public.ludex_topup_requests t join auth.users u on u.id=t.user_id;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',w.id,'user_id',w.user_id,'email',u.email,'amount_credits',w.amount_credits,
    'bank',w.bank,'account_name',w.account_name,'account_number',w.account_number,
    'status',w.status,'admin_note',w.admin_note,'created_at',w.created_at
  ) order by w.created_at desc),'[]'::jsonb)
  into v_withdrawals from public.ludex_withdrawal_requests w join auth.users u on u.id=w.user_id;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',l.id,'title',l.title,'seller_name',l.seller_name,'price_credits',l.price_credits,
    'status',l.status,'sales_count',l.sales_count,'created_at',l.created_at
  ) order by l.created_at desc),'[]'::jsonb)
  into v_listings from public.ludex_market_listings l;
  return jsonb_build_object('topups',v_topups,'withdrawals',v_withdrawals,'listings',v_listings);
end;
$function$;

create or replace function public.ludex_admin_grant_test_credits(p_email text,p_amount integer)
returns jsonb
language plpgsql
security definer
set search_path=''
as $function$
declare
  v_admin uuid:=auth.uid();
  v_user uuid;
  v_wallet public.ludex_wallets%rowtype;
begin
  if v_admin is null or not public.is_ludex_admin() then
    raise exception 'Acceso administrativo denegado.';
  end if;
  if p_amount is null or p_amount not between 1 and 100000 then
    raise exception 'El saldo de prueba debe estar entre 1 y 100000 créditos.';
  end if;
  select id into v_user from auth.users where lower(email)=lower(trim(coalesce(p_email,''))) limit 1;
  if v_user is null then raise exception 'No existe una cuenta con ese correo.'; end if;
  insert into public.ludex_wallets(user_id) values(v_user) on conflict(user_id) do nothing;
  update public.ludex_wallets set balance_credits=balance_credits+p_amount,updated_at=now()
    where user_id=v_user returning * into v_wallet;
  insert into public.ludex_wallet_ledger(
    user_id,kind,delta_balance,delta_available,delta_pending,
    balance_after,available_after,pending_after,note
  ) values(v_user,'admin_test_credit',p_amount,0,0,v_wallet.balance_credits,
    v_wallet.earnings_available,v_wallet.earnings_pending,'Créditos de prueba sandbox');
  return jsonb_build_object('email',trim(p_email),'credited',p_amount,'balance_credits',v_wallet.balance_credits);
end;
$function$;

revoke all on function public.ludex_market_admin_requests() from public;
revoke all on function public.ludex_admin_grant_test_credits(text,integer) from public;
grant execute on function public.ludex_market_admin_requests() to authenticated;
grant execute on function public.ludex_admin_grant_test_credits(text,integer) to authenticated;

commit;
