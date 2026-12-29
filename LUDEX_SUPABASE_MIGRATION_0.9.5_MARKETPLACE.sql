-- LUDEX 0.9.5 · Marketplace, créditos CUP, comisión 80/20 y retiros.
-- El marketplace usa créditos internos: 1 crédito = 1 CUP.
-- No permite transferencias entre usuarios. Las compras y recargas requieren cuenta.
-- Las recargas se verifican manualmente; no se simula una confirmación de pago externa.
-- La comisión de plataforma es 20%; el creador recibe 80%.

begin;

create table if not exists public.ludex_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_credits bigint not null default 0 check (balance_credits >= 0),
  earnings_credits bigint not null default 0 check (earnings_credits >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.ludex_marketplace_settings (
  singleton boolean primary key default true check (singleton),
  commission_bps integer not null default 2000 check (commission_bps between 0 and 5000),
  platform_credits bigint not null default 0 check (platform_credits >= 0),
  updated_at timestamptz not null default now()
);
insert into public.ludex_marketplace_settings(singleton,commission_bps)
values(true,2000) on conflict(singleton) do update set commission_bps=2000;

create table if not exists public.ludex_wallet_ledger (
  id bigint generated always as identity primary key,
  user_id uuid not null references auth.users(id) on delete cascade,
  entry_type text not null check (entry_type in ('topup','purchase','sale_earning','withdrawal_request','withdrawal_refund')),
  balance_delta bigint not null default 0,
  earnings_delta bigint not null default 0,
  balance_after bigint not null,
  earnings_after bigint not null,
  reference_id uuid,
  description text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists ludex_wallet_ledger_user_created_idx on public.ludex_wallet_ledger(user_id,created_at desc);

create table if not exists public.ludex_marketplace_listings (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  creator_name text not null,
  title text not null check (length(title) between 3 and 80),
  description text not null default '' check (length(description) <= 1200),
  category text not null default 'General',
  level text not null default 'Todos',
  price_credits integer not null default 0 check (price_credits between 0 and 100000),
  routine jsonb not null check (jsonb_typeof(routine)='object'),
  preview_exercises text[] not null default '{}',
  status text not null default 'published' check (status in ('published','paused','removed')),
  sales_count bigint not null default 0 check (sales_count >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists ludex_marketplace_listings_public_idx on public.ludex_marketplace_listings(status,created_at desc);
create index if not exists ludex_marketplace_listings_creator_idx on public.ludex_marketplace_listings(creator_id,created_at desc);

create table if not exists public.ludex_marketplace_orders (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete restrict,
  creator_id uuid not null references auth.users(id) on delete restrict,
  listing_id uuid not null references public.ludex_marketplace_listings(id) on delete restrict,
  price_credits integer not null check (price_credits >= 0),
  commission_credits integer not null check (commission_credits >= 0),
  creator_credits integer not null check (creator_credits >= 0),
  status text not null default 'completed' check (status in ('completed')),
  created_at timestamptz not null default now(),
  unique(buyer_id,listing_id)
);
create index if not exists ludex_marketplace_orders_creator_idx on public.ludex_marketplace_orders(creator_id,created_at desc);

create table if not exists public.ludex_topup_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('enzona','transfermovil')),
  amount_credits integer not null check (amount_credits between 1 and 100000),
  payment_reference text not null check (length(payment_reference) between 4 and 120),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text not null default '',
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  unique(provider,payment_reference)
);
create index if not exists ludex_topups_status_idx on public.ludex_topup_requests(status,created_at);

create table if not exists public.ludex_withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references auth.users(id) on delete cascade,
  amount_credits integer not null check (amount_credits between 1 and 1000000),
  bank_name text not null check (length(bank_name) between 2 and 80),
  account_holder text not null check (length(account_holder) between 2 and 120),
  bank_account text not null check (length(bank_account) between 8 and 40),
  status text not null default 'pending' check (status in ('pending','paid','rejected')),
  admin_note text not null default '',
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index if not exists ludex_withdrawals_status_idx on public.ludex_withdrawal_requests(status,created_at);

alter table public.ludex_wallets enable row level security;
alter table public.ludex_marketplace_settings enable row level security;
alter table public.ludex_wallet_ledger enable row level security;
alter table public.ludex_marketplace_listings enable row level security;
alter table public.ludex_marketplace_orders enable row level security;
alter table public.ludex_topup_requests enable row level security;
alter table public.ludex_withdrawal_requests enable row level security;

revoke all on public.ludex_wallets, public.ludex_marketplace_settings, public.ludex_wallet_ledger,
  public.ludex_marketplace_listings, public.ludex_marketplace_orders,
  public.ludex_topup_requests, public.ludex_withdrawal_requests
from public, anon, authenticated;

create or replace function public.ludex_marketplace_browse(
  p_search text default '',
  p_category text default 'Todos',
  p_sort text default 'newest'
)
returns table(
  id uuid,title text,description text,category text,level text,price_credits integer,
  creator_name text,created_at timestamptz,sales_count bigint,preview_exercises text[]
)
language sql stable security definer set search_path=''
as $$
  select l.id,l.title,l.description,l.category,l.level,l.price_credits,
         l.creator_name,l.created_at,l.sales_count,l.preview_exercises
  from public.ludex_marketplace_listings l
  where l.status='published'
    and (coalesce(p_category,'Todos')='Todos' or l.category=p_category)
    and (coalesce(trim(p_search),'')='' or l.title ilike '%'||trim(p_search)||'%' or l.description ilike '%'||trim(p_search)||'%' or l.creator_name ilike '%'||trim(p_search)||'%')
  order by case when p_sort='popular' then l.sales_count end desc nulls last,
           case when p_sort='price_asc' then l.price_credits end asc nulls last,
           l.created_at desc
  limit 100;
$$;

create or replace function public.ludex_marketplace_publish(
  p_title text,
  p_description text,
  p_category text,
  p_level text,
  p_price_credits integer,
  p_routine jsonb,
  p_listing_id uuid default null
)
returns uuid
language plpgsql security definer set search_path=''
as $$
declare
  v_uid uuid := auth.uid();
  v_role text;
  v_name text;
  v_id uuid;
  v_preview text[];
begin
  if v_uid is null then raise exception 'Inicia sesión para publicar rutinas.'; end if;
  select p.role, nullif(trim(p.display_name),'') into v_role,v_name from public.profiles p where p.id=v_uid;
  if v_role not in ('creator','admin') then raise exception 'Solicita primero el acceso de creador desde Configuración.'; end if;
  if length(trim(coalesce(p_title,''))) not between 3 and 80 then raise exception 'El título debe tener entre 3 y 80 caracteres.'; end if;
  if length(coalesce(p_description,'')) > 1200 then raise exception 'La descripción supera 1200 caracteres.'; end if;
  if p_price_credits is null or p_price_credits < 0 or p_price_credits > 100000 then raise exception 'El precio debe estar entre 0 y 100000 créditos.'; end if;
  if p_routine is null or jsonb_typeof(p_routine) <> 'object' or jsonb_typeof(p_routine->'items') <> 'array' then raise exception 'La rutina no tiene un formato válido.'; end if;
  if jsonb_array_length(p_routine->'items') < 1 or jsonb_array_length(p_routine->'items') > 60 then raise exception 'La rutina debe contener entre 1 y 60 ejercicios.'; end if;
  select coalesce(array_agg(x.name),'{}'::text[]) into v_preview
  from (
    select left(coalesce(item->'exercise'->>'name',item->>'name','Ejercicio'),60) as name
    from jsonb_array_elements(p_routine->'items') as e(item)
    limit 6
  ) x;
  v_name := coalesce(v_name, 'Creador LUDEX');
  if p_listing_id is null then
    insert into public.ludex_marketplace_listings(creator_id,creator_name,title,description,category,level,price_credits,routine,preview_exercises)
    values(v_uid,v_name,trim(p_title),coalesce(p_description,''),coalesce(nullif(p_category,''),'General'),coalesce(nullif(p_level,''),'Todos'),p_price_credits,p_routine,v_preview)
    returning id into v_id;
  else
    update public.ludex_marketplace_listings
       set creator_name=v_name,title=trim(p_title),description=coalesce(p_description,''),
           category=coalesce(nullif(p_category,''),'General'),level=coalesce(nullif(p_level,''),'Todos'),
           price_credits=p_price_credits,routine=p_routine,preview_exercises=v_preview,
           status='published',updated_at=now()
     where id=p_listing_id and creator_id=v_uid
     returning id into v_id;
    if v_id is null then raise exception 'No se encontró una publicación tuya para actualizar.'; end if;
  end if;
  return v_id;
end;
$$;

create or replace function public.ludex_marketplace_my_listings()
returns table(
  id uuid,title text,description text,category text,level text,price_credits integer,
  created_at timestamptz,sales_count bigint,status text
)
language sql stable security definer set search_path=''
as $$
  select l.id,l.title,l.description,l.category,l.level,l.price_credits,l.created_at,l.sales_count,l.status
  from public.ludex_marketplace_listings l
  where l.creator_id=auth.uid()
  order by l.created_at desc;
$$;

create or replace function public.ludex_marketplace_wallet()
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_wallet public.ludex_wallets%rowtype; v_ledger jsonb;
begin
  if v_uid is null then raise exception 'Inicia sesión para consultar tu cartera.'; end if;
  insert into public.ludex_wallets(user_id) values(v_uid) on conflict(user_id) do nothing;
  select * into v_wallet from public.ludex_wallets where user_id=v_uid;
  select coalesce(jsonb_agg(jsonb_build_object(
    'id',x.id,'type',x.entry_type,'balance_delta',x.balance_delta,'earnings_delta',x.earnings_delta,
    'description',x.description,'created_at',x.created_at
  ) order by x.created_at desc),'[]'::jsonb)
  into v_ledger from (select * from public.ludex_wallet_ledger where user_id=v_uid order by created_at desc limit 25) x;
  return jsonb_build_object('balance_credits',v_wallet.balance_credits,'earnings_credits',v_wallet.earnings_credits,'ledger',v_ledger);
end;
$$;

create or replace function public.ludex_marketplace_request_topup(
  p_provider text,p_amount_credits integer,p_payment_reference text
)
returns uuid
language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_id uuid;
begin
  if v_uid is null then raise exception 'Inicia sesión para solicitar una recarga.'; end if;
  if p_provider not in ('enzona','transfermovil') then raise exception 'Selecciona EnZona o Transfermóvil.'; end if;
  if p_amount_credits is null or p_amount_credits not between 1 and 100000 then raise exception 'La recarga debe estar entre 1 y 100000 CUP.'; end if;
  if length(trim(coalesce(p_payment_reference,''))) not between 4 and 120 then raise exception 'Introduce la referencia de la operación.'; end if;
  insert into public.ludex_topup_requests(user_id,provider,amount_credits,payment_reference)
  values(v_uid,p_provider,p_amount_credits,trim(p_payment_reference))
  returning id into v_id;
  return v_id;
exception when unique_violation then
  raise exception 'Esta referencia de pago ya fue registrada.';
end;
$$;

create or replace function public.ludex_marketplace_buy(p_listing_id uuid)
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare
  v_buyer uuid:=auth.uid();
  v_listing public.ludex_marketplace_listings%rowtype;
  v_buyer_wallet public.ludex_wallets%rowtype;
  v_creator_wallet public.ludex_wallets%rowtype;
  v_order uuid;
  v_commission integer;
  v_creator_amount integer;
  v_rate integer;
begin
  if v_buyer is null then raise exception 'Inicia sesión para comprar.'; end if;
  select * into v_listing from public.ludex_marketplace_listings where id=p_listing_id and status='published' for update;
  if not found then raise exception 'Esta rutina ya no está disponible.'; end if;
  if v_listing.creator_id=v_buyer then raise exception 'No puedes comprar tu propia rutina.'; end if;
  if exists(select 1 from public.ludex_marketplace_orders where buyer_id=v_buyer and listing_id=p_listing_id) then
    raise exception 'Ya tienes esta rutina en tus compras.';
  end if;
  insert into public.ludex_wallets(user_id) values(v_buyer) on conflict(user_id) do nothing;
  insert into public.ludex_wallets(user_id) values(v_listing.creator_id) on conflict(user_id) do nothing;
  select * into v_buyer_wallet from public.ludex_wallets where user_id=v_buyer for update;
  select * into v_creator_wallet from public.ludex_wallets where user_id=v_listing.creator_id for update;
  if v_buyer_wallet.balance_credits < v_listing.price_credits then raise exception 'No tienes créditos suficientes. Recarga tu cartera para continuar.'; end if;
  select commission_bps into v_rate from public.ludex_marketplace_settings where singleton=true;
  v_commission := floor(v_listing.price_credits * coalesce(v_rate,2000)::numeric / 10000)::integer;
  v_creator_amount := v_listing.price_credits - v_commission;
  insert into public.ludex_marketplace_orders(buyer_id,creator_id,listing_id,price_credits,commission_credits,creator_credits)
  values(v_buyer,v_listing.creator_id,p_listing_id,v_listing.price_credits,v_commission,v_creator_amount)
  returning id into v_order;
  update public.ludex_wallets set balance_credits=balance_credits-v_listing.price_credits,updated_at=now()
  where user_id=v_buyer returning * into v_buyer_wallet;
  update public.ludex_wallets set earnings_credits=earnings_credits+v_creator_amount,updated_at=now()
  where user_id=v_listing.creator_id returning * into v_creator_wallet;
  update public.ludex_marketplace_listings set sales_count=sales_count+1,updated_at=now() where id=p_listing_id;
  update public.ludex_marketplace_settings set platform_credits=platform_credits+v_commission,updated_at=now() where singleton=true;
  insert into public.ludex_wallet_ledger(user_id,entry_type,balance_delta,earnings_delta,balance_after,earnings_after,reference_id,description)
  values
    (v_buyer,'purchase',-v_listing.price_credits,0,v_buyer_wallet.balance_credits,v_buyer_wallet.earnings_credits,v_order,'Compra: '||v_listing.title),
    (v_listing.creator_id,'sale_earning',0,v_creator_amount,v_creator_wallet.balance_credits,v_creator_wallet.earnings_credits,v_order,'Venta: '||v_listing.title);
  return jsonb_build_object('order_id',v_order,'listing_id',p_listing_id,'title',v_listing.title,
    'price_credits',v_listing.price_credits,'commission_credits',v_commission,
    'creator_credits',v_creator_amount,'routine',v_listing.routine);
end;
$$;

create or replace function public.ludex_marketplace_my_purchases()
returns jsonb
language plpgsql stable security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid();
begin
  if v_uid is null then raise exception 'Inicia sesión para consultar tus compras.'; end if;
  return coalesce((
    select jsonb_agg(jsonb_build_object(
      'order_id',o.id,'listing_id',l.id,'title',l.title,'creator_name',l.creator_name,
      'price_credits',o.price_credits,'created_at',o.created_at,'routine',l.routine
    ) order by o.created_at desc)
    from public.ludex_marketplace_orders o
    join public.ludex_marketplace_listings l on l.id=o.listing_id
    where o.buyer_id=v_uid
  ),'[]'::jsonb);
end;
$$;

create or replace function public.ludex_marketplace_request_withdrawal(
  p_amount_credits integer,p_bank_name text,p_account_holder text,p_bank_account text
)
returns uuid
language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_wallet public.ludex_wallets%rowtype; v_id uuid; v_role text;
begin
  if v_uid is null then raise exception 'Inicia sesión para solicitar un retiro.'; end if;
  select role into v_role from public.profiles where id=v_uid;
  if v_role not in ('creator','admin') then raise exception 'Solo los creadores pueden retirar ganancias.'; end if;
  if p_amount_credits is null or p_amount_credits not between 1 and 1000000 then raise exception 'Importe de retiro no válido.'; end if;
  if length(trim(coalesce(p_bank_name,''))) not between 2 and 80 or length(trim(coalesce(p_account_holder,''))) not between 2 and 120 or length(trim(coalesce(p_bank_account,''))) not between 8 and 40 then raise exception 'Completa correctamente los datos bancarios.'; end if;
  select * into v_wallet from public.ludex_wallets where user_id=v_uid for update;
  if not found or v_wallet.earnings_credits < p_amount_credits then raise exception 'No tienes ganancias disponibles suficientes.'; end if;
  update public.ludex_wallets set earnings_credits=earnings_credits-p_amount_credits,updated_at=now()
  where user_id=v_uid returning * into v_wallet;
  insert into public.ludex_withdrawal_requests(creator_id,amount_credits,bank_name,account_holder,bank_account)
  values(v_uid,p_amount_credits,trim(p_bank_name),trim(p_account_holder),trim(p_bank_account))
  returning id into v_id;
  insert into public.ludex_wallet_ledger(user_id,entry_type,balance_delta,earnings_delta,balance_after,earnings_after,reference_id,description)
  values(v_uid,'withdrawal_request',0,-p_amount_credits,v_wallet.balance_credits,v_wallet.earnings_credits,v_id,'Solicitud de retiro');
  return v_id;
end;
$$;

create or replace function public.ludex_admin_marketplace_requests()
returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_topups jsonb; v_withdrawals jsonb;
begin
  if v_uid is null or not exists(select 1 from public.admins a where a.user_id=v_uid) then raise exception 'Acceso administrativo denegado.'; end if;
  select coalesce(jsonb_agg(jsonb_build_object('id',t.id,'user_id',t.user_id,'email',u.email,'provider',t.provider,'amount_credits',t.amount_credits,'reference',t.payment_reference,'status',t.status,'admin_note',t.admin_note,'created_at',t.created_at) order by t.created_at desc),'[]'::jsonb)
  into v_topups from public.ludex_topup_requests t join auth.users u on u.id=t.user_id;
  select coalesce(jsonb_agg(jsonb_build_object('id',w.id,'creator_id',w.creator_id,'email',u.email,'amount_credits',w.amount_credits,'bank_name',w.bank_name,'account_holder',w.account_holder,'bank_account',w.bank_account,'status',w.status,'admin_note',w.admin_note,'created_at',w.created_at) order by w.created_at desc),'[]'::jsonb)
  into v_withdrawals from public.ludex_withdrawal_requests w join auth.users u on u.id=w.creator_id;
  return jsonb_build_object('topups',v_topups,'withdrawals',v_withdrawals);
end;
$$;

create or replace function public.ludex_admin_review_topup(p_request_id uuid,p_approved boolean,p_note text default '')
returns void
language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_req public.ludex_topup_requests%rowtype; v_wallet public.ludex_wallets%rowtype;
begin
  if v_uid is null or not exists(select 1 from public.admins a where a.user_id=v_uid) then raise exception 'Acceso administrativo denegado.'; end if;
  select * into v_req from public.ludex_topup_requests where id=p_request_id for update;
  if not found or v_req.status<>'pending' then raise exception 'La solicitud ya fue revisada o no existe.'; end if;
  if p_approved then
    insert into public.ludex_wallets(user_id) values(v_req.user_id) on conflict(user_id) do nothing;
    update public.ludex_wallets set balance_credits=balance_credits+v_req.amount_credits,updated_at=now()
    where user_id=v_req.user_id returning * into v_wallet;
    insert into public.ludex_wallet_ledger(user_id,entry_type,balance_delta,earnings_delta,balance_after,earnings_after,reference_id,description)
    values(v_req.user_id,'topup',v_req.amount_credits,0,v_wallet.balance_credits,v_wallet.earnings_credits,v_req.id,'Recarga aprobada: '||v_req.provider);
  end if;
  update public.ludex_topup_requests set status=case when p_approved then 'approved' else 'rejected' end,
    admin_note=left(coalesce(p_note,''),500),reviewed_by=v_uid,reviewed_at=now() where id=p_request_id;
end;
$$;

create or replace function public.ludex_admin_review_withdrawal(p_request_id uuid,p_action text,p_note text default '')
returns void
language plpgsql security definer set search_path=''
as $$
declare v_uid uuid:=auth.uid(); v_req public.ludex_withdrawal_requests%rowtype; v_wallet public.ludex_wallets%rowtype;
begin
  if v_uid is null or not exists(select 1 from public.admins a where a.user_id=v_uid) then raise exception 'Acceso administrativo denegado.'; end if;
  if p_action not in ('paid','rejected') then raise exception 'Acción no válida.'; end if;
  select * into v_req from public.ludex_withdrawal_requests where id=p_request_id for update;
  if not found or v_req.status<>'pending' then raise exception 'La solicitud ya fue revisada o no existe.'; end if;
  if p_action='rejected' then
    update public.ludex_wallets set earnings_credits=earnings_credits+v_req.amount_credits,updated_at=now()
    where user_id=v_req.creator_id returning * into v_wallet;
    insert into public.ludex_wallet_ledger(user_id,entry_type,balance_delta,earnings_delta,balance_after,earnings_after,reference_id,description)
    values(v_req.creator_id,'withdrawal_refund',0,v_req.amount_credits,v_wallet.balance_credits,v_wallet.earnings_credits,v_req.id,'Devolución de retiro rechazado');
  end if;
  update public.ludex_withdrawal_requests set status=p_action,admin_note=left(coalesce(p_note,''),500),
    reviewed_by=v_uid,reviewed_at=now() where id=p_request_id;
end;
$$;

revoke all on function public.ludex_marketplace_browse(text,text,text) from public;
revoke all on function public.ludex_marketplace_publish(text,text,text,text,integer,jsonb,uuid) from public;
revoke all on function public.ludex_marketplace_my_listings() from public;
revoke all on function public.ludex_marketplace_wallet() from public;
revoke all on function public.ludex_marketplace_request_topup(text,integer,text) from public;
revoke all on function public.ludex_marketplace_buy(uuid) from public;
revoke all on function public.ludex_marketplace_my_purchases() from public;
revoke all on function public.ludex_marketplace_request_withdrawal(integer,text,text,text) from public;
revoke all on function public.ludex_admin_marketplace_requests() from public;
revoke all on function public.ludex_admin_review_topup(uuid,boolean,text) from public;
revoke all on function public.ludex_admin_review_withdrawal(uuid,text,text) from public;

grant execute on function public.ludex_marketplace_browse(text,text,text) to anon,authenticated;
grant execute on function public.ludex_marketplace_publish(text,text,text,text,integer,jsonb,uuid) to authenticated;
grant execute on function public.ludex_marketplace_my_listings() to authenticated;
grant execute on function public.ludex_marketplace_wallet() to authenticated;
grant execute on function public.ludex_marketplace_request_topup(text,integer,text) to authenticated;
grant execute on function public.ludex_marketplace_buy(uuid) to authenticated;
grant execute on function public.ludex_marketplace_my_purchases() to authenticated;
grant execute on function public.ludex_marketplace_request_withdrawal(integer,text,text,text) to authenticated;
grant execute on function public.ludex_admin_marketplace_requests() to authenticated;
grant execute on function public.ludex_admin_review_topup(uuid,boolean,text) to authenticated;
grant execute on function public.ludex_admin_review_withdrawal(uuid,text,text) to authenticated;

commit;
