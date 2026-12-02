-- ============================================================================
-- Días sin turnos (pedido de Zulgey, 2/12/2026)
-- Del 20/12/2026 al 3/1/2027 no hay turnos online (ni en la sala). Se carga como
-- bloqueo de agenda, así las sesiones online no se pueden reservar esos días.
-- blocked_days() le dice a la página qué días enteros están bloqueados, para que
-- el calendario de los planes online tampoco los ofrezca. Devuelve solo fechas
-- (no el motivo, que es privado de Zulgey).
-- ============================================================================

create or replace function public.blocked_days(p_from date, p_to date)
returns setof date
language sql stable security definer set search_path = public as $$
  select d::date
    from generate_series(p_from, p_to, interval '1 day') d
   where exists (
     select 1 from blocks b
      where b.starts_at <= (d::date::timestamp at time zone (select timezone from settings where id = 1))
        and b.ends_at   >= ((d::date + 1)::timestamp at time zone (select timezone from settings where id = 1))
   )
$$;
grant execute on function public.blocked_days(date, date) to anon, authenticated;

insert into public.blocks (starts_at, ends_at, label) values
  (('2026-12-20'::timestamp at time zone 'Europe/Paris'), ('2027-01-04'::timestamp at time zone 'Europe/Paris'),
   'Vacaciones de Navidad: sin turnos online ni en la sala');
