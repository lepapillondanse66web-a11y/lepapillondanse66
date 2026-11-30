-- Zona horaria de quien reserva (ej. 'America/Mexico_City'), para mostrarle
-- en los mails la hora de la clase en su país además de la hora de Francia.
alter table public.bookings add column if not exists client_tz text
  check (client_tz is null or char_length(client_tz) <= 64);
