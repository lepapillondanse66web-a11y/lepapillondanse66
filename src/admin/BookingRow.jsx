import { useState } from 'react'
import { supabase, notify } from '../booking/api'
import { STATUS, dateInput, errText, fShort, fTime, money, nameOf, parisToIso, waLink } from './util'

const LANG = { fr: 'Francés', es: 'Español', en: 'Inglés', ar: 'Árabe' }

const digits = (p) => (p ?? '').replace(/\D/g, '').slice(-9)
const norm = (s) => (s ?? '').trim().toLowerCase()

// Otras clases de prueba de la misma persona (mismo email, teléfono o nombre)
function otherTrials(b, trials = []) {
  return trials.filter((x) => x.id !== b.id && (
    norm(x.client_email) === norm(b.client_email) ||
    (digits(b.client_phone).length >= 8 && digits(x.client_phone) === digits(b.client_phone)) ||
    norm(x.client_name) === norm(b.client_name)))
}

// Una reserva con sus acciones: pagada, cancelar, reenviar email…
// onChange(bookingActualizada) para refrescar la lista.
// onDelete(id): se llama al borrar definitivamente una reserva cancelada
export default function BookingRow({ b, onChange, onDelete, showDate = false, trials = [] }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const st = STATUS[b.status]
  const title = b.service ? nameOf(b.service.name) : nameOf(b.event?.title)
  const wa = waLink(b.client_phone)
  const others = otherTrials(b, trials)

  async function setStatus(status, { ask, kind } = {}) {
    if (status === 'cancelled' && !confirm(`¿Cancelar la reserva de ${b.client_name}?`)) return
    const tell = kind && confirm(ask)
    setBusy(true)
    setMsg(null)
    const { data, error } = await supabase.from('bookings').update({ status }).eq('id', b.id)
      .select('*, service:services(key, name), event:events(title)').single()
    if (error) {
      setMsg({ error: errText(error) })
    } else {
      onChange(data)
      if (tell) {
        try {
          await notify(b.id, kind)
          setMsg({ ok: 'Email enviado a la clienta.' })
        } catch {
          setMsg({ error: 'El cambio se guardó, pero no se pudo enviar el email.' })
        }
      }
    }
    setBusy(false)
  }

  // Borrar para siempre (solo reservas canceladas)
  async function remove() {
    const extra = b.is_trial ? '\n\nEra una clase de prueba: al borrarla, esta persona podría volver a reservar una clase de prueba.' : ''
    if (!confirm(`¿Borrar definitivamente la reserva de ${b.client_name}? No se puede deshacer.${extra}`)) return
    setBusy(true)
    setMsg(null)
    const { error } = await supabase.from('bookings').delete().eq('id', b.id)
    if (error) {
      setMsg({ error: errText(error) })
      setBusy(false)
    } else {
      onDelete?.(b.id)
    }
  }

  // Turno "a convenir": Zulgey fija el horario cuando lo arregla por WhatsApp
  const [fixDate, setFixDate] = useState(dateInput(b.starts_at))
  const [fixTime, setFixTime] = useState('')
  async function fixHour() {
    if (!fixTime) return setMsg({ error: 'Poné la hora.' })
    const start = parisToIso(fixDate, fixTime)
    const len = new Date(b.ends_at) - new Date(b.starts_at)
    const tell = confirm('¿Le mando a la clienta el email de confirmación con el día y la hora?')
    setBusy(true)
    setMsg(null)
    const { data, error } = await supabase.from('bookings')
      .update({ starts_at: start, ends_at: new Date(Date.parse(start) + len).toISOString(), time_tbd: false })
      .eq('id', b.id).select('*, service:services(key, name), event:events(title)').single()
    if (error) setMsg({ error: errText(error) })
    else {
      onChange(data)
      if (tell) {
        try { await notify(b.id, 'confirmation'); setMsg({ ok: 'Horario guardado y email enviado.' }) } catch { setMsg({ error: 'El horario se guardó, pero no se pudo enviar el email.' }) }
      } else setMsg({ ok: 'Horario guardado.' })
    }
    setBusy(false)
  }

  async function resend() {
    setBusy(true)
    setMsg(null)
    try {
      await notify(b.id, 'confirmation')
      setMsg({ ok: 'Email de confirmación reenviado.' })
    } catch {
      setMsg({ error: 'No se pudo enviar el email.' })
    }
    setBusy(false)
  }

  return (
    <li className={`adm-bk adm-bk--${st.tone}`}>
      <button className="adm-bk__head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="adm-bk__time">{b.time_tbd
          ? (showDate ? `${new Date(b.starts_at).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', timeZone: 'Europe/Paris' })} · a convenir` : 'Horario a convenir')
          : showDate ? fShort(b.starts_at) : `${fTime(b.starts_at)}–${fTime(b.ends_at)}`}</span>
        <span className="adm-bk__who">
          <strong>{b.client_name}</strong>
          <small>
            {b.event ? '★ ' : ''}{title}
            {b.is_trial && <span className="adm-trial"> · Clase de prueba</span>}
            {b.is_trial && others.length > 0 && <span className="adm-trial adm-trial--warn"> · ⚠ ya hizo una prueba</span>}
          </small>
        </span>
        <span className="adm-bk__price">{money(b.price)}</span>
        <span className={`adm-badge adm-badge--${st.tone}`}>{st.label}</span>
      </button>

      {open && (
        <div className="adm-bk__body">
          <dl className="adm-dl">
            <dt>Email</dt><dd><a href={`mailto:${b.client_email}`}>{b.client_email}</a></dd>
            <dt>Teléfono</dt>
            <dd>{b.client_phone ? <>{b.client_phone}{wa && <> · <a href={wa} target="_blank" rel="noopener">WhatsApp</a></>}</> : '—'}</dd>
            <dt>Idioma</dt><dd>{LANG[b.lang] ?? b.lang}</dd>
            {(b.is_trial || others.length > 0) && (
              <>
                <dt>Clase de prueba</dt>
                <dd>
                  {b.is_trial ? `Esta reserva es su clase de prueba (${Number(b.price) > 0 ? money(b.price) : 'gratis'}).` : ''}
                  {others.length > 0 && (
                    <>{b.is_trial ? ' ⚠ ' : ''}Ya hizo {others.length === 1 ? 'una clase de prueba' : `${others.length} clases de prueba`}: {others.map((x) => `${fShort(x.starts_at)} (${x.client_name}, ${x.client_email})`).join('; ')}</>
                  )}
                </dd>
              </>
            )}
            {b.notes && <><dt>Mensaje</dt><dd className="adm-pre">{b.notes}</dd></>}
            <dt>Reservó</dt><dd>{fShort(b.created_at)}{b.source === 'admin' ? ' (cargada a mano)' : ''}</dd>
            {b.paid_at && <><dt>Pagó</dt><dd>{fShort(b.paid_at)}</dd></>}
            {b.reminder_sent_at && <><dt>Recordatorio</dt><dd>enviado {fShort(b.reminder_sent_at)}</dd></>}
          </dl>
          {b.time_tbd && b.status !== 'cancelled' && (
            <div className="adm-inline adm-tbd">
              <strong>Horario a convenir.</strong> Cuando lo arreglen por WhatsApp:
              <label>Día <input type="date" value={fixDate} onChange={(e) => setFixDate(e.target.value)} /></label>
              <label>Hora (Francia) <input type="time" value={fixTime} onChange={(e) => setFixTime(e.target.value)} /></label>
              <button className="adm-btn adm-btn--main" disabled={busy} onClick={fixHour}>Fijar horario</button>
            </div>
          )}
          <div className="adm-actions">
            {b.status === 'pending_payment' && (
              <button className="adm-btn adm-btn--main" disabled={busy}
                onClick={() => setStatus('paid', { kind: 'paid', ask: '¿Le mando un email a la clienta avisando que recibiste el pago?' })}>
                ✓ Marcar como pagada
              </button>
            )}
            {b.status === 'paid' && (
              <button className="adm-btn" disabled={busy} onClick={() => setStatus('pending_payment')}>
                Volver a pendiente de pago
              </button>
            )}
            {b.status !== 'cancelled' && (
              <>
                <button className="adm-btn" disabled={busy} onClick={resend}>Reenviar email de confirmación</button>
                <button className="adm-btn adm-btn--danger" disabled={busy}
                  onClick={() => setStatus('cancelled', { kind: 'cancelled', ask: '¿Le mando un email a la clienta avisando la cancelación?' })}>
                  Cancelar reserva
                </button>
              </>
            )}
            {b.status === 'cancelled' && (
              <>
                <button className="adm-btn" disabled={busy}
                  onClick={() => setStatus(Number(b.price) > 0 ? 'pending_payment' : 'confirmed')}>
                  Reactivar
                </button>
                {onDelete && (
                  <button className="adm-btn adm-btn--danger" disabled={busy} onClick={remove}>
                    Borrar
                  </button>
                )}
              </>
            )}
          </div>
          {msg?.ok && <p className="adm-ok">{msg.ok}</p>}
          {msg?.error && <p className="adm-error">{msg.error}</p>}
        </div>
      )}
    </li>
  )
}
