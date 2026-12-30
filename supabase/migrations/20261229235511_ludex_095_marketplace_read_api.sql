-- LUDEX 0.9.5 · API de lectura segura para Mercado, cartera y administración.
-- Reutiliza las tablas y operaciones de cartera/marketplace existentes; no crea esquemas duplicados.

begin;

create or replace function public.ludex_market_browse(
  p_search text default '',
  p_category text default 'Todos',
  p_sort text default 'newest'
)
returns table(
  id uuid,title text,description text,category text,difficulty text,duration_weeks integer,
  price_credits integer,seller_name text,created_at timestamptz,sales_count bigint,preview_exercises text[]
)
language sql
stable
security definer
set search_path=''
as $function$
  select l.id,l.title,l.description,l.category,l.difficulty,l.duration_weeks,
         l.price_credits,l.seller_name,l.created_at,l.sales_count,
         coalesce((
           select array_agg(x.exercise_name order by x.position)
           from (
             select coalesce(
               (select e->>'name' from jsonb_array_elements(c.exercise_catalog) as ec(e)
                where e->>'id'=item->>'ex' limit 1),
               item->>'exercise_name',
               'Ejercicio'
             ) as exercise_name, ord as position
             from jsonb_array_elements(c.routine_data->'items') with ordinality as items(item,ord)
             order by ord limit 6
           ) x
         ),'{}'::text[]) as preview_exercises
  from public.ludex_market_listings l
  join public.ludex_market_contents c on c.listing_id=l.id
  where l.status='published'
    and (coalesce(p_category,'Todos')='Todos' or l.category=p_category)
    and (
      coalesce(trim(p_search),'')=''
      or l.title ilike '%'||trim(p_search)||'%'
      or l.description ilike '%'||trim(p_search)||'%'
      or l.seller_name ilike '%'||trim(p_search)||'%'
    )
  order by
    case when p_sort='popular' then l.sales_count end desc nulls last,
    case when p_sort='price_asc' then l.price_credits end asc nulls last,
    l.created_at desc
  limit 100;
$function$;

create or replace function public.ludex_my_marketplace_data()
returns jsonb
language plpgsql
volatile
security definer
set search_path=''
as $function$
declare
  v_uid uuid:=auth.uid();
  v_wallet public.ludex_wallets%rowtype;
  v_listings jsonb;
  v_purchases jsonb;
  v_topups jsonb;
  v_withdrawals jsonb;
  v_ledger jsonb;
begin
  if v_uid is null then raise exception 'Inicia sesión para consultar tu cartera.'; end if;
  select * into v_wallet from public.ludex_wallets where user_id=v_uid;
  if not found then
    insert into public.ludex_wallets(user_id) values(v_uid) on conflict(user_id) do nothing;
    select * into v_wallet from public.ludex_wallets where user_id=v_uid;
  end if;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',l.id,'title',l.title,'description',l.description,'category',l.category,
    'difficulty',l.difficulty,'duration_weeks',l.duration_weeks,'price_credits',l.price_credits,
    'sales_count',l.sales_count,'status',l.status,'created_at',l.created_at
  ) order by l.created_at desc),'[]'::jsonb)
  into v_listings from public.ludex_market_listings l where l.seller_id=v_uid;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',p.id,'listing_id',p.listing_id,'title',l.title,'seller_name',l.seller_name,
    'price_credits',p.price_credits,'creator_credits',p.creator_credits,
    'platform_credits',p.platform_credits,'created_at',p.created_at
  ) order by p.created_at desc),'[]'::jsonb)
  into v_purchases from public.ludex_market_purchases p
  join public.ludex_market_listings l on l.id=p.listing_id
  where p.buyer_id=v_uid;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',t.id,'amount_credits',t.amount_credits,'method',t.method,
    'payment_reference',t.payment_reference,'status',t.status,'admin_note',t.admin_note,'created_at',t.created_at
  ) order by t.created_at desc),'[]'::jsonb)
  into v_topups from public.ludex_topup_requests t where t.user_id=v_uid;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',w.id,'amount_credits',w.amount_credits,'status',w.status,'admin_note',w.admin_note,'created_at',w.created_at
  ) order by w.created_at desc),'[]'::jsonb)
  into v_withdrawals from public.ludex_withdrawal_requests w where w.user_id=v_uid;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',x.id,'kind',x.kind,'delta_balance',x.delta_balance,'delta_available',x.delta_available,
    'delta_pending',x.delta_pending,'note',x.note,'created_at',x.created_at
  ) order by x.created_at desc),'[]'::jsonb)
  into v_ledger from (
    select * from public.ludex_wallet_ledger where user_id=v_uid order by created_at desc limit 30
  ) x;

  return jsonb_build_object(
    'balance_credits',v_wallet.balance_credits,
    'earnings_available',v_wallet.earnings_available,
    'earnings_pending',v_wallet.earnings_pending,
    'listings',v_listings,'purchases',v_purchases,'topups',v_topups,
    'withdrawals',v_withdrawals,'ledger',v_ledger
  );
end;
$function$;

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
  into v_topups from public.ludex_topup_requests t
  join auth.users u on u.id=t.user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',w.id,'user_id',w.user_id,'email',u.email,'amount_credits',w.amount_credits,
    'bank',w.bank,'account_name',w.account_name,'account_number',w.account_number,
    'status',w.status,'admin_note',w.admin_note,'created_at',w.created_at
  ) order by w.created_at desc),'[]'::jsonb)
  into v_withdrawals from public.ludex_withdrawal_requests w
  join auth.users u on u.id=w.user_id;

  select coalesce(jsonb_agg(jsonb_build_object(
    'id',l.id,'title',l.title,'seller_name',l.seller_name,'price_credits',l.price_credits,
    'status',l.status,'sales_count',l.sales_count,'created_at',l.created_at
  ) order by l.created_at desc),'[]'::jsonb)
  into v_listings from public.ludex_market_listings l;

  return jsonb_build_object('topups',v_topups,'withdrawals',v_withdrawals,'listings',v_listings);
end;
$function$;

revoke all on function public.ludex_market_browse(text,text,text) from public;
revoke all on function public.ludex_my_marketplace_data() from public;
revoke all on function public.ludex_market_admin_requests() from public;
grant execute on function public.ludex_market_browse(text,text,text) to anon,authenticated;
grant execute on function public.ludex_my_marketplace_data() to authenticated;
grant execute on function public.ludex_market_admin_requests() to authenticated;

commit;
