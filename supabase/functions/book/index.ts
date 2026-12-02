// POST /functions/v1/book
// Reserva de un servicio o inscripción a un evento desde el sitio.
// Body: { serviceKey, startsAt }, { eventId } o { packageKey } (paquete mensual), más
//       o { serviceKey, day } (turno online con horario a convenir por WhatsApp)
//       { name, email, phone?, notes?, lang, tz?, trial?, startsOn? (planes), website (trampa anti-spam, vacío) }
import { admin, clean, cors, errorCode, isEmail, json, LANGS, loadFull, loadPackage, paypalLink } from '../_shared/common.ts'
import { sendAll } from '../_shared/email.ts'
import { adminEmail, adminPackageEmail, confirmationEmail, packageEmail } from '../_shared/templates.ts'

const validTz = (tz: string) => {
  try {
    new Intl.DateTimeFormat('en', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors })
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405)

  let body: Record<string, unknown>
  try {
    body = await req.json()
  } catch {
    return json({ error: 'invalid_input' }, 400)
  }

  // Los robots llenan el campo oculto "website": se les responde OK sin reservar
  if (clean(body.website, 200)) return json({ ok: true, booking: null })

  const name = clean(body.name, 120)
  const email = clean(body.email, 200).toLowerCase()
  const phone = clean(body.phone, 40)
  const notes = clean(body.notes, 2000)
  const lang = LANGS.includes(body.lang as never) ? (body.lang as string) : 'fr'
  if (!name || !isEmail(email)) return json({ error: 'invalid_input' }, 400)

  const db = admin()
  const tz = clean(body.tz, 64)

  // Paquete mensual: no tiene fecha, Zulgey lo activa cuando recibe el pago
  if (typeof body.packageKey === 'string') {
    const { data, error } = await db.rpc('create_package_purchase', {
      p_package_key: body.packageKey, p_name: name, p_email: email,
      p_phone: phone, p_lang: lang, p_notes: notes,
      p_starts_on: typeof body.startsOn === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.startsOn) ? body.startsOn : null,
    }).single()
    if (error || !data) {
      const code = errorCode(error?.message)
      if (code === 'server_error') console.error(error)
      return json({ error: code }, code === 'server_error' ? 500 : 409)
    }
    const id = (data as { id: string }).id
    if (tz && tz !== 'Europe/Paris' && validTz(tz)) await db.from('package_purchases').update({ client_tz: tz }).eq('id', id)
    const f = await loadPackage(id)
    const emailed = await sendAll([packageEmail(f, 'new'), adminPackageEmail(f)])
    return json({
      ok: true,
      emailed,
      booking: { status: f.purchase.status, price: f.purchase.price, paypalUrl: paypalLink(f.settings.paypal_url, f.purchase.price) },
    })
  }

  const rpc = typeof body.eventId === 'string'
    ? db.rpc('register_event', {
        p_event_id: body.eventId, p_name: name, p_email: email,
        p_phone: phone, p_lang: lang, p_notes: notes,
      })
    : typeof body.serviceKey === 'string' && typeof body.day === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(body.day)
      // Turno "a convenir" (online, o la clase de prueba en la sala): día elegido,
      // el horario se arregla por WhatsApp
      ? db.rpc('create_booking_tbd', {
          p_service_key: body.serviceKey, p_day: body.day, p_name: name, p_email: email,
          p_phone: phone, p_lang: lang, p_notes: notes, p_trial: body.trial === true,
        })
    : typeof body.serviceKey === 'string' && typeof body.startsAt === 'string'
      ? db.rpc('create_booking', {
          p_service_key: body.serviceKey, p_starts_at: body.startsAt, p_name: name,
          p_email: email, p_phone: phone, p_lang: lang, p_notes: notes,
          p_trial: body.trial === true,
        })
      : null
  if (!rpc) return json({ error: 'invalid_input' }, 400)

  const { data, error } = await rpc.single()
  if (error || !data) {
    const code = errorCode(error?.message)
    if (code === 'server_error') console.error(error)
    return json({ error: code }, code === 'server_error' ? 500 : 409)
  }

  // Zona horaria de quien reserva (la manda el sitio): para los mails
  const id = (data as { id: string }).id
  if (tz && tz !== 'Europe/Paris' && validTz(tz)) {
    const { error: tzError } = await db.from('bookings').update({ client_tz: tz }).eq('id', id)
    if (tzError) console.error('client_tz', tzError.message) // si falta la columna, se sigue igual
  }

  const f = await loadFull(id)
  const emailed = await sendAll([confirmationEmail(f), adminEmail(f, 'new')])

  const b = f.booking
  return json({
    ok: true,
    emailed,
    booking: {
      status: b.status,
      price: b.price,
      startsAt: b.starts_at,
      endsAt: b.ends_at,
      paypalUrl: b.status === 'pending_payment' ? paypalLink(f.settings.paypal_url, b.price) : null,
    },
  })
})
