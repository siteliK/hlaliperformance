-- ============================================================
-- HLALI PERFORMANCE · Espace client / Espace coach
-- À coller une seule fois dans Supabase → SQL Editor → Run
-- ============================================================

-- 1) Commandes
create table if not exists public.orders (
  id          uuid primary key default gen_random_uuid(),
  code        text unique not null,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  service     text not null,
  price       integer,
  pay_method  text,
  status      text not null default 'pending_payment'
              check (status in ('pending_payment','paid','in_progress','sent','cancelled')),
  client      jsonb not null default '{}'::jsonb,
  phone_key   text not null,          -- 4 derniers chiffres du téléphone (vérification du suivi)
  plan        jsonb,
  coach_note  text
);

-- 2) Liste des coachs autorisés (email du compte Supabase Auth)
create table if not exists public.admins (
  email text primary key
);

alter table public.orders enable row level security;
alter table public.admins enable row level security;

-- Le coach (email présent dans admins) peut tout lire et modifier
create or replace function public.is_coach() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where lower(email) = lower(auth.jwt() ->> 'email'));
$$;

drop policy if exists coach_select on public.orders;
drop policy if exists coach_update on public.orders;
drop policy if exists coach_delete on public.orders;
create policy coach_select on public.orders for select using (public.is_coach());
create policy coach_update on public.orders for update using (public.is_coach()) with check (public.is_coach());
create policy coach_delete on public.orders for delete using (public.is_coach());

drop policy if exists admins_self on public.admins;
create policy admins_self on public.admins for select using (lower(email) = lower(auth.jwt() ->> 'email'));

-- 3) Création d'une commande par un client (sans compte)
create or replace function public.create_order(p_service text, p_price integer, p_pay text, p_client jsonb)
returns text
language plpgsql security definer set search_path = public as $$
declare
  v_code  text;
  v_phone text := regexp_replace(coalesce(p_client ->> 'phone',''), '\D', '', 'g');
  v_chars text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  i int;
begin
  if length(v_phone) < 8 then raise exception 'phone_invalid'; end if;
  if length(coalesce(p_client ->> 'name','')) < 2 then raise exception 'name_invalid'; end if;
  if length(p_client::text) > 8000 then raise exception 'too_long'; end if;
  loop
    v_code := 'HP-';
    for i in 1..6 loop
      v_code := v_code || substr(v_chars, 1 + floor(random() * length(v_chars))::int, 1);
    end loop;
    exit when not exists (select 1 from public.orders where code = v_code);
  end loop;
  insert into public.orders (code, service, price, pay_method, client, phone_key)
  values (v_code, left(p_service, 60), p_price, left(p_pay, 30), p_client, right(v_phone, 4));
  return v_code;
end $$;

-- 4) Suivi d'une commande par le client (code + 4 derniers chiffres du téléphone)
create or replace function public.get_order(p_code text, p_phone4 text)
returns table (code text, created_at timestamptz, updated_at timestamptz, service text, price integer,
               pay_method text, status text, name text, plan jsonb, coach_note text)
language sql security definer set search_path = public as $$
  select o.code, o.created_at, o.updated_at, o.service, o.price, o.pay_method, o.status,
         o.client ->> 'name', case when o.status = 'sent' then o.plan else null end, o.coach_note
  from public.orders o
  where o.code = upper(trim(p_code)) and o.phone_key = right(regexp_replace(p_phone4, '\D', '', 'g'), 4);
$$;

revoke all on function public.create_order(text, integer, text, jsonb) from public;
revoke all on function public.get_order(text, text) from public;
grant execute on function public.create_order(text, integer, text, jsonb) to anon, authenticated;
grant execute on function public.get_order(text, text) to anon, authenticated;

-- 5) Mise à jour automatique de updated_at
create or replace function public.touch_updated() returns trigger language plpgsql as $$
begin new.updated_at := now(); return new; end $$;
drop trigger if exists orders_touch on public.orders;
create trigger orders_touch before update on public.orders for each row execute function public.touch_updated();

-- 6) Ajoutez ici l'email du coach (le même que le compte créé dans Authentication → Users)
-- insert into public.admins (email) values ('email-du-coach@gmail.com');
