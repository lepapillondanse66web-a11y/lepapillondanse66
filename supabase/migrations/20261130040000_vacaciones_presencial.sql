-- ============================================================================
-- Vacaciones de las clases presenciales (pedido de Zulgey, 30/11/2026)
-- Las clases presenciales (lunes y miércoles) van de la segunda semana de
-- septiembre al 30 de junio y paran en las vacaciones escolares.
-- Las sesiones online siguen todo el año: por eso esto NO usa "blocks"
-- (que frena toda la agenda), sino una tabla propia que solo saca las clases.
-- ============================================================================

create table public.class_closures (
  id        uuid primary key default gen_random_uuid(),
  starts_on date not null,
  ends_on   date not null check (ends_on >= starts_on),
  label     text
);

alter table public.class_closures enable row level security;
create policy "vacaciones visibles" on public.class_closures for select using (true);
create policy "admin class_closures" on public.class_closures
  for all using (public.is_admin()) with check (public.is_admin());
grant select on public.class_closures to anon;
grant select, insert, update, delete on public.class_closures to authenticated, service_role;

-- Fechas que pasó Zulgey (ciclo 2026-2027). Las fechas son inclusivas.
insert into public.class_closures (starts_on, ends_on, label) values
  ('2026-12-21', '2027-01-03', 'Vacances de Noël'),
  ('2027-03-22', '2027-03-28', 'Semaine sainte'),
  ('2027-07-01', '2027-09-12', 'Vacances d''été');

create or replace function public.available_slots(p_service_key text, p_from date, p_to date)
returns table (starts_at timestamptz)
language plpgsql stable security definer set search_path = public as $$
declare
  st      settings;
  svc     services;
  v_today date;
  v_from  date;
  v_to    date;
begin
  select * into st from settings where id = 1;
  select * into svc from services where key = p_service_key and active;
  if not found then return; end if;

  v_today := (now() at time zone st.timezone)::date;
  v_from  := greatest(p_from, v_today);
  v_to    := least(p_to, v_today + st.max_days_ahead, v_from + 62);
  if v_to < v_from then return; end if;

  if svc.category = 'dance' then
    return query
    with classes as (
      select (d::date + c.start_time) at time zone st.timezone as c_start,
             (d::date + c.end_time)   at time zone st.timezone as c_end,
             c.capacity
        from generate_series(v_from::timestamp, v_to::timestamp, interval '1 day') d
        join class_slots c on c.weekday = extract(isodow from d)
    )
    select k.c_start
      from classes k
     where k.c_start >= now() + make_interval(hours => st.min_notice_hours)
       and not exists (
         select 1 from blocks b
          where tstzrange(b.starts_at, b.ends_at) && tstzrange(k.c_start, k.c_end))
       and not exists (
         select 1 from class_closures z
          where (k.c_start at time zone st.timezone)::date between z.starts_on and z.ends_on)
       and (select count(*) from bookings x
             where x.is_class and x.status <> 'cancelled' and x.starts_at = k.c_start) < k.capacity
     order by k.c_start;
    return;
  end if;

  return query
  with windows as (
    select (d::date + a.start_time) at time zone st.timezone as w_start,
           (d::date + a.end_time)   at time zone st.timezone as w_end
      from generate_series(v_from::timestamp, v_to::timestamp, interval '1 day') d
      join availability a on a.weekday = extract(isodow from d)
  ),
  candidates as (
    select gs as slot
      from windows w,
           generate_series(w.w_start,
                           w.w_end - make_interval(mins => svc.minutes),
                           make_interval(mins => st.slot_step_minutes)) gs
  ),
  busy as (
    select range from busy_ranges(
      (v_from::timestamp at time zone st.timezone) - interval '1 day',
      (v_to::timestamp   at time zone st.timezone) + interval '2 day')
  )
  select distinct c.slot
    from candidates c
   where c.slot >= now() + make_interval(hours => st.min_notice_hours)
     and not exists (
       select 1 from busy b
        where b.range && tstzrange(
          c.slot - make_interval(mins => st.buffer_minutes),
          c.slot + make_interval(mins => svc.minutes + st.buffer_minutes))
     )
   order by c.slot;
end $$;
