-- ============================================================================
-- Clase de prueba elegida por la alumna (30/11/2026)
-- Al reservar una clase con prueba gratis, la alumna elige "clase de prueba"
-- (gratis, una sola vez por persona) o "clase normal" (paga). La reserva
-- queda marcada con is_trial para verla en el panel.
-- Reemplaza la regla automática de 20261130010000_primera_clase_gratis.sql
-- ============================================================================

alter table public.bookings add column if not exists is_trial boolean not null default false;

-- Las reservas gratis que ya hizo la regla automática pasan a ser de prueba
update public.bookings b set is_trial = true
  from public.services s
 where s.id = b.service_id and s.free_trial and s.price > 0 and b.price = 0;

drop function if exists public.create_booking(text, timestamptz, text, text, text, text, text);

create or replace function public.create_booking(
  p_service_key text,
  p_starts_at   timestamptz,
  p_name        text,
  p_email       text,
  p_phone       text,
  p_lang        text,
  p_notes       text,
  p_trial       boolean default false
) returns public.bookings
language plpgsql volatile security definer set search_path = public as $$
declare
  st    settings;
  svc   services;
  b     bookings;
  v_price numeric;
  v_day date;
  v_end timestamptz;
begin
  perform pg_advisory_xact_lock(hashtext('papillon-bookings'));

  select * into st from settings where id = 1;
  select * into svc from services where key = p_service_key and active;
  if not found then raise exception 'service_not_found'; end if;
  if p_trial and not svc.free_trial then raise exception 'invalid_input'; end if;

  v_day := (p_starts_at at time zone st.timezone)::date;
  if not exists (
    select 1 from available_slots(p_service_key, v_day, v_day) s
     where s.starts_at = p_starts_at
  ) then
    raise exception 'slot_unavailable';
  end if;

  v_end := p_starts_at + make_interval(mins => svc.minutes);
  if svc.category = 'dance' then
    select (v_day + c.end_time) at time zone st.timezone into v_end
      from class_slots c
     where c.weekday = extract(isodow from v_day)
       and (v_day + c.start_time) at time zone st.timezone = p_starts_at
     limit 1;
  end if;

  -- Clase de prueba: solo en servicios que la ofrecen y una vez por persona
  -- (mismo email o mismo teléfono, sin contar las canceladas)
  v_price := svc.price;
  if p_trial then
    if exists (
      select 1 from bookings x
       where x.is_trial and x.status <> 'cancelled'
         and (lower(x.client_email) = lower(trim(p_email))
              or (length(regexp_replace(coalesce(p_phone, ''), '\D', '', 'g')) >= 8
                  and right(regexp_replace(coalesce(x.client_phone, ''), '\D', '', 'g'), 9)
                    = right(regexp_replace(p_phone, '\D', '', 'g'), 9)))
    ) then
      raise exception 'trial_used';
    end if;
    v_price := 0;
  end if;

  insert into bookings (service_id, starts_at, ends_at, status, price, is_class, is_trial,
                        client_name, client_email, client_phone, lang, notes)
  values (svc.id, p_starts_at, v_end,
          case when v_price > 0 then 'pending_payment' else 'confirmed' end::booking_status,
          v_price, svc.category = 'dance', coalesce(p_trial, false),
          trim(p_name), lower(trim(p_email)), nullif(trim(p_phone), ''),
          coalesce(nullif(p_lang, ''), 'fr'), nullif(trim(p_notes), ''))
  returning * into b;
  return b;
end $$;

revoke execute on function public.create_booking(text, timestamptz, text, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.create_booking(text, timestamptz, text, text, text, text, text, boolean) to service_role;
