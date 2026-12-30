
begin;

create table if not exists public.ludex_market_listings (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references auth.users(id) on delete cascade,
  seller_name text not null default '',
  title text not null check (char_length(title) between 3 and 80),
  description text not null default '' check (char_length(description) <= 1200),
  category text not null default 'General',
  difficulty text not null default 'Intermedio' check (difficulty in ('Principiante','Intermedio','Avanzado')),
  duration_weeks integer not null default 4 check (duration_weeks between 1 and 52),
  price_credits integer not null default 0 check (price_credits between 0 and 100000),
  status text not null default 'published' check (status in ('draft','published','paused','removed')),
  sales_count bigint not null default 0 check (sales_count >= 0),
  exercise_count integer not null default 0 check (exercise_count between 0 and 100),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ludex_market_contents (
  listing_id uuid primary key references public.ludex_market_listings(id) on delete cascade,
  seller_id uuid not null references auth.users(id) on delete cascade,
  routine_data jsonb not null check (jsonb_typeof(routine_data) = 'object'),
  exercise_catalog jsonb not null default '[]'::jsonb check (jsonb_typeof(exercise_catalog) = 'array'),
  created_at timestamptz not null default now()
);

create table if not exists public.ludex_wallets (
  user_id uuid primary key references auth.users(id) on delete cascade,
  balance_credits bigint not null default 0 check (balance_credits >= 0),
  earnings_available bigint not null default 0 check (earnings_available >= 0),
  earnings_pending bigint not null default 0 check (earnings_pending >= 0),
  updated_at timestamptz not null default now()
);

create table if not exists public.ludex_market_purchases (
  id uuid primary key default gen_random_uuid(),
  buyer_id uuid not null references auth.users(id) on delete restrict,
  seller_id uuid not null references auth.users(id) on delete restrict,
  listing_id uuid not null references public.ludex_market_listings(id) on delete restrict,
  price_credits integer not null check (price_credits >= 0),
  creator_credits integer not null check (creator_credits >= 0),
  platform_credits integer not null check (platform_credits >= 0),
  created_at timestamptz not null default now(),
  unique (buyer_id, listing_id)
);

create table if not exists public.ludex_wallet_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null,
  delta_balance bigint not null default 0,
  delta_available bigint not null default 0,
  delta_pending bigint not null default 0,
  balance_after bigint not null,
  available_after bigint not null,
  pending_after bigint not null,
  reference_id uuid,
  note text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists public.ludex_topup_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_credits integer not null check (amount_credits between 1 and 100000),
  method text not null check (method in ('enzona','transfermovil')),
  payment_reference text not null check (char_length(payment_reference) between 3 and 120),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text not null default '',
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.ludex_withdrawal_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  amount_credits integer not null check (amount_credits between 50 and 100000),
  bank text not null check (bank in ('BANDEC','BPA','BANMET','Otro')),
  account_name text not null check (char_length(account_name) between 3 and 120),
  account_number text not null check (char_length(account_number) between 6 and 40),
  status text not null default 'pending' check (status in ('pending','approved','rejected')),
  admin_note text not null default '',
  reviewed_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);

create table if not exists public.ludex_platform_wallet (
  id smallint primary key default 1 check (id = 1),
  revenue_credits bigint not null default 0 check (revenue_credits >= 0),
  updated_at timestamptz not null default now()
);
insert into public.ludex_platform_wallet(id) values (1) on conflict (id) do nothing;

create table if not exists public.ludex_platform_ledger (
  id uuid primary key default gen_random_uuid(),
  kind text not null,
  amount_credits bigint not null,
  reference_id uuid,
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.ludex_market_listings add column if not exists exercise_count integer not null default 0;
create index if not exists ludex_market_listings_public_idx on public.ludex_market_listings(status,created_at desc);
create index if not exists ludex_market_listings_seller_idx on public.ludex_market_listings(seller_id,created_at desc);
create index if not exists ludex_market_purchases_buyer_idx on public.ludex_market_purchases(buyer_id,created_at desc);
create index if not exists ludex_market_purchases_listing_idx on public.ludex_market_purchases(listing_id);
create index if not exists ludex_wallet_ledger_user_idx on public.ludex_wallet_ledger(user_id,created_at desc);
create index if not exists ludex_topup_requests_status_idx on public.ludex_topup_requests(status,created_at desc);
create index if not exists ludex_withdrawal_requests_status_idx on public.ludex_withdrawal_requests(status,created_at desc);
create unique index if not exists ludex_topup_payment_reference_unique
  on public.ludex_topup_requests(method,lower(payment_reference))
  where status in ('pending','approved');

alter table public.ludex_market_listings enable row level security;
alter table public.ludex_market_contents enable row level security;
alter table public.ludex_wallets enable row level security;
alter table public.ludex_market_purchases enable row level security;
alter table public.ludex_wallet_ledger enable row level security;
alter table public.ludex_topup_requests enable row level security;
alter table public.ludex_withdrawal_requests enable row level security;
alter table public.ludex_platform_wallet enable row level security;
alter table public.ludex_platform_ledger enable row level security;

drop policy if exists ludex_market_listing_read on public.ludex_market_listings;
create policy ludex_market_listing_read on public.ludex_market_listings
for select to anon,authenticated
using (
  status='published'
  or seller_id=(select auth.uid())
  or (select public.is_ludex_admin())
  or exists(select 1 from public.ludex_market_purchases p
            where p.listing_id=ludex_market_listings.id and p.buyer_id=(select auth.uid()))
);

drop policy if exists ludex_market_content_read on public.ludex_market_contents;
create policy ludex_market_content_read on public.ludex_market_contents
for select to authenticated
using (
  seller_id=(select auth.uid())
  or (select public.is_ludex_admin())
  or exists(select 1 from public.ludex_market_purchases p
            where p.listing_id=ludex_market_contents.listing_id and p.buyer_id=(select auth.uid()))
);

drop policy if exists ludex_wallet_read_own on public.ludex_wallets;
create policy ludex_wallet_read_own on public.ludex_wallets
for select to authenticated using(user_id=(select auth.uid()) or (select public.is_ludex_admin()));

drop policy if exists ludex_purchase_read_own on public.ludex_market_purchases;
create policy ludex_purchase_read_own on public.ludex_market_purchases
for select to authenticated using(buyer_id=(select auth.uid()) or (select public.is_ludex_admin()));

drop policy if exists ludex_ledger_read_own on public.ludex_wallet_ledger;
create policy ludex_ledger_read_own on public.ludex_wallet_ledger
for select to authenticated using(user_id=(select auth.uid()) or (select public.is_ludex_admin()));

drop policy if exists ludex_topup_read_own_or_admin on public.ludex_topup_requests;
create policy ludex_topup_read_own_or_admin on public.ludex_topup_requests
for select to authenticated using(user_id=(select auth.uid()) or (select public.is_ludex_admin()));

drop policy if exists ludex_withdrawal_read_own_or_admin on public.ludex_withdrawal_requests;
create policy ludex_withdrawal_read_own_or_admin on public.ludex_withdrawal_requests
for select to authenticated using(user_id=(select auth.uid()) or (select public.is_ludex_admin()));

revoke all on public.ludex_market_listings,public.ludex_market_contents,public.ludex_wallets,
  public.ludex_market_purchases,public.ludex_wallet_ledger,public.ludex_topup_requests,
  public.ludex_withdrawal_requests,public.ludex_platform_wallet,public.ludex_platform_ledger
from anon,authenticated;
grant select on public.ludex_market_listings to anon,authenticated;
grant select on public.ludex_market_contents,public.ludex_wallets,public.ludex_market_purchases,
  public.ludex_wallet_ledger,public.ludex_topup_requests,public.ludex_withdrawal_requests
to authenticated;

create or replace function public.ludex_create_market_listing(
  p_title text,p_description text,p_category text,p_difficulty text,
  p_duration_weeks integer,p_price_credits integer,p_routine jsonb,p_exercise_catalog jsonb
) returns uuid
language plpgsql security definer set search_path=''
as $function$
declare
  v_user uuid:=auth.uid(); v_role text; v_name text; v_id uuid;
begin
  if v_user is null then raise exception 'Inicia sesión para publicar rutinas.'; end if;
  select role,display_name into v_role,v_name from public.profiles where id=v_user;
  if coalesce(v_role,'user') not in ('creator','admin') then raise exception 'Tu cuenta necesita el rol de creador.'; end if;
  if p_title is null or char_length(btrim(p_title)) not between 3 and 80 then raise exception 'El título debe tener entre 3 y 80 caracteres.'; end if;
  if coalesce(char_length(p_description),0)>1200 then raise exception 'La descripción supera el límite permitido.'; end if;
  if p_difficulty not in ('Principiante','Intermedio','Avanzado') then raise exception 'Nivel no válido.'; end if;
  if p_duration_weeks not between 1 and 52 then raise exception 'La duración debe estar entre 1 y 52 semanas.'; end if;
  if p_price_credits not between 0 and 100000 then raise exception 'Precio no válido.'; end if;
  if p_routine is null or jsonb_typeof(p_routine)<>'object'
     or jsonb_typeof(p_routine->'items')<>'array'
     or jsonb_array_length(p_routine->'items') not between 1 and 80
     or octet_length(p_routine::text)>200000 then
    raise exception 'La rutina debe contener entre 1 y 80 ejercicios y no superar 200 KB.';
  end if;
  if p_exercise_catalog is null or jsonb_typeof(p_exercise_catalog)<>'array'
     or jsonb_array_length(p_exercise_catalog)>100
     or octet_length(p_exercise_catalog::text)>200000 then
    raise exception 'La biblioteca de ejercicios no es válida.';
  end if;
  insert into public.ludex_market_listings(
    seller_id,seller_name,title,description,category,difficulty,duration_weeks,price_credits,exercise_count,status
  ) values (
    v_user,coalesce(nullif(btrim(v_name),''),split_part((select email from auth.users where id=v_user),'@',1),'Creador'),
    btrim(p_title),coalesce(p_description,''),coalesce(nullif(btrim(p_category),''),'General'),
    p_difficulty,p_duration_weeks,p_price_credits,jsonb_array_length(p_routine->'items'),'published'
  ) returning id into v_id;
  insert into public.ludex_market_contents(listing_id,seller_id,routine_data,exercise_catalog)
  values(v_id,v_user,p_routine,p_exercise_catalog);
  return v_id;
end;
$function$;

create or replace function public.ludex_set_market_listing_status(p_listing_id uuid,p_status text)
returns void language plpgsql security definer set search_path=''
as $function$
declare v_user uuid:=auth.uid(); v_seller uuid;
begin
  if v_user is null then raise exception 'Inicia sesión.'; end if;
  if p_status not in ('published','paused','removed') then raise exception 'Estado no válido.'; end if;
  select seller_id into v_seller from public.ludex_market_listings where id=p_listing_id for update;
  if not found then raise exception 'La publicación no existe.'; end if;
  if v_seller<>v_user and not public.is_ludex_admin() then raise exception 'No tienes permiso para modificar esta publicación.'; end if;
  if v_seller=v_user and p_status='removed' and not public.is_ludex_admin() then raise exception 'Solicita a soporte la retirada definitiva de una publicación.'; end if;
  update public.ludex_market_listings set status=p_status,updated_at=now() where id=p_listing_id;
end;
$function$;

create or replace function public.ludex_purchase_routine(p_listing_id uuid)
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare
  v_user uuid:=auth.uid();
  v_listing public.ludex_market_listings%rowtype;
  v_content public.ludex_market_contents%rowtype;
  v_wallet public.ludex_wallets%rowtype;
  v_purchase public.ludex_market_purchases%rowtype;
  v_creator_share bigint;
  v_platform_share bigint;
begin
  if v_user is null then raise exception 'Inicia sesión para obtener esta rutina.'; end if;
  select * into v_listing from public.ludex_market_listings where id=p_listing_id for update;
  if not found then raise exception 'Esta rutina no existe.'; end if;
  if v_listing.seller_id=v_user then raise exception 'No puedes comprar tu propia rutina.'; end if;
  select * into v_purchase from public.ludex_market_purchases where buyer_id=v_user and listing_id=p_listing_id;
  if found then
    select * into v_content from public.ludex_market_contents where listing_id=p_listing_id;
    if not found then raise exception 'El contenido adquirido ya no está disponible.'; end if;
    return jsonb_build_object('already_owned',true,'purchase_id',v_purchase.id,'listing_id',p_listing_id,
      'title',v_listing.title,'routine',v_content.routine_data,'exercise_catalog',v_content.exercise_catalog);
  end if;
  if v_listing.status<>'published' then raise exception 'Esta rutina ya no está disponible para nuevas compras.'; end if;
  select * into v_content from public.ludex_market_contents where listing_id=p_listing_id;
  if not found then raise exception 'El contenido de esta rutina no está disponible.'; end if;
  insert into public.ludex_wallets(user_id) values(v_user) on conflict(user_id) do nothing;
  select * into v_wallet from public.ludex_wallets where user_id=v_user for update;
  if v_listing.price_credits>v_wallet.balance_credits then
    raise exception 'SALDO_INSUFICIENTE: necesitas % créditos y tienes %.',v_listing.price_credits,v_wallet.balance_credits;
  end if;
  insert into public.ludex_wallets(user_id) values(v_listing.seller_id) on conflict(user_id) do nothing;
  perform 1 from public.ludex_wallets where user_id=v_listing.seller_id for update;
  v_creator_share:=round(v_listing.price_credits*0.80)::bigint;
  v_platform_share:=v_listing.price_credits-v_creator_share;
  insert into public.ludex_market_purchases(buyer_id,seller_id,listing_id,price_credits,creator_credits,platform_credits)
  values(v_user,v_listing.seller_id,p_listing_id,v_listing.price_credits,v_creator_share,v_platform_share)
  returning * into v_purchase;
  update public.ludex_wallets set balance_credits=balance_credits-v_listing.price_credits,updated_at=now()
    where user_id=v_user returning * into v_wallet;
  insert into public.ludex_wallet_ledger(
    user_id,kind,delta_balance,delta_available,delta_pending,balance_after,available_after,pending_after,reference_id,note
  ) values(v_user,'market_purchase',-v_listing.price_credits,0,0,v_wallet.balance_credits,
    v_wallet.earnings_available,v_wallet.earnings_pending,v_purchase.id,'Compra: '||v_listing.title);
  update public.ludex_wallets set earnings_available=earnings_available+v_creator_share,updated_at=now()
    where user_id=v_listing.seller_id returning * into v_wallet;
  insert into public.ludex_wallet_ledger(
    user_id,kind,delta_balance,delta_available,delta_pending,balance_after,available_after,pending_after,reference_id,note
  ) values(v_listing.seller_id,'market_sale',0,v_creator_share,0,v_wallet.balance_credits,
    v_wallet.earnings_available,v_wallet.earnings_pending,v_purchase.id,'Venta: '||v_listing.title);
  update public.ludex_platform_wallet set revenue_credits=revenue_credits+v_platform_share,updated_at=now() where id=1;
  insert into public.ludex_platform_ledger(kind,amount_credits,reference_id,note)
    values('market_commission',v_platform_share,v_purchase.id,'Comisión 20%: '||v_listing.title);
  update public.ludex_market_listings set sales_count=sales_count+1,updated_at=now() where id=p_listing_id;
  return jsonb_build_object('already_owned',false,'purchase_id',v_purchase.id,'listing_id',p_listing_id,
    'title',v_listing.title,'routine',v_content.routine_data,'exercise_catalog',v_content.exercise_catalog,
    'price_credits',v_listing.price_credits,'creator_credits',v_creator_share,'platform_credits',v_platform_share);
end;
$function$;

create or replace function public.ludex_request_topup(p_amount integer,p_method text,p_reference text)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare v_user uuid:=auth.uid(); v_id uuid;
begin
  if v_user is null then raise exception 'Inicia sesión.'; end if;
  if p_amount not between 1 and 100000 then raise exception 'Importe no válido.'; end if;
  if p_method not in ('enzona','transfermovil') then raise exception 'Método de pago no válido.'; end if;
  if p_reference is null or char_length(btrim(p_reference)) not between 3 and 120 then raise exception 'Introduce la referencia de la transferencia.'; end if;
  insert into public.ludex_wallets(user_id) values(v_user) on conflict(user_id) do nothing;
  insert into public.ludex_topup_requests(user_id,amount_credits,method,payment_reference)
  values(v_user,p_amount,p_method,btrim(p_reference)) returning id into v_id;
  return v_id;
end;
$function$;

create or replace function public.ludex_request_withdrawal(p_amount integer,p_bank text,p_account_name text,p_account_number text)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare v_user uuid:=auth.uid(); v_wallet public.ludex_wallets%rowtype; v_id uuid;
begin
  if v_user is null then raise exception 'Inicia sesión.'; end if;
  if p_amount not between 50 and 100000 then raise exception 'El retiro mínimo es de 50 créditos.'; end if;
  if p_bank not in ('BANDEC','BPA','BANMET','Otro') then raise exception 'Banco no válido.'; end if;
  if char_length(btrim(coalesce(p_account_name,''))) not between 3 and 120
     or char_length(btrim(coalesce(p_account_number,''))) not between 6 and 40 then
    raise exception 'Completa correctamente los datos bancarios.';
  end if;
  insert into public.ludex_wallets(user_id) values(v_user) on conflict(user_id) do nothing;
  select * into v_wallet from public.ludex_wallets where user_id=v_user for update;
  if v_wallet.earnings_available<p_amount then raise exception 'No tienes saldo disponible suficiente para retirar.'; end if;
  update public.ludex_wallets set earnings_available=earnings_available-p_amount,
    earnings_pending=earnings_pending+p_amount,updated_at=now() where user_id=v_user;
  insert into public.ludex_withdrawal_requests(user_id,amount_credits,bank,account_name,account_number)
  values(v_user,p_amount,p_bank,btrim(p_account_name),btrim(p_account_number)) returning id into v_id;
  select * into v_wallet from public.ludex_wallets where user_id=v_user;
  insert into public.ludex_wallet_ledger(
    user_id,kind,delta_balance,delta_available,delta_pending,balance_after,available_after,pending_after,reference_id,note
  ) values(v_user,'withdrawal_requested',0,-p_amount,p_amount,v_wallet.balance_credits,
    v_wallet.earnings_available,v_wallet.earnings_pending,v_id,'Solicitud de retiro bancario');
  return v_id;
end;
$function$;

create or replace function public.ludex_admin_review_topup(p_request_id uuid,p_approve boolean,p_note text default '')
returns void language plpgsql security definer set search_path=''
as $function$
declare v_req public.ludex_topup_requests%rowtype; v_wallet public.ludex_wallets%rowtype; v_admin uuid:=auth.uid();
begin
  if v_admin is null or not public.is_ludex_admin() then raise exception 'Acceso administrativo requerido.'; end if;
  select * into v_req from public.ludex_topup_requests where id=p_request_id for update;
  if not found or v_req.status<>'pending' then raise exception 'La solicitud ya fue procesada o no existe.'; end if;
  update public.ludex_topup_requests set status=case when p_approve then 'approved' else 'rejected' end,
    admin_note=left(coalesce(p_note,''),500),reviewed_by=v_admin,reviewed_at=now() where id=p_request_id;
  if p_approve then
    insert into public.ludex_wallets(user_id) values(v_req.user_id) on conflict(user_id) do nothing;
    update public.ludex_wallets set balance_credits=balance_credits+v_req.amount_credits,updated_at=now()
      where user_id=v_req.user_id returning * into v_wallet;
    insert into public.ludex_wallet_ledger(
      user_id,kind,delta_balance,delta_available,delta_pending,balance_after,available_after,pending_after,reference_id,note
    ) values(v_req.user_id,'topup_approved',v_req.amount_credits,0,0,v_wallet.balance_credits,
      v_wallet.earnings_available,v_wallet.earnings_pending,v_req.id,'Recarga aprobada: '||v_req.method);
  end if;
end;
$function$;

create or replace function public.ludex_admin_review_withdrawal(p_request_id uuid,p_approve boolean,p_note text default '')
returns void language plpgsql security definer set search_path=''
as $function$
declare v_req public.ludex_withdrawal_requests%rowtype; v_wallet public.ludex_wallets%rowtype; v_admin uuid:=auth.uid();
begin
  if v_admin is null or not public.is_ludex_admin() then raise exception 'Acceso administrativo requerido.'; end if;
  select * into v_req from public.ludex_withdrawal_requests where id=p_request_id for update;
  if not found or v_req.status<>'pending' then raise exception 'La solicitud ya fue procesada o no existe.'; end if;
  if p_approve then
    update public.ludex_wallets set earnings_pending=earnings_pending-v_req.amount_credits,updated_at=now()
      where user_id=v_req.user_id returning * into v_wallet;
    update public.ludex_withdrawal_requests set status='approved',admin_note=left(coalesce(p_note,''),500),
      reviewed_by=v_admin,reviewed_at=now() where id=p_request_id;
    insert into public.ludex_wallet_ledger(
      user_id,kind,delta_balance,delta_available,delta_pending,balance_after,available_after,pending_after,reference_id,note
    ) values(v_req.user_id,'withdrawal_paid',0,0,-v_req.amount_credits,v_wallet.balance_credits,
      v_wallet.earnings_available,v_wallet.earnings_pending,v_req.id,'Retiro bancario pagado');
  else
    update public.ludex_wallets set earnings_available=earnings_available+v_req.amount_credits,
      earnings_pending=earnings_pending-v_req.amount_credits,updated_at=now()
      where user_id=v_req.user_id returning * into v_wallet;
    update public.ludex_withdrawal_requests set status='rejected',admin_note=left(coalesce(p_note,''),500),
      reviewed_by=v_admin,reviewed_at=now() where id=p_request_id;
    insert into public.ludex_wallet_ledger(
      user_id,kind,delta_balance,delta_available,delta_pending,balance_after,available_after,pending_after,reference_id,note
    ) values(v_req.user_id,'withdrawal_rejected',0,v_req.amount_credits,-v_req.amount_credits,v_wallet.balance_credits,
      v_wallet.earnings_available,v_wallet.earnings_pending,v_req.id,'Retiro rechazado; saldo liberado');
  end if;
end;
$function$;

create or replace function public.ludex_market_admin_stats()
returns jsonb language plpgsql security definer set search_path=''
as $function$
declare v_out jsonb;
begin
  if auth.uid() is null or not public.is_ludex_admin() then raise exception 'Acceso administrativo requerido.'; end if;
  select jsonb_build_object(
    'listings_total',(select count(*) from public.ludex_market_listings),
    'listings_published',(select count(*) from public.ludex_market_listings where status='published'),
    'sales_total',(select count(*) from public.ludex_market_purchases),
    'gross_credits',(select coalesce(sum(price_credits),0) from public.ludex_market_purchases),
    'platform_revenue',(select revenue_credits from public.ludex_platform_wallet where id=1),
    'pending_topups',(select count(*) from public.ludex_topup_requests where status='pending'),
    'pending_withdrawals',(select count(*) from public.ludex_withdrawal_requests where status='pending')
  ) into v_out;
  return v_out;
end;
$function$;

create or replace function public.ludex_new_wallet()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  insert into public.ludex_wallets(user_id) values(new.id) on conflict(user_id) do nothing;
  return new;
end;
$function$;
drop trigger if exists ludex_profile_wallet_created on public.profiles;
create trigger ludex_profile_wallet_created after insert on public.profiles
for each row execute function public.ludex_new_wallet();
insert into public.ludex_wallets(user_id) select id from public.profiles on conflict(user_id) do nothing;

revoke all on function public.ludex_new_wallet() from public,anon,authenticated;
revoke all on function public.ludex_create_market_listing(text,text,text,text,integer,integer,jsonb,jsonb) from public,anon;
revoke all on function public.ludex_set_market_listing_status(uuid,text) from public,anon;
revoke all on function public.ludex_purchase_routine(uuid) from public,anon;
revoke all on function public.ludex_request_topup(integer,text,text) from public,anon;
revoke all on function public.ludex_request_withdrawal(integer,text,text,text) from public,anon;
revoke all on function public.ludex_admin_review_topup(uuid,boolean,text) from public,anon;
revoke all on function public.ludex_admin_review_withdrawal(uuid,boolean,text) from public,anon;
revoke all on function public.ludex_market_admin_stats() from public,anon;
grant execute on function public.ludex_create_market_listing(text,text,text,text,integer,integer,jsonb,jsonb) to authenticated;
grant execute on function public.ludex_set_market_listing_status(uuid,text) to authenticated;
grant execute on function public.ludex_purchase_routine(uuid) to authenticated;
grant execute on function public.ludex_request_topup(integer,text,text) to authenticated;
grant execute on function public.ludex_request_withdrawal(integer,text,text,text) to authenticated;
grant execute on function public.ludex_admin_review_topup(uuid,boolean,text) to authenticated;
grant execute on function public.ludex_admin_review_withdrawal(uuid,boolean,text) to authenticated;
grant execute on function public.ludex_market_admin_stats() to authenticated;

commit;
