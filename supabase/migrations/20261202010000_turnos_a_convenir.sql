-- ============================================================================
-- Turnos online "a convenir" (pedido de Zulgey, 2/12/2026)
-- Las terapias y acompañamiento son todas online: la persona elige el día
-- (miércoles o sábado) y el horario se arregla por WhatsApp. La llamada
-- gratuita "Conozcámonos" puede ser cualquier día, horario a convenir.
--   · services.tbd_days: días de la semana permitidos (1 = lunes … 7 = domingo).
--     Si es null, el servicio sigue con calendario de horarios.
--   · bookings.time_tbd: la reserva tiene día pero todavía no hora. Se guarda a
--     las 12:00 (hora de Francia) hasta que Zulgey fija el horario en el panel.
-- Se corre una sola vez, después de 20261202000000_dias_sin_online.sql
-- ============================================================================

alter table public.services add column if not exists tbd_days int[];
alter table public.bookings add column if not exists time_tbd boolean not null default false;

update public.services set tbd_days = '{3,6}' where category = 'care';
update public.services set tbd_days = '{1,2,3,4,5,6,7}' where category = 'call';

create or replace function public.create_booking_tbd(
  p_service_key text,
  p_day         date,
  p_name        text,
  p_email       text,
  p_phone       text,
  p_lang        text,
  p_notes       text
) returns public.bookings
language plpgsql volatile security definer set search_path = public as $$
declare
  st      settings;
  svc     services;
  b       bookings;
  v_today date;
  v_start timestamptz;
begin
  select * into st from settings where id = 1;
  select * into svc from services where key = p_service_key and active;
  if not found then raise exception 'service_not_found'; end if;
  if svc.tbd_days is null or p_day is null then raise exception 'invalid_input'; end if;

  v_today := (now() at time zone st.timezone)::date;
  if p_day <= v_today or p_day > v_today + 120
     or not (extract(isodow from p_day)::int = any (svc.tbd_days))
     or exists (select 1 from blocked_days(p_day, p_day)) then
    raise exception 'slot_unavailable';
  end if;

  v_start := (p_day + time '12:00') at time zone st.timezone;
  insert into bookings (service_id, starts_at, ends_at, status, price, is_class, is_trial, time_tbd,
                        client_name, client_email, client_phone, lang, notes)
  values (svc.id, v_start, v_start + make_interval(mins => svc.minutes * greatest(svc.sessions, 1)),
          case when svc.price > 0 then 'pending_payment' else 'confirmed' end::booking_status,
          svc.price, false, false, true,
          trim(p_name), lower(trim(p_email)), nullif(trim(p_phone), ''),
          coalesce(nullif(p_lang, ''), 'fr'), nullif(trim(p_notes), ''))
  returning * into b;
  return b;
end $$;

revoke execute on function public.create_booking_tbd(text, date, text, text, text, text, text) from public, anon, authenticated;
grant execute on function public.create_booking_tbd(text, date, text, text, text, text, text) to service_role;
