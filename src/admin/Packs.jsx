import { useCallback, useEffect, useState } from 'react'
import { supabase, notifyPackage } from '../booking/api'
import { STATUS, errText, fShort, money, todayParis, waLink } from './util'

const LANG = { fr: 'Francés', es: 'Español', en: 'Inglés', ar: 'Árabe' }
const MODE = { presencial: 'Sala', online: 'Online' }
const SELECT = '*, pack:packages(key, mode, months, per_week)'

export const packName = (p) =>
  `${MODE[p.mode]} · ${p.months === 1 ? '1 mes' : `${p.months} meses`}${p.per_week > 1 ? ` · ${p.per_week} clases por semana` : ''}`

const fDate = (d) => new Date(`${d}T12:00:00Z`).toLocaleDateString('es-AR', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' })

// En qué está cada compra
function phase(x, today) {
  if (x.status === 'cancelled') return 'cancelled'
  if (x.status === 'pending_payment') return 'pending'
  if (x.ends_on && x.ends_on < today) return 'expired'
  return 'active'
}
const PHASES = [
  ['pending', 'Sin pagar'],
  ['active', 'Activos'],
  ['expired', 'Vencidos'],
  ['cancelled', 'Cancelados'],
]

// /admin/paquetes: compras de paquetes mensuales y precios
export default function Packs() {
  const [rows, setRows] = useState(null)
  const [packs, setPacks] = useState(null)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('pending')

  const load = useCallback(async () => {
    const [r, p] = await Promise.all([
      supabase.from('package_purchases').select(SELECT).order('created_at', { ascending: false }).limit(300),
      supabase.from('packages').select('*').order('sort'),
    ])
    if (r.error || p.error) setError(errText(r.error || p.error))
    else { setRows(r.data); setPacks(p.data) }
  }, [])

  useEffect(() => { load() }, [load])

  if (!rows) return <p>{error || 'Cargando…'}</p>

  const today = todayParis()
  const count = (k) => rows.filter((x) => phase(x, today) === k).length
  const list = rows.filter((x) => phase(x, today) === tab)
  const replace = (x) => setRows((all) => all.map((y) => (y.id === x.id ? x : y)))
  const drop = (id) => setRows((all) => all.filter((y) => y.id !== id))

  return (
    <section>
      <h1>Paquetes</h1>
      <p className="adm-help">
        Paquetes mensuales comprados desde la página. Cuando te paguen, marcalos como pagados: ahí empieza a correr
        el paquete (desde hoy, o desde la fecha que elijas). En los de la sala, las vacaciones cargadas en Horarios
        se suman solas al vencimiento.
      </p>
      {error && <p className="adm-error">{error}</p>}

      <div className="adm-filters" role="tablist">
        {PHASES.map(([k, label]) => (
          <button key={k} role="tab" aria-selected={tab === k} className={tab === k ? 'is-active' : ''} onClick={() => setTab(k)}>
            {label} ({count(k)})
          </button>
        ))}
        <button className="adm-link" onClick={load}>↻ Actualizar</button>
      </div>

      {list.length === 0 ? <p className="adm-muted">Nada por acá.</p> : (
        <ul className="adm-list">
          {list.map((x) => <PurchaseRow key={x.id} x={x} today={today} onChange={replace} onDelete={drop} />)}
        </ul>
      )}

      <Prices packs={packs} onSaved={load} />
    </section>
  )
}

function PurchaseRow({ x, today, onChange, onDelete }) {
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState(null)
  const [start, setStart] = useState(x.starts_on || today)
  const ph = phase(x, today)
  const st = ph === 'expired' ? { label: 'Vencido', tone: 'off' } : ph === 'active' ? { label: 'Activo', tone: 'ok' } : STATUS[x.status]
  const wa = waLink(x.client_phone)

  async function save(patch, { kind, ask } = {}) {
    const tell = kind && confirm(ask)
    setBusy(true)
    setMsg(null)
    const { data, error } = await supabase.from('package_purchases').update(patch).eq('id', x.id).select(SELECT).single()
    if (error) setMsg({ error: errText(error) })
    else {
      onChange(data)
      if (tell) {
        try {
          await notifyPackage(x.id, kind)
          setMsg({ ok: 'Email enviado a la clienta.' })
        } catch {
          setMsg({ error: 'El cambio se guardó, pero no se pudo enviar el email.' })
        }
      }
    }
    setBusy(false)
  }

  async function remove() {
    if (!confirm(`¿Borrar definitivamente el paquete de ${x.client_name}? No se puede deshacer.`)) return
    setBusy(true)
    const { error } = await supabase.from('package_purchases').delete().eq('id', x.id)
    if (error) { setMsg({ error: errText(error) }); setBusy(false) } else onDelete(x.id)
  }

  return (
    <li className={`adm-bk adm-bk--${st.tone}`}>
      <button className="adm-bk__head" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className="adm-bk__time">
          {x.starts_on ? `${fDate(x.starts_on)} → ${fDate(x.ends_on)}` : fShort(x.created_at)}
        </span>
        <span className="adm-bk__who">
          <strong>{x.client_name}</strong>
          <small>{packName(x.pack)}{x.pack.mode === 'online' && x.pack.months >= 3 ? ' · con material teórico' : ''}</small>
        </span>
        <span className="adm-bk__price">{money(x.price)}</span>
        <span className={`adm-badge adm-badge--${st.tone}`}>{st.label}</span>
      </button>

      {open && (
        <div className="adm-bk__body">
          <dl className="adm-dl">
            <dt>Email</dt><dd><a href={`mailto:${x.client_email}`}>{x.client_email}</a></dd>
            <dt>Teléfono</dt>
            <dd>{x.client_phone ? <>{x.client_phone}{wa && <> · <a href={wa} target="_blank" rel="noopener">WhatsApp</a></>}</> : '—'}</dd>
            <dt>Idioma</dt><dd>{LANG[x.lang] ?? x.lang}</dd>
            {x.client_tz && <><dt>Zona horaria</dt><dd>{x.client_tz.replace(/_/g, ' ')}</dd></>}
            {x.notes && <><dt>Mensaje</dt><dd className="adm-pre">{x.notes}</dd></>}
            <dt>Compró</dt><dd>{fShort(x.created_at)}</dd>
            {x.paid_at && <><dt>Pagó</dt><dd>{fShort(x.paid_at)}</dd></>}
            {x.starts_on && <><dt>Vigencia</dt><dd>del {fDate(x.starts_on)} al {fDate(x.ends_on)} (incluido)</dd></>}
          </dl>

          {x.status !== 'cancelled' && (
            <div className="adm-inline">
              <label>Empieza el <input type="date" value={start} onChange={(e) => setStart(e.target.value)} /></label>
              {x.status === 'paid' && start !== x.starts_on && (
                <button className="adm-btn" disabled={busy} onClick={() => save({ starts_on: start })}>Cambiar fecha</button>
              )}
            </div>
          )}

          <div className="adm-actions">
            {x.status === 'pending_payment' && (
              <button className="adm-btn adm-btn--main" disabled={busy}
                onClick={() => save({ status: 'paid', starts_on: start }, { kind: 'paid', ask: '¿Le mando un email a la clienta avisando que el paquete ya está activo?' })}>
                ✓ Marcar como pagado
              </button>
            )}
            {x.status === 'pending_payment' && (
              <button className="adm-btn" disabled={busy}
                onClick={async () => { setBusy(true); try { await notifyPackage(x.id, 'confirmation'); setMsg({ ok: 'Email reenviado (con el botón de WhatsApp para pagar).' }) } catch { setMsg({ error: 'No se pudo enviar el email.' }) } setBusy(false) }}>
                Reenviar email con el pago
              </button>
            )}
            {x.status === 'paid' && (
              <button className="adm-btn" disabled={busy} onClick={() => save({ status: 'pending_payment', starts_on: null })}>
                Volver a sin pagar
              </button>
            )}
            {x.status !== 'cancelled' ? (
              <button className="adm-btn adm-btn--danger" disabled={busy}
                onClick={() => confirm(`¿Cancelar el paquete de ${x.client_name}?`) && save({ status: 'cancelled' })}>
                Cancelar
              </button>
            ) : (
              <>
                <button className="adm-btn" disabled={busy} onClick={() => save({ status: 'pending_payment', starts_on: null })}>Reactivar</button>
                <button className="adm-btn adm-btn--danger" disabled={busy} onClick={remove}>Borrar</button>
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

// Precios y cuáles se muestran en la página
function Prices({ packs, onSaved }) {
  const [error, setError] = useState(null)
  async function save(e) {
    e.preventDefault()
    const form = new FormData(e.currentTarget)
    setError(null)
    for (const p of packs) {
      const price = Number(form.get(`price-${p.id}`)) || 0
      const active = form.get(`active-${p.id}`) === 'on'
      if (active && price <= 0) return setError(`Para mostrar «${packName(p)}» en la página ponele un precio.`)
      if (price !== Number(p.price) || active !== p.active) {
        const { error } = await supabase.from('packages').update({ price, active }).eq('id', p.id)
        if (error) return setError(errText(error))
      }
    }
    onSaved()
  }
  return (
    <form className="adm-box" onSubmit={save}>
      <h2>Precios de los paquetes</h2>
      <p className="adm-help">Marcá «En la página» para que se pueda comprar. Los online de 3 meses dicen «Incluye material teórico» (los de la sala son solo danza).</p>
      <table className="adm-table">
        <thead><tr><th>Paquete</th><th>Precio (€)</th><th>En la página</th></tr></thead>
        <tbody>
          {packs.map((p) => (
            <tr key={p.id}>
              <td>{packName(p)}</td>
              <td><input name={`price-${p.id}`} type="number" min="0" step="1" defaultValue={Number(p.price)} style={{ width: '6em' }} /></td>
              <td><input name={`active-${p.id}`} type="checkbox" defaultChecked={p.active} aria-label="En la página" /></td>
            </tr>
          ))}
        </tbody>
      </table>
      {error && <p className="adm-error">{error}</p>}
      <button className="adm-btn adm-btn--main">Guardar precios</button>
    </form>
  )
}
