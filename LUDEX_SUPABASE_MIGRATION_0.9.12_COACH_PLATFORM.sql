-- LUDEX 0.9.12 · Coach Studio
-- Tables aisladas del marketplace y de los datos de entrenamiento personales.
-- RLS activado en todas las tablas; coach/client solo ven sus relaciones.

create table if not exists public.ludex_coach_clients (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references auth.users(id) on delete cascade,
 client_id uuid not null references auth.users(id) on delete cascade,
 status text not null default 'active' check(status in ('active','paused','ended')),
 created_at timestamptz not null default now(),
 unique(coach_id,client_id), check(coach_id<>client_id)
);
alter table public.ludex_coach_clients enable row level security;
grant select,insert,update,delete on public.ludex_coach_clients to authenticated;
drop policy if exists "LUDEX coach clients visible to pair" on public.ludex_coach_clients;
create policy "LUDEX coach clients visible to pair" on public.ludex_coach_clients for select to authenticated using ((select auth.uid())=coach_id or (select auth.uid())=client_id);
drop policy if exists "LUDEX coaches add own clients" on public.ludex_coach_clients;
create policy "LUDEX coaches add own clients" on public.ludex_coach_clients for insert to authenticated with check ((select auth.uid())=coach_id and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('creator','admin')));
drop policy if exists "LUDEX coaches update own clients" on public.ludex_coach_clients;
create policy "LUDEX coaches update own clients" on public.ludex_coach_clients for update to authenticated using ((select auth.uid())=coach_id) with check ((select auth.uid())=coach_id);
drop policy if exists "LUDEX coaches remove own clients" on public.ludex_coach_clients;
create policy "LUDEX coaches remove own clients" on public.ludex_coach_clients for delete to authenticated using ((select auth.uid())=coach_id);

create table if not exists public.ludex_coach_invites (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references auth.users(id) on delete cascade,
 code uuid not null unique default gen_random_uuid(),
 expires_at timestamptz not null default (now()+interval '7 days'),
 redeemed_by uuid references auth.users(id) on delete set null,
 redeemed_at timestamptz,
 created_at timestamptz not null default now()
);
alter table public.ludex_coach_invites enable row level security;
grant select,insert,delete on public.ludex_coach_invites to authenticated;
drop policy if exists "LUDEX coaches manage own invites" on public.ludex_coach_invites;
create policy "LUDEX coaches manage own invites" on public.ludex_coach_invites for select to authenticated using ((select auth.uid())=coach_id);
drop policy if exists "LUDEX coaches create invites" on public.ludex_coach_invites;
create policy "LUDEX coaches create invites" on public.ludex_coach_invites for insert to authenticated with check ((select auth.uid())=coach_id and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('creator','admin')));
drop policy if exists "LUDEX coaches delete own invites" on public.ludex_coach_invites;
create policy "LUDEX coaches delete own invites" on public.ludex_coach_invites for delete to authenticated using ((select auth.uid())=coach_id);

create table if not exists public.ludex_coach_programs (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references auth.users(id) on delete cascade,
 title text not null check(char_length(title) between 3 and 100),
 description text not null default '' check(char_length(description)<=3000),
 discipline text not null default 'Fuerza',
 difficulty text not null default 'Intermedio' check(difficulty in ('Principiante','Intermedio','Avanzado')),
 duration_weeks integer not null default 4 check(duration_weeks between 1 and 52),
 program_data jsonb not null default '{}'::jsonb check(jsonb_typeof(program_data)='object'),
 status text not null default 'draft' check(status in ('draft','published','archived')),
 version integer not null default 1 check(version>0),
 created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.ludex_coach_programs enable row level security;
grant select,insert,update,delete on public.ludex_coach_programs to authenticated;
drop policy if exists "LUDEX coaches read own programs" on public.ludex_coach_programs;
create policy "LUDEX coaches read own programs" on public.ludex_coach_programs for select to authenticated using ((select auth.uid())=coach_id);
drop policy if exists "LUDEX coaches create own programs" on public.ludex_coach_programs;
create policy "LUDEX coaches create own programs" on public.ludex_coach_programs for insert to authenticated with check ((select auth.uid())=coach_id and exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role in ('creator','admin')));
drop policy if exists "LUDEX coaches update own programs" on public.ludex_coach_programs;
create policy "LUDEX coaches update own programs" on public.ludex_coach_programs for update to authenticated using ((select auth.uid())=coach_id) with check ((select auth.uid())=coach_id);
drop policy if exists "LUDEX coaches delete own programs" on public.ludex_coach_programs;
create policy "LUDEX coaches delete own programs" on public.ludex_coach_programs for delete to authenticated using ((select auth.uid())=coach_id);

create table if not exists public.ludex_coach_assignments (
 id uuid primary key default gen_random_uuid(),
 coach_id uuid not null references auth.users(id) on delete cascade,
 client_id uuid not null references auth.users(id) on delete cascade,
 program_id uuid references public.ludex_coach_programs(id) on delete set null,
 program_snapshot jsonb not null check(jsonb_typeof(program_snapshot)='object'),
 start_date date not null default current_date, end_date date,
 status text not null default 'active' check(status in ('active','paused','completed','cancelled')),
 coach_notes text not null default '' check(char_length(coach_notes)<=3000),
 created_at timestamptz not null default now(),
 check(coach_id<>client_id), check(end_date is null or end_date>=start_date)
);
alter table public.ludex_coach_assignments enable row level security;
grant select,insert,update,delete on public.ludex_coach_assignments to authenticated;
drop policy if exists "LUDEX coach and client read assignments" on public.ludex_coach_assignments;
create policy "LUDEX coach and client read assignments" on public.ludex_coach_assignments for select to authenticated using ((select auth.uid())=coach_id or (select auth.uid())=client_id);
drop policy if exists "LUDEX coaches assign programs to linked clients" on public.ludex_coach_assignments;
create policy "LUDEX coaches assign programs to linked clients" on public.ludex_coach_assignments for insert to authenticated with check ((select auth.uid())=coach_id and exists(select 1 from public.ludex_coach_clients cc where cc.coach_id=(select auth.uid()) and cc.client_id=ludex_coach_assignments.client_id and cc.status='active'));
drop policy if exists "LUDEX coaches update assignments" on public.ludex_coach_assignments;
create policy "LUDEX coaches update assignments" on public.ludex_coach_assignments for update to authenticated using ((select auth.uid())=coach_id) with check ((select auth.uid())=coach_id);
drop policy if exists "LUDEX coaches delete assignments" on public.ludex_coach_assignments;
create policy "LUDEX coaches delete assignments" on public.ludex_coach_assignments for delete to authenticated using ((select auth.uid())=coach_id);

create table if not exists public.ludex_coach_progress (
 id uuid primary key default gen_random_uuid(),
 assignment_id uuid not null references public.ludex_coach_assignments(id) on delete cascade,
 coach_id uuid not null references auth.users(id) on delete cascade,
 client_id uuid not null references auth.users(id) on delete cascade,
 session_date date not null default current_date,
 status text not null default 'completed' check(status in ('planned','completed','skipped')),
 result_data jsonb not null default '{}'::jsonb check(jsonb_typeof(result_data)='object'),
 client_note text not null default '' check(char_length(client_note)<=2000),
 created_at timestamptz not null default now()
);
alter table public.ludex_coach_progress enable row level security;
grant select,insert,update,delete on public.ludex_coach_progress to authenticated;
drop policy if exists "LUDEX coach and client read progress" on public.ludex_coach_progress;
create policy "LUDEX coach and client read progress" on public.ludex_coach_progress for select to authenticated using ((select auth.uid())=coach_id or (select auth.uid())=client_id);
drop policy if exists "LUDEX clients add own progress" on public.ludex_coach_progress;
create policy "LUDEX clients add own progress" on public.ludex_coach_progress for insert to authenticated with check ((select auth.uid())=client_id and exists(select 1 from public.ludex_coach_assignments a where a.id=ludex_coach_progress.assignment_id and a.coach_id=ludex_coach_progress.coach_id and a.client_id=(select auth.uid())));
drop policy if exists "LUDEX clients update own progress" on public.ludex_coach_progress;
create policy "LUDEX clients update own progress" on public.ludex_coach_progress for update to authenticated using ((select auth.uid())=client_id) with check ((select auth.uid())=client_id);
drop policy if exists "LUDEX clients delete own progress" on public.ludex_coach_progress;
create policy "LUDEX clients delete own progress" on public.ludex_coach_progress for delete to authenticated using ((select auth.uid())=client_id);

create or replace function public.redeem_ludex_coach_invite(p_code uuid) returns jsonb
language plpgsql security definer set search_path=''
as $$
declare v_coach uuid;
begin
 if (select auth.uid()) is null then raise exception 'Debes iniciar sesión para aceptar una invitación.'; end if;
 select i.coach_id into v_coach from public.ludex_coach_invites i
 where i.code=p_code and i.redeemed_by is null and i.expires_at>now() for update;
 if v_coach is null then raise exception 'La invitación no existe, expiró o ya fue utilizada.'; end if;
 if v_coach=(select auth.uid()) then raise exception 'No puedes aceptar tu propia invitación.'; end if;
 insert into public.ludex_coach_clients(coach_id,client_id,status)
 values(v_coach,(select auth.uid()),'active')
 on conflict(coach_id,client_id) do update set status='active';
 update public.ludex_coach_invites set redeemed_by=(select auth.uid()),redeemed_at=now() where code=p_code;
 return jsonb_build_object('coach_id',v_coach,'client_id',(select auth.uid()),'status','active');
end;
$$;
revoke all on function public.redeem_ludex_coach_invite(uuid) from public,anon;
grant execute on function public.redeem_ludex_coach_invite(uuid) to authenticated;
