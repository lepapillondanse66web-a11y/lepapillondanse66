-- ============================================================================
-- Paquetes mensuales (pedido de Zulgey, 30/11/2026)
-- La alumna compra un paquete desde la página y lo paga por PayPal o por
-- transferencia (WhatsApp). Zulgey lo marca como pagado en el panel.
--   · Presencial (sala, lunes y/o miércoles): 1 mes 45 €, 3 meses 150 €.
--     Las vacaciones de la sala (class_closures) no se descuentan: el paquete
--     se corre esos días.
--   · Online: 1 mes 45 €, 3 meses 150 €. Los días y horas se arreglan con
--     Zulgey (miércoles o sábado a la tarde). Online sigue todo el año.
--   · Presencial 2 clases por semana: se crea apagado hasta que Zulgey le
--     ponga precio en el panel.
-- Se corre una sola vez, después de 20261130040000_vacaciones_presencial.sql
-- ============================================================================

create table public.packages (
  id        uuid primary key default gen_random_uuid(),
  key       text unique not null,
  mode      text not null check (mode in ('presencial', 'online')),
  months    int not null check (months between 1 and 12),
  per_week  int not null default 1 check (per_week between 1 and 7),
  price     numeric(8,2) not null default 0 check (price >= 0),
  active    boolean not null default true,
  sort      int not null default 0
);

insert into public.packages (key, mode, months, per_week, price, active, sort) values
  ('presencial1',  'presencial', 1, 1, 45,  true,  1),
  ('presencial3',  'presencial', 3, 1, 150, true,  2),
  ('presencial1x2','presencial', 1, 2, 0,   false, 3),
  ('presencial3x2','presencial', 3, 2, 0,   false, 4),
  ('online1',      'online',     1, 1, 45,  true,  5),
  ('online3',      'online',     3, 1, 150, true,  6);

create table public.package_purchases (
  id           uuid primary key default gen_random_uuid(),
  package_id   uuid not null references public.packages (id) on delete restrict,
  status       public.booking_status not null default 'pending_payment',
  price        numeric(8,2) not null default 0,
  client_name  text not null check (length(client_name) between 1 and 120),
  client_email text not null check (client_email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  client_phone text check (length(client_phone) <= 40),
  client_tz    text,
  lang         text not null default 'fr' check (lang in ('fr', 'es', 'en', 'ar')),
  notes        text check (length(notes) <= 2000),
  starts_on    date,   -- desde cuándo vale (se pone solo al marcarlo pagado)
  ends_on      date,   -- hasta cuándo vale (incluido), con las vacaciones sumadas
  paid_at      timestamptz,
  cancelled_at timestamptz,
  created_at   timestamptz not null default now()
);
create index on public.package_purchases (created_at desc);

-- Último día del paquete. En presencial, cada día de vacaciones de la sala que
-- cae adentro lo corre un día (y si al correrse entra en otras vacaciones,
-- también se suman).
create or replace function public.package_end(p_start date, p_months int, p_presencial boolean)
returns date
language plpgsql stable set search_path = public as $$
declare
  v_end  date := (p_start + make_interval(months => p_months))::date - 1;
  v_prev date;
  v_days int;
begin
  if not p_presencial then return v_end; end if;
  loop
    v_prev := v_end;
    select coalesce(sum(least(z.ends_on, v_end) - greatest(z.starts_on, p_start) + 1), 0)
      into v_days
      from class_closures z
     where z.starts_on <= v_end and z.ends_on >= p_start;
    v_end := (p_start + make_interval(months => p_months))::date - 1 + v_days;
    exit when v_end = v_prev;
  end loop;
  return v_end;
end $$;

-- Fechas y estados automáticos: al marcarlo pagado arranca hoy (si Zulgey no
-- puso otra fecha) y se calcula el vencimiento.
create function public.package_purchases_dates() returns trigger
language plpgsql set search_path = public as $$
declare
  pk packages;
begin
  if new.status = 'paid' and (tg_op = 'INSERT' or old.status <> 'paid') then
    new.paid_at := coalesce(new.paid_at, now());
  elsif new.status <> 'paid' then
    new.paid_at := null;
  end if;
  if new.status = 'cancelled' and (tg_op = 'INSERT' or old.status <> 'cancelled') then
    new.cancelled_at := now();
  elsif new.status <> 'cancelled' then
    new.cancelled_at := null;
  end if;

  if new.status = 'paid' and new.starts_on is null then
    new.starts_on := (now() at time zone (select timezone from settings where id = 1))::date;
  end if;
  if new.starts_on is not null then
    select * into pk from packages where id = new.package_id;
    new.ends_on := package_end(new.starts_on, pk.months, pk.mode = 'presencial');
  else
    new.ends_on := null;
  end if;
  return new;
end $$;

create trigger package_purchases_dates
  before insert or update of status, starts_on, package_id on public.package_purchases
  for each row execute function public.package_purchases_dates();

-- Compra desde la página (la llama la función "book" con la service key)
create or replace function public.create_package_purchase(
  p_package_key text,
  p_name        text,
  p_email       text,
  p_phone       text,
  p_lang        text,
  p_notes       text
) returns public.package_purchases
language plpgsql volatile security definer set search_path = public as $$
declare
  pk packages;
  r  package_purchases;
begin
  select * into pk from packages where key = p_package_key and active and price > 0;
  if not found then raise exception 'service_not_found'; end if;

  insert into package_purchases (package_id, status, price, client_name, client_email,
                                 client_phone, lang, notes)
  values (pk.id, 'pending_payment', pk.price, trim(p_name), lower(trim(p_email)),
          nullif(trim(p_phone), ''), coalesce(nullif(p_lang, ''), 'fr'), nullif(trim(p_notes), ''))
  returning * into r;
  return r;
end $$;

alter table public.packages          enable row level security;
alter table public.package_purchases enable row level security;
create policy "paquetes activos visibles" on public.packages for select using (active and price > 0);
create policy "admin packages"  on public.packages          for all using (public.is_admin()) with check (public.is_admin());
create policy "admin purchases" on public.package_purchases for all using (public.is_admin()) with check (public.is_admin());

grant select on public.packages to anon;
grant select, insert, update, delete on public.packages, public.package_purchases to authenticated, service_role;
revoke execute on function public.create_package_purchase(text, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_package_purchase(text, text, text, text, text, text) to service_role;
