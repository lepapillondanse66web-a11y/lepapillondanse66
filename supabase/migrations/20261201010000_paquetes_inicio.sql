-- ============================================================================
-- Planes: la alumna elige cuándo empieza (pedido de David y Zulgey, 30/11/2026)
--   · En la sala: elige su primera clase (lunes o miércoles) en el calendario.
--   · Online: elige la fecha desde la que quiere empezar (los días se arreglan
--     con Zulgey).
-- Además "Preparación corporal" es solo online: no tiene clase de prueba (la
-- prueba de 15 € es en la sala, lunes o miércoles).
-- Se corre una sola vez, después de 20261201000000_paquetes.sql
-- ============================================================================

update public.services set free_trial = false where key = 'pilatesOnline';

drop function if exists public.create_package_purchase(text, text, text, text, text, text);

create or replace function public.create_package_purchase(
  p_package_key text,
  p_name        text,
  p_email       text,
  p_phone       text,
  p_lang        text,
  p_notes       text,
  p_starts_on   date default null
) returns public.package_purchases
language plpgsql volatile security definer set search_path = public as $$
declare
  pk    packages;
  r     package_purchases;
  today date := (now() at time zone (select timezone from settings where id = 1))::date;
begin
  select * into pk from packages where key = p_package_key and active and price > 0;
  if not found then raise exception 'service_not_found'; end if;

  if p_starts_on is not null then
    if p_starts_on < today or p_starts_on > today + 120 then raise exception 'invalid_input'; end if;
    -- En la sala tiene que ser un día con clase y fuera de las vacaciones
    if pk.mode = 'presencial' and (
         not exists (select 1 from class_slots c where c.weekday = extract(isodow from p_starts_on))
         or exists (select 1 from class_closures z where p_starts_on between z.starts_on and z.ends_on)
       ) then
      raise exception 'slot_unavailable';
    end if;
  end if;

  insert into package_purchases (package_id, status, price, client_name, client_email,
                                 client_phone, lang, notes, starts_on)
  values (pk.id, 'pending_payment', pk.price, trim(p_name), lower(trim(p_email)),
          nullif(trim(p_phone), ''), coalesce(nullif(p_lang, ''), 'fr'), nullif(trim(p_notes), ''),
          p_starts_on)
  returning * into r;
  return r;
end $$;

revoke execute on function public.create_package_purchase(text, text, text, text, text, text, date) from public, anon, authenticated;
grant execute on function public.create_package_purchase(text, text, text, text, text, text, date) to service_role;
