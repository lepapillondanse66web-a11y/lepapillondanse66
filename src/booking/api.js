// Conexión con Supabase (base de datos y funciones de servidor).
// Solo se carga en las páginas de reservas y en el panel, así el resto del
// sitio no suma este peso.
import { createClient } from '@supabase/supabase-js'
import { TIMEZONE } from '../config/booking'

export const supabase = createClient(
  import.meta.env.VITE_SUPABASE_URL,
  import.meta.env.VITE_SUPABASE_ANON_KEY,
)

// Error con el código que manda el servidor ('slot_unavailable', etc.)
async function invoke(name, body) {
  const { data, error } = await supabase.functions.invoke(name, { body })
  if (error) {
    let code = 'generic'
    try {
      code = (await error.context.json()).error || code
    } catch {
      /* sin cuerpo JSON (sin conexión, etc.) */
    }
    throw Object.assign(new Error(code), { code })
  }
  return data
}

// ---------------------------------------------------------------------------
// Fechas en la zona de la agenda (Francia)
// ---------------------------------------------------------------------------
// '2026-11-04' del instante dado, en hora de Francia
export const dayKey = (date, tz = TIMEZONE) =>
  new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' })
    .format(new Date(date))

// Primera letra en mayúscula ("martes 4 de noviembre" → "Martes 4 de noviembre")
export const cap = (s) => s.charAt(0).toLocaleUpperCase() + s.slice(1)

const locale = (lang) => (lang === 'ar' ? 'ar-u-nu-latn' : lang === 'en' ? 'en-GB' : lang)

export const formatTime = (iso, lang, tz = TIMEZONE) =>
  new Intl.DateTimeFormat(locale(lang), { timeZone: tz, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
    .format(new Date(iso))

export const formatDay = (iso, lang, tz = TIMEZONE, opts = { weekday: 'long', day: 'numeric', month: 'long' }) =>
  cap(new Intl.DateTimeFormat(locale(lang), { timeZone: tz, ...opts }).format(new Date(iso)))

export const formatDateTime = (iso, lang, tz = TIMEZONE) =>
  cap(new Intl.DateTimeFormat(locale(lang), { timeZone: tz, dateStyle: 'full', timeStyle: 'short', hourCycle: 'h23' })
    .format(new Date(iso)))

// Zona horaria de quien visita (para mostrarle su hora si no está en Francia)
export const visitorTz = () => {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone
  } catch {
    return TIMEZONE
  }
}

export const sameOffset = (iso, tzA, tzB) => formatTime(iso, 'en', tzA) === formatTime(iso, 'en', tzB)

// Hora de quien reserva si no está en hora de Francia; con el día si cambia
// (ej.: 18:00 en Francia = 11:00 en México, mismo día; 3:00 del día siguiente en Japón).
// Devuelve null si está en la misma hora que Francia.
export const localLabel = (iso, lang, tz = visitorTz(), withDay = false) => {
  if (sameOffset(iso, TIMEZONE, tz)) return null
  const time = formatTime(iso, lang, tz)
  const otherDay = dayKey(iso, tz) !== dayKey(iso)
  if (!withDay && !otherDay) return time
  return `${formatDay(iso, lang, tz, { weekday: 'short', day: 'numeric', month: 'short' })} · ${time}`
}

// Nombre legible de la zona ("America/Mexico_City" → "Mexico City")
export const tzName = (tz = visitorTz()) => tz.split('/').pop().replace(/_/g, ' ')

// ---------------------------------------------------------------------------
// Sitio público
// ---------------------------------------------------------------------------
export async function fetchService(key) {
  const { data, error } = await supabase.from('services').select('*').eq('key', key).maybeSingle()
  if (error) throw error
  return data
}

export async function fetchServices() {
  const { data, error } = await supabase.from('services').select('*').order('sort')
  if (error) throw error
  return data
}

// Horarios libres de los próximos días: Map { '2026-11-04' => [iso, iso…] }
export async function fetchSlots(key, days = 62) {
  const today = dayKey(new Date())
  const until = dayKey(Date.now() + days * 86400000)
  const { data, error } = await supabase.rpc('available_slots', {
    p_service_key: key, p_from: today, p_to: until,
  })
  if (error) throw error
  const byDay = new Map()
  for (const { starts_at } of data) {
    const k = dayKey(starts_at)
    if (!byDay.has(k)) byDay.set(k, [])
    byDay.get(k).push(starts_at)
  }
  return byDay
}

// Vacaciones de las clases presenciales que empiezan en los próximos 90 días
export async function fetchClosures() {
  const today = dayKey(new Date())
  const until = dayKey(Date.now() + 90 * 86400000)
  const { data, error } = await supabase.from('class_closures')
    .select('starts_on, ends_on').gte('ends_on', today).lte('starts_on', until).order('starts_on')
  if (error) return []
  return data
}

// Horarios fijos de la sala, tal como están en el panel (Horarios → Clases de danza)
export async function fetchClassSlots() {
  const { data, error } = await supabase.from('class_slots')
    .select('weekday, start_time, end_time').order('weekday').order('start_time')
  if (error) return []
  return data
}

// "Lunes 18:00–19:15 · miércoles 11:00–12:00" en el idioma de la página
export function scheduleText(slots, lang) {
  const loc = lang === 'ar' ? 'ar' : lang
  const dow = (n) => new Date(Date.UTC(2024, 0, n)).toLocaleDateString(loc, { weekday: 'long', timeZone: 'UTC' }) // 1/1/2024 fue lunes
  const txt = slots.map((c) => `${dow(c.weekday)} ${c.start_time.slice(0, 5)}–${c.end_time.slice(0, 5)}`).join(' · ')
  return txt.charAt(0).toUpperCase() + txt.slice(1)
}

// Días enteros sin turnos (vacaciones o viajes de Zulgey), para los planes online
export async function fetchBlockedDays(from, to) {
  const { data, error } = await supabase.rpc('blocked_days', { p_from: from, p_to: to })
  if (error) return new Set()
  return new Set(data.map((r) => (typeof r === 'string' ? r : Object.values(r)[0])))
}

// Paquetes mensuales activos (los que Zulgey prende en el panel)
export async function fetchPackages() {
  const { data, error } = await supabase.from('packages').select('key, mode, months, per_week, price')
    .eq('active', true).gt('price', 0).order('sort')
  if (error) throw error
  return data
}

export async function fetchEvents() {
  const { data, error } = await supabase.rpc('public_events')
  if (error) throw error
  return data
}

export async function bookingByToken(token) {
  const { data, error } = await supabase.rpc('booking_by_token', { p_token: token })
  if (error) throw error
  return data?.[0] ?? null
}

export const book = (payload) => invoke('book', payload)
export const cancelBooking = (token) => invoke('cancel', { token })
export const notify = (bookingId, kind) => invoke('notify', { bookingId, kind })
export const notifyPackage = (packageId, kind) => invoke('notify', { packageId, kind })
