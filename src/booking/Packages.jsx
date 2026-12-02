import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePrice } from '../components/ServiceCard'
import Calendar from './Calendar'
import { BookingForm, BookingSuccess } from './BookingForm'
import { book, dayKey, fetchBlockedDays, fetchClassSlots, fetchPackages, scheduleText, formatDay, formatTime, localLabel, tzName, visitorTz } from './api'

// Opciones de una clase, dentro de su página de reserva:
//   · clase de prueba (en la sala; día elegido, horario por WhatsApp) → onTrial()
//   · plan de 1 / 3 meses, en la sala o online (según `modes`):
//       sala   → elige su primera clase (lunes o miércoles) en el calendario
//       online → elige desde qué día quiere empezar (días a convenir con Zulgey)
// El material teórico va solo en el plan online de 3 meses o más.
const theory = (p) => p.mode === 'online' && p.months >= 3

export default function DanceOptions({ classTitle, modes, days, trialPrice, onTrial }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const price = usePrice()
  const [packs, setPacks] = useState(null)
  const [plan, setPlan] = useState(null) // 'meses-porSemana', ej. '1-1'
  const [mode, setMode] = useState(null)
  const [start, setStart] = useState(null) // 'AAAA-MM-DD'
  const [time, setTime] = useState(null) // en la sala: la clase elegida (iso)
  const [done, setDone] = useState(null)

  const [blocked, setBlocked] = useState(() => new Set())
  // Horarios de la sala tal como están en el panel, para el texto de la opción
  const [slots, setSlots] = useState([])
  useEffect(() => { fetchClassSlots().then(setSlots) }, [])
  const schedule = scheduleText(slots, lang)
  useEffect(() => {
    fetchBlockedDays(dayKey(Date.now() + 86400000), dayKey(Date.now() + 56 * 86400000)).then(setBlocked)
  }, [])

  useEffect(() => {
    fetchPackages()
      .then((all) => setPacks(all.filter((p) => modes.includes(p.mode))))
      .catch(() => setPacks([]))
  }, [modes])

  // Online: se puede empezar cualquier día de las próximas 8 semanas
  const onlineDays = useMemo(() => {
    const m = new Map()
    for (let i = 1; i <= 56; i++) {
      const k = dayKey(Date.now() + i * 86400000)
      if (!blocked.has(k)) m.set(k, [])
    }
    return m
  }, [blocked])

  const months = (n) => (n === 1 ? t('packs.month1') : t('packs.months', { n }))
  const perWeek = (n) => (n === 1 ? t('packs.perWeek1') : t('packs.perWeek', { n }))

  // Un plan por combinación de meses y clases por semana
  const plans = []
  for (const p of packs ?? []) {
    const id = `${p.months}-${p.per_week}`
    let g = plans.find((x) => x.id === id)
    if (!g) plans.push((g = { id, months: p.months, perWeek: p.per_week, packs: [] }))
    g.packs.push(p)
  }
  const current = plans.find((g) => g.id === plan)
  const pack = current?.packs.find((p) => p.mode === mode) ?? null
  const from = (g) => Math.min(...g.packs.map((p) => Number(p.price)))
  // En la sala se puede empezar cualquier día con clase (lunes o miércoles,
  // según los horarios cargados en el panel)
  const calDays = mode === 'presencial' ? days : onlineDays

  function pickPlan(id) {
    const g = plans.find((x) => x.id === id)
    setPlan(id)
    setMode(g.packs.length === 1 ? g.packs[0].mode : g.packs.some((p) => p.mode === mode) ? mode : null)
    setStart(null)
    setTime(null)
  }

  // Texto de la fecha elegida (sala: día y hora de la clase; online: desde qué día)
  const slotIso = mode === 'presencial' ? time : null
  const ready = mode === 'presencial' ? !!time : !!start
  const tz = visitorTz()
  const startText = !start ? '' : slotIso
    ? `${t('packs.firstClass')}: ${formatDay(slotIso, lang)} · ${formatTime(slotIso, lang)} (${t('booking.franceTime')})`
    : `${t('packs.startFrom')}: ${formatDay(`${start}T12:00:00Z`, lang)}`

  async function buy(values) {
    const notes = `[${t('packs.classLabel')}: ${classTitle}]${values.notes ? ' ' + values.notes : ''}`
    const res = await book({ ...values, notes, lang, tz: visitorTz(), packageKey: pack.key, startsOn: start })
    setDone({ email: values.email, name: values.name, phone: values.phone, booking: res.booking })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (done) {
    const what = `${classTitle} · ${t('packs.planName', { months: months(pack.months) })} · ${t(`packs.${pack.mode}`)}`
    return <BookingSuccess title={t('packs.successTitle')} email={done.email} booking={done.booking}
      what={what} start={startText} name={done.name} phone={done.phone} />
  }

  const planNote = (g) => {
    if (g.packs.every(theory)) return <span className="opt-card__note opt-card__gem">✦ {t('packs.theory')}</span>
    if (g.packs.some(theory)) return <span className="opt-card__note opt-card__gem">✦ {t('packs.theoryOnline')}</span>
    return <span className="opt-card__note">{t('packs.classesOnly')}</span>
  }

  return (
    <div className="dance-opts">
      <h2 className="bk-step">{t('packs.question')}</h2>
      <div className="opt-cards" role="radiogroup">
        {trialPrice > 0 && (
          <button type="button" role="radio" aria-checked="false" className="opt-card" onClick={onTrial}>
            <span className="opt-card__name">{t('packs.trialName')}</span>
            <span className="opt-card__price">{price(trialPrice)}</span>
            <span className="opt-card__note">{t('packs.trialNote')}</span>
          </button>
        )}
        {plans.map((g) => (
          <button key={g.id} type="button" role="radio" aria-checked={plan === g.id}
            className={`opt-card ${plan === g.id ? 'is-on' : ''}`} onClick={() => pickPlan(g.id)}>
            <span className="opt-card__name">{t('packs.planName', { months: months(g.months) })}</span>
            <span className="opt-card__price">{price(from(g))}</span>
            <span className="opt-card__note">{perWeek(g.perWeek)}</span>
            {planNote(g)}
          </button>
        ))}
      </div>
      {packs === null && <p className="bk-loading">{t('booking.loading')}</p>}

      {current && current.packs.length > 1 && (
        <>
          <h2 className="bk-step">{t('packs.where')}</h2>
          <div className="opt-cards opt-cards--two" role="radiogroup">
            {current.packs.map((p) => (
              <button key={p.mode} type="button" role="radio" aria-checked={mode === p.mode}
                className={`opt-card opt-card--wide ${mode === p.mode ? 'is-on' : ''}`}
                onClick={() => { setMode(p.mode); setStart(null); setTime(null) }}>
                <span className="opt-card__name">{t(`packs.${p.mode}Title`)}</span>
                <span className="opt-card__note">{t(`packs.${p.mode}Text`, { schedule })}</span>
                {theory(p) && <span className="opt-card__note opt-card__gem">✦ {t('packs.theory')}</span>}
              </button>
            ))}
          </div>
        </>
      )}
      {current && current.packs.length === 1 && pack && (
        <p className="info bk-text">{t(`packs.${pack.mode}Text`, { schedule })}</p>
      )}

      {pack && (
        <>
          <h2 className="bk-step">{t(mode === 'presencial' ? 'packs.pickFirst' : 'packs.pickStart')}</h2>
          {!calDays ? (
            <p className="bk-loading">{t('booking.loading')}</p>
          ) : calDays.size === 0 ? (
            <p className="bk-empty">{t('booking.noSlots')}</p>
          ) : (
            <div className="bk-pick">
              <div>
                <Calendar key={mode} days={calDays} today={dayKey(new Date())} selected={start}
                  onSelect={(k) => { setStart(k); setTime(null) }} />
              </div>
              <div className="bk-times-wrap">
                {mode === 'presencial' ? (
                  <>
                    <h2 className="bk-step">{t('booking.pickTime')}</h2>
                    {start && days?.has(start) && (
                      <>
                        <p className="bk-day">{formatDay(days.get(start)[0], lang)}</p>
                        <ul className="bk-times">
                          {days.get(start).map((iso) => (
                            <li key={iso}>
                              <button type="button" className={`bk-time ${time === iso ? 'is-on' : ''}`}
                                aria-pressed={time === iso} onClick={() => setTime(iso)}>
                                {localLabel(iso, lang, tz) ?? formatTime(iso, lang)}
                              </button>
                            </li>
                          ))}
                        </ul>
                      </>
                    )}
                  </>
                ) : (
                  start && <p className="bk-tz">{t('packs.onlineTime')}</p>
                )}
              </div>
            </div>
          )}
          {ready && (
            <p className="bk-chosen plan-cal__chosen">
              <span>
                <strong>{startText}</strong>
                {slotIso && localLabel(slotIso, lang) && (
                  <span className="bk-france">{t('booking.localTime', { time: `${formatDay(slotIso, lang, tz)} · ${formatTime(slotIso, lang, tz)} (${tzName()})` })}</span>
                )}
              </span>
            </p>
          )}
          {ready && (
            <>
              <h2 className="bk-step">{t('booking.details')}</h2>
              <BookingForm key={pack.key} onSubmit={buy}
                submitLabel={t('packs.submit', { amount: price(Number(pack.price)) })} />
              <p className="bk-privacy">{t('packs.note')}</p>
            </>
          )}
        </>
      )}
    </div>
  )
}
