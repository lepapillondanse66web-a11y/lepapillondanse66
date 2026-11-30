-- ============================================================================
-- Primera clase gratis (30/11/2026): las clases con "1.ª clase gratis"
-- (free_trial) no cobran la primera reserva de cada alumna (por email).
-- Se corre una sola vez, después de 20261130000000_zona_horaria_alumna.sql
-- ============================================================================

-- Reserva (igual que antes) + primera clase gratis: si el servicio tiene
-- free_trial y es la primera reserva de ese email en un servicio con clase de
-- prueba (sin contar las canceladas), la reserva queda gratis y confirmada.
create or replace function public.create_booking(
  p_service_key text,
  p_starts_at   timestamptz,
  p_name        text,
  p_email       text,
  p_phone       text,
  p_lang        text,
  p_notes       text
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

  v_price := svc.price;
  if svc.free_trial and not exists (
    select 1 from bookings x join services s2 on s2.id = x.service_id
     where s2.free_trial and x.status <> 'cancelled'
       and lower(x.client_email) = lower(trim(p_email))
  ) then
    v_price := 0;
  end if;

  insert into bookings (service_id, starts_at, ends_at, status, price, is_class,
                        client_name, client_email, client_phone, lang, notes)
  values (svc.id, p_starts_at, v_end,
          case when v_price > 0 then 'pending_payment' else 'confirmed' end::booking_status,
          v_price, svc.category = 'dance',
          trim(p_name), lower(trim(p_email)), nullif(trim(p_phone), ''),
          coalesce(nullif(p_lang, ''), 'fr'), nullif(trim(p_notes), ''))
  returning * into b;
  return b;
end $$;

revoke execute on function public.create_booking(text, timestamptz, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_booking(text, timestamptz, text, text, text, text, text) to service_role;
