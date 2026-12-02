import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { supabase } from '../booking/api'
import { WEEKDAYS, errText, nameOf } from './util'

const CATEGORY = { call: 'Llamada gratis', dance: 'Clase de danza', care: 'Terapia y acompañamiento' }
const hhmm = (t) => t?.slice(0, 5)

// /admin/servicios: todo lo de cada clase o servicio en un solo lugar
// (dónde se da, cómo se reserva, clase de prueba, precio y duración).
// Lo que se guarda acá cambia la página enseguida, sin tocar código.
export default function Services() {
  const [rows, setRows] = useState(null)
  const [slots, setSlots] = useState([])
  const [error, setError] = useState(null)

  useEffect(() => {
    supabase.from('services').select('*').order('sort').then(({ data, error }) => {
      if (error) setError(errText(error))
      else setRows(data)
    })
    supabase.from('class_slots').select('weekday, start_time, end_time').order('weekday').order('start_time')
      .then(({ data }) => setSlots(data ?? []))
  }, [])

  const salle = slots.map((c) => `${WEEKDAYS[c.weekday - 1]} ${hhmm(c.start_time)}–${hhmm(c.end_time)}`).join(' · ')

  return (
    <section>
      <h1>Servicios</h1>
      <p className="adm-help">
        Cada clase o servicio, con todo lo que se puede cambiar. Lo que guardes se ve enseguida en la página.
        Todas las horas son de Francia.
      </p>
      {error && <p className="adm-error">{error}</p>}
      {!rows ? <p>Cargando…</p> : (
        <ul className="adm-cards">
          {rows.map((s) => <ServiceCard key={s.id} s={s} salle={salle} />)}
        </ul>
      )}
    </section>
  )
}

// Casillas de lunes a domingo (1 = lunes … 7 = domingo)
function Days({ value, onChange, label }) {
  const toggle = (d) => onChange(value.includes(d) ? value.filter((x) => x !== d) : [...value, d].sort())
  return (
    <div className="adm-days" role="group" aria-label={label}>
      {WEEKDAYS.map((name, i) => (
        <label key={name} className={`adm-day ${value.includes(i + 1) ? 'is-on' : ''}`}>
          <input type="checkbox" checked={value.includes(i + 1)} onChange={() => toggle(i + 1)} />
          {name}
        </label>
      ))}
    </div>
  )
}

function ServiceCard({ s: initial, salle }) {
  const [s, setS] = useState(initial)
  const [v, setV] = useState(() => ({
    active: initial.active,
    // Danza: dónde se dan los planes de 1 y 3 meses
    inSalle: initial.plan_modes?.includes('presencial') ?? false,
    inOnline: initial.category === 'dance' ? (initial.plan_modes?.includes('online') ?? false) : initial.online,
    // Otros servicios: día elegido + horario por WhatsApp, o calendario con horas
    tbd: !!initial.tbd_days?.length,
    tbdDays: initial.tbd_days ?? [],
    trial: initial.free_trial,
    trialPrice: Number(initial.trial_price ?? 0),
    trialDays: initial.trial_days ?? [1, 3],
    price: Number(initial.price),
    minutes: initial.minutes,
    sessions: initial.sessions ?? 1,
  }))
  const [msg, setMsg] = useState(null)
  const [busy, setBusy] = useState(false)
  const set = (patch) => { setV((x) => ({ ...x, ...patch })); setMsg(null) }

  const dance = s.category === 'dance'
  const withPlans = dance && (v.inSalle || v.inOnline)

  async function save(e) {
    e.preventDefault()
    if (!dance && v.tbd && !v.tbdDays.length) return setMsg({ error: 'Marcá al menos un día de la semana.' })
    if (dance && v.trial && !v.trialDays.length) return setMsg({ error: 'Marcá en qué días se puede hacer la clase de prueba.' })
    if (dance && v.trial && !(v.trialPrice > 0)) return setMsg({ error: 'Poné el precio de la clase de prueba.' })
    const patch = {
      active: v.active,
      price: Number(v.price) || 0,
      minutes: Number(v.minutes),
      sessions: Number(v.sessions) || 1,
    }
    if (dance) {
      const modes = [v.inSalle && 'presencial', v.inOnline && 'online'].filter(Boolean)
      Object.assign(patch, {
        plan_modes: modes.length ? modes : null,
        online: v.inOnline,
        free_trial: v.trial,
        trial_price: Number(v.trialPrice) || 0,
        trial_days: v.trial ? v.trialDays : s.trial_days,
      })
    } else {
      Object.assign(patch, { online: v.inOnline, tbd_days: v.tbd ? v.tbdDays : null })
    }
    setBusy(true)
    const { data, error } = await supabase.from('services').update(patch).eq('id', s.id).select().single()
    setBusy(false)
    if (error) setMsg({ error: errText(error) })
    else { setS(data); setMsg({ ok: 'Guardado ✓ Ya se ve en la página.' }) }
  }

  return (
    <li className="adm-box adm-svc">
      <form onSubmit={save}>
        <div className="adm-svc__head">
          <div>
            <h2 className="adm-svc__name">{nameOf(s.name)}</h2>
            <span className="adm-svc__cat">{CATEGORY[s.category] ?? s.category}</span>
          </div>
          <label className={`adm-switch ${v.active ? 'is-on' : ''}`}>
            <input type="checkbox" checked={v.active} onChange={(e) => set({ active: e.target.checked })} />
            {v.active ? 'Se puede reservar' : 'Oculto en la página'}
          </label>
        </div>

        <fieldset className="adm-svc__part">
          <legend>¿Dónde se da?</legend>
          {dance ? (
            <>
              <div className="adm-opts">
                <label className="adm-check"><input type="checkbox" checked={v.inSalle} onChange={(e) => set({ inSalle: e.target.checked })} /> En la sala (Perpignan)</label>
                <label className="adm-check"><input type="checkbox" checked={v.inOnline} onChange={(e) => set({ inOnline: e.target.checked })} /> Online</label>
              </div>
              {v.inSalle && (
                <p className="adm-note">
                  Horarios de la sala: <strong>{salle || 'sin horarios cargados'}</strong>.{' '}
                  Se cambian en <Link to="/admin/horarios">Horarios → Clases de danza</Link>, y las vacaciones de la sala también.
                </p>
              )}
              {v.inOnline && <p className="adm-note">Online: la alumna elige desde qué día empieza y los días y horarios se arreglan por WhatsApp.</p>}
              {withPlans && (
                <p className="adm-note">Se reserva con planes de 1 y 3 meses. Los precios están en <Link to="/admin/paquetes">Paquetes</Link>.</p>
              )}
            </>
          ) : (
            <div className="adm-opts">
              <label className="adm-check"><input type="radio" name={`where-${s.id}`} checked={v.inOnline} onChange={() => set({ inOnline: true })} /> Online</label>
              <label className="adm-check"><input type="radio" name={`where-${s.id}`} checked={!v.inOnline} onChange={() => set({ inOnline: false })} /> En la sala (Perpignan)</label>
            </div>
          )}
        </fieldset>

        {!dance && (
          <fieldset className="adm-svc__part">
            <legend>¿Cómo se reserva?</legend>
            <div className="adm-opts adm-opts--col">
              <label className="adm-check"><input type="radio" name={`how-${s.id}`} checked={v.tbd} onChange={() => set({ tbd: true })} /> Elige el día y el horario se arregla por WhatsApp</label>
              <label className="adm-check"><input type="radio" name={`how-${s.id}`} checked={!v.tbd} onChange={() => set({ tbd: false })} /> Elige día y hora en el calendario (según el horario de atención)</label>
            </div>
            {v.tbd && (
              <>
                <p className="adm-label">Días que se pueden elegir:</p>
                <Days value={v.tbdDays} onChange={(tbdDays) => set({ tbdDays })} label="Días que se pueden elegir" />
              </>
            )}
            {!v.tbd && <p className="adm-note">El horario de atención se cambia en <Link to="/admin/horarios">Horarios</Link>.</p>}
          </fieldset>
        )}

        {dance && (
          <fieldset className="adm-svc__part">
            <legend>Clase de prueba</legend>
            <label className="adm-check"><input type="checkbox" checked={v.trial} onChange={(e) => set({ trial: e.target.checked })} /> Tiene clase de prueba</label>
            {v.trial && (
              <>
                <p className="adm-note">Siempre en la sala. La alumna elige el día y el horario se arregla por WhatsApp. Una sola vez por persona.</p>
                <label className="adm-field adm-field--short"><span>Precio de la prueba (€)</span>
                  <input type="number" min="1" step="0.5" value={v.trialPrice} onChange={(e) => set({ trialPrice: e.target.value })} />
                </label>
                <p className="adm-label">Días de la clase de prueba:</p>
                <Days value={v.trialDays} onChange={(trialDays) => set({ trialDays })} label="Días de la clase de prueba" />
              </>
            )}
          </fieldset>
        )}

        <fieldset className="adm-svc__part">
          <legend>Precio y duración</legend>
          <div className="adm-opts">
            {!withPlans && (
              <label className="adm-field adm-field--short"><span>{s.sessions > 1 || v.sessions > 1 ? 'Precio total (€)' : 'Precio (€)'}</span>
                <input type="number" min="0" step="0.5" value={v.price} onChange={(e) => set({ price: e.target.value })} />
              </label>
            )}
            <label className="adm-field adm-field--short"><span>Duración de cada sesión (min)</span>
              <input type="number" min="5" max="480" required value={v.minutes} onChange={(e) => set({ minutes: e.target.value })} />
            </label>
            {s.category === 'care' && (
              <label className="adm-field adm-field--short"><span>Cantidad de sesiones</span>
                <input type="number" min="1" max="50" required value={v.sessions} onChange={(e) => set({ sessions: e.target.value })} />
              </label>
            )}
          </div>
          {!withPlans && Number(v.price) === 0 && <p className="adm-note">Con precio 0 la reserva queda confirmada sin pago.</p>}
        </fieldset>

        <div className="adm-svc__save">
          <button className="adm-btn adm-btn--main" disabled={busy}>{busy ? 'Guardando…' : 'Guardar cambios'}</button>
          {msg?.ok && <span className="adm-ok">{msg.ok}</span>}
          {msg?.error && <span className="adm-error">{msg.error}</span>}
        </div>
      </form>
    </li>
  )
}
