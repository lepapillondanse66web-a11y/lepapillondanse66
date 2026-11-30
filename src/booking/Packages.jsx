import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePrice } from '../components/ServiceCard'
import Calendar from './Calendar'
import { BookingForm, BookingSuccess } from './BookingForm'
import { book, dayKey, fetchPackages, formatDay, formatTime, localLabel, tzName, visitorTz } from './api'

// Opciones de una clase, dentro de su página de reserva:
//   · clase de prueba (en la sala, con fecha) → onTrial() y sigue el calendario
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
  const [done, setDone] = useState(null)

  useEffect(() => {
    fetchPackages()
      .then((all) => setPacks(all.filter((p) => modes.includes(p.mode))))
      .catch(() => setPacks([]))
  }, [modes])

  // Online: se puede empezar cualquier día de las próximas 8 semanas
  const onlineDays = useMemo(() => {
    const m = new Map()
    for (let i = 1; i <= 56; i++) m.set(dayKey(Date.now() + i * 86400000), [])
    return m
  }, [])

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
  const calDays = mode === 'presencial' ? days : onlineDays

  function pickPlan(id) {
    const g = plans.find((x) => x.id === id)
    setPlan(id)
    setMode(g.packs.length === 1 ? g.packs[0].mode : g.packs.some((p) => p.mode === mode) ? mode : null)
    setStart(null)
  }

  // Texto de la fecha elegida (sala: día y hora de la clase; online: desde qué día)
  const slotIso = mode === 'presencial' && start ? days?.get(start)?.[0] : null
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
                onClick={() => { setMode(p.mode); setStart(null) }}>
                <span className="opt-card__name">{t(`packs.${p.mode}Title`)}</span>
                <span className="opt-card__note">{t(`packs.${p.mode}Text`)}</span>
                {theory(p) && <span className="opt-card__note opt-card__gem">✦ {t('packs.theory')}</span>}
              </button>
            ))}
          </div>
        </>
      )}
      {current && current.packs.length === 1 && pack && (
        <p className="info bk-text">{t(`packs.${pack.mode}Text`)}</p>
      )}

      {pack && (
        <>
          <h2 className="bk-step">{t(mode === 'presencial' ? 'packs.pickFirst' : 'packs.pickStart')}</h2>
          {!calDays ? (
            <p className="bk-loading">{t('booking.loading')}</p>
          ) : calDays.size === 0 ? (
            <p className="bk-empty">{t('booking.noSlots')}</p>
          ) : (
            <div className="plan-cal">
              <Calendar key={mode} days={calDays} today={dayKey(new Date())} selected={start} onSelect={setStart} />
              {start && (
                <p className="bk-chosen plan-cal__chosen">
                  <span>
                    <strong>{startText}</strong>
                    {slotIso && localLabel(slotIso, lang) && (
                      <span className="bk-france">{t('booking.localTime', { time: `${formatDay(slotIso, lang, visitorTz())} · ${formatTime(slotIso, lang, visitorTz())} (${tzName()})` })}</span>
                    )}
                  </span>
                </p>
              )}
            </div>
          )}
          {start && (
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
