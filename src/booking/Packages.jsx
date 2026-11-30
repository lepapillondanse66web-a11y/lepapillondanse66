import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { usePrice } from '../components/ServiceCard'
import { BookingForm, BookingSuccess } from './BookingForm'
import { book, fetchPackages, visitorTz } from './api'

// Opciones de una clase de danza, dentro de su página de reserva:
// clase de prueba (con fecha) o plan de 1 / 3 meses (sala u online, sin fecha).
// onTrial(): la alumna eligió la clase de prueba → sigue el calendario.
export default function DanceOptions({ classTitle, trialPrice, onTrial }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const price = usePrice()
  const [packs, setPacks] = useState(null)
  const [plan, setPlan] = useState(null) // 'meses-porSemana', ej. '1-1'
  const [mode, setMode] = useState(null)
  const [done, setDone] = useState(null)

  useEffect(() => {
    fetchPackages().then(setPacks).catch(() => setPacks([]))
  }, [])

  const months = (n) => (n === 1 ? t('packs.month1') : t('packs.months', { n }))
  const perWeek = (n) => (n === 1 ? t('packs.perWeek1') : t('packs.perWeek', { n }))

  // Un plan por combinación de meses y clases por semana (en sala y/u online)
  const plans = []
  for (const p of packs ?? []) {
    const id = `${p.months}-${p.per_week}`
    let g = plans.find((x) => x.id === id)
    if (!g) plans.push((g = { id, months: p.months, perWeek: p.per_week, packs: [] }))
    g.packs.push(p)
  }
  const current = plans.find((g) => g.id === plan)
  const pack = current?.packs.find((p) => p.mode === mode) ?? (current?.packs.length === 1 ? current.packs[0] : null)
  const from = (g) => Math.min(...g.packs.map((p) => Number(p.price)))

  function pickPlan(id) {
    setPlan(id)
    const g = plans.find((x) => x.id === id)
    setMode(g.packs.length === 1 ? g.packs[0].mode : null)
  }

  async function buy(values) {
    const notes = `[${t('packs.classLabel')}: ${classTitle}]${values.notes ? ' ' + values.notes : ''}`
    const res = await book({ ...values, notes, lang, tz: visitorTz(), packageKey: pack.key })
    setDone({ email: values.email, name: values.name, phone: values.phone, booking: res.booking })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (done) {
    const what = `${classTitle} · ${t('packs.planName', { months: months(pack.months) })} · ${t(`packs.${pack.mode}`)}`
    return <BookingSuccess title={t('packs.successTitle')} email={done.email} booking={done.booking}
      what={what} name={done.name} phone={done.phone} />
  }

  return (
    <div className="dance-opts">
      <h2 className="bk-step">{t('packs.question')}</h2>
      <div className="opt-cards" role="radiogroup">
        <button type="button" role="radio" aria-checked="false" className="opt-card" onClick={onTrial}>
          <span className="opt-card__name">{t('packs.trialName')}</span>
          <span className="opt-card__price">{price(trialPrice)}</span>
          <span className="opt-card__note">{t('packs.trialNote')}</span>
        </button>
        {plans.map((g) => (
          <button key={g.id} type="button" role="radio" aria-checked={plan === g.id}
            className={`opt-card ${plan === g.id ? 'is-on' : ''}`} onClick={() => pickPlan(g.id)}>
            <span className="opt-card__name">{t('packs.planName', { months: months(g.months) })}</span>
            <span className="opt-card__price">{price(from(g))}</span>
            <span className="opt-card__note">{perWeek(g.perWeek)}</span>
            <span className={`opt-card__note ${g.months >= 3 ? 'opt-card__gem' : ''}`}>
              {g.months >= 3 ? `✦ ${t('packs.theory')}` : t('packs.danceOnly')}
            </span>
          </button>
        ))}
      </div>
      {packs === null && <p className="bk-loading">{t('booking.loading')}</p>}

      {current && (
        <>
          {current.packs.length > 1 && (
            <>
              <h2 className="bk-step">{t('packs.where')}</h2>
              <div className="opt-cards opt-cards--two" role="radiogroup">
                {current.packs.map((p) => (
                  <button key={p.mode} type="button" role="radio" aria-checked={mode === p.mode}
                    className={`opt-card opt-card--wide ${mode === p.mode ? 'is-on' : ''}`} onClick={() => setMode(p.mode)}>
                    <span className="opt-card__name">{t(`packs.${p.mode}Title`)}</span>
                    <span className="opt-card__note">{t(`packs.${p.mode}Text`)}</span>
                  </button>
                ))}
              </div>
            </>
          )}
          {pack && (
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
