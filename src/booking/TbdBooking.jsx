import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Calendar from './Calendar'
import { BookingForm, BookingSuccess } from './BookingForm'
import { book, dayKey, fetchBlockedDays, fetchClosures, formatDay, visitorTz } from './api'

// Turno "a convenir": la persona elige el día (los que permite el servicio,
// ej. miércoles o sábado) y el horario lo arregla con Zulgey por WhatsApp.
// Con `trial` es la clase de prueba en la sala: sin los días de vacaciones de la sala.
const AHEAD = 60

export default function TbdBooking({ serviceKey, title, weekdays, trial = false, onBack }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [blocked, setBlocked] = useState(null)
  const [day, setDay] = useState(null)
  const [done, setDone] = useState(null)

  useEffect(() => {
    const from = dayKey(Date.now() + 86400000)
    const to = dayKey(Date.now() + AHEAD * 86400000)
    Promise.all([fetchBlockedDays(from, to), trial ? fetchClosures() : []])
      .then(([b, closures]) => {
        const all = new Set(b)
        // Vacaciones de la sala: no hay clase de prueba
        for (const z of closures) {
          for (let d = new Date(`${z.starts_on}T12:00:00Z`); dayKey(d) <= z.ends_on; d.setUTCDate(d.getUTCDate() + 1)) all.add(dayKey(d))
        }
        setBlocked(all)
      })
      .catch(() => setBlocked(new Set()))
  }, [trial])

  // Días posibles: desde mañana, solo los días de la semana permitidos (1 = lunes … 7 = domingo)
  const days = useMemo(() => {
    if (!blocked) return null
    const m = new Map()
    for (let i = 1; i <= AHEAD; i++) {
      const k = dayKey(Date.now() + i * 86400000)
      const dow = new Date(`${k}T12:00:00Z`).getUTCDay() || 7
      if (weekdays.includes(dow) && !blocked.has(k)) m.set(k, [])
    }
    return m
  }, [blocked, weekdays])

  const dayText = day ? `${formatDay(`${day}T12:00:00Z`, lang)} · ${t('tbd.time')}` : ''

  async function submit(values) {
    const res = await book({ ...values, lang, tz: visitorTz(), serviceKey, day, trial })
    setDone({ email: values.email, name: values.name, phone: values.phone, booking: res.booking })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (done) {
    return <BookingSuccess title={t('booking.successTitle')} email={done.email} booking={done.booking}
      what={trial ? `${title} (${t('booking.wa.trial')})` : title} start={dayText} name={done.name} phone={done.phone} />
  }

  return (
    <div className="tbd">
      {onBack && (
        <p className="bk-switch"><button type="button" className="bk-link" onClick={onBack}>
          {lang === 'ar' ? '→' : '←'} {t('packs.otherOptions')}</button></p>
      )}
      <h2 className="bk-step">{t('tbd.pickDay')}</h2>
      <p className="bk-tz tbd__note">{t(trial ? 'tbd.trialDays' : weekdays.length >= 7 ? 'tbd.anyDay' : 'tbd.days', { days: [...weekdays].sort().map((d) => t(`tbd.dow.${d}`)).join(` ${t('tbd.or')} `) })}</p>
      {!days ? (
        <p className="bk-loading">{t('booking.loading')}</p>
      ) : (
        <div className="plan-cal">
          <Calendar days={days} today={dayKey(new Date())} selected={day} onSelect={setDay} />
          {day && <p className="bk-chosen plan-cal__chosen"><span><strong>{dayText}</strong></span></p>}
        </div>
      )}
      {day && (
        <>
          <h2 className="bk-step">{t('booking.details')}</h2>
          <BookingForm onSubmit={submit} submitLabel={t('booking.submit')} />
        </>
      )}
    </div>
  )
}
