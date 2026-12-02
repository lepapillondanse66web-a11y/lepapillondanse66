-- ============================================================================
-- Todo editable desde el panel (pedido de David, 2/12/2026)
--   · services.plan_modes: dónde se dan los planes de 1 y 3 meses
--     ('presencial' = en la sala, 'online'). Null = el servicio no tiene planes.
--     Antes estaba escrito en el código del sitio.
--   · services.trial_days: días de la semana de la clase de prueba
--     (1 = lunes … 7 = domingo). La prueba es siempre en la sala y el horario
--     se arregla por WhatsApp: se reserva solo el día.
--   · create_booking_tbd(..., p_trial): reserva la clase de prueba "a convenir".
--   · class_slots se puede leer desde la página, para mostrar los horarios de
--     la sala tal como están cargados en el panel.
-- Se corre una sola vez, después de 20261202010000_turnos_a_convenir.sql
-- ============================================================================

alter table public.services add column if not exists plan_modes text[]
  check (plan_modes <@ array['presencial', 'online']);
alter table public.services add column if not exists trial_days int[]
  check (trial_days <@ array[1, 2, 3, 4, 5, 6, 7]);

update public.services set plan_modes = '{presencial,online}' where key in ('intuitiveDance', 'orientalIntuitive');
update public.services set plan_modes = '{online}' where key = 'pilatesOnline';
update public.services set trial_days = '{1,3}' where free_trial;

alter table public.services add constraint tbd_days_valid check (tbd_days <@ array[1, 2, 3, 4, 5, 6, 7]);

-- Los horarios de la sala son públicos (día y hora, nada más)
drop policy if exists "public class_slots" on public.class_slots;
create policy "public class_slots" on public.class_slots for select to anon using (true);
grant select on public.class_slots to anon;

drop function if exists public.create_booking_tbd(text, date, text, text, text, text, text);

create or replace function public.create_booking_tbd(
  p_service_key text,
  p_day         date,
  p_name        text,
  p_email       text,
  p_phone       text,
  p_lang        text,
  p_notes       text,
  p_trial       boolean default false
) returns public.bookings
language plpgsql volatile security definer set search_path = public as $$
declare
  st      settings;
  svc     services;
  b       bookings;
  v_today date;
  v_start timestamptz;
  v_days  int[];
  v_price numeric;
begin
  perform pg_advisory_xact_lock(hashtext('papillon-bookings'));

  select * into st from settings where id = 1;
  select * into svc from services where key = p_service_key and active;
  if not found then raise exception 'service_not_found'; end if;

  v_days := case when p_trial then svc.trial_days else svc.tbd_days end;
  if p_day is null or v_days is null or cardinality(v_days) = 0
     or (p_trial and not svc.free_trial) then
    raise exception 'invalid_input';
  end if;

  v_today := (now() at time zone st.timezone)::date;
  if p_day <= v_today or p_day > v_today + 120
     or not (extract(isodow from p_day)::int = any (v_days))
     or exists (select 1 from blocked_days(p_day, p_day))
     or (p_trial and exists (select 1 from class_closures z where p_day between z.starts_on and z.ends_on)) then
    raise exception 'slot_unavailable';
  end if;

  v_price := svc.price;
  if p_trial then
    -- Una sola clase de prueba por persona (mismo email o mismo teléfono)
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
    v_price := svc.trial_price;
  end if;

  v_start := (p_day + time '12:00') at time zone st.timezone;
  insert into bookings (service_id, starts_at, ends_at, status, price, is_class, is_trial, time_tbd,
                        client_name, client_email, client_phone, lang, notes)
  values (svc.id, v_start,
          v_start + make_interval(mins => svc.minutes * case when p_trial then 1 else greatest(svc.sessions, 1) end),
          case when v_price > 0 then 'pending_payment' else 'confirmed' end::booking_status,
          v_price, coalesce(p_trial, false), coalesce(p_trial, false), true,
          trim(p_name), lower(trim(p_email)), nullif(trim(p_phone), ''),
          coalesce(nullif(p_lang, ''), 'fr'), nullif(trim(p_notes), ''))
  returning * into b;
  return b;
end $$;

revoke execute on function public.create_booking_tbd(text, date, text, text, text, text, text, boolean) from public, anon, authenticated;
grant execute on function public.create_booking_tbd(text, date, text, text, text, text, text, boolean) to service_role;
