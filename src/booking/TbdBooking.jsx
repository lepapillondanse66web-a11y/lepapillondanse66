import { useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import Calendar from './Calendar'
import { BookingForm, BookingSuccess } from './BookingForm'
import { book, dayKey, fetchBlockedDays, formatDay, visitorTz } from './api'

// Turno online "a convenir": la persona elige el día (los que permite el servicio,
// ej. miércoles o sábado) y el horario lo arregla con Zulgey por WhatsApp.
const AHEAD = 60

export default function TbdBooking({ serviceKey, title, weekdays }) {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const [blocked, setBlocked] = useState(null)
  const [day, setDay] = useState(null)
  const [done, setDone] = useState(null)

  useEffect(() => {
    fetchBlockedDays(dayKey(Date.now() + 86400000), dayKey(Date.now() + AHEAD * 86400000))
      .then(setBlocked)
      .catch(() => setBlocked(new Set()))
  }, [])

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
    const res = await book({ ...values, lang, tz: visitorTz(), serviceKey, day })
    setDone({ email: values.email, name: values.name, phone: values.phone, booking: res.booking })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (done) {
    return <BookingSuccess title={t('booking.successTitle')} email={done.email} booking={done.booking}
      what={title} start={dayText} name={done.name} phone={done.phone} />
  }

  return (
    <div className="tbd">
      <h2 className="bk-step">{t('tbd.pickDay')}</h2>
      <p className="bk-tz tbd__note">{t(weekdays.length >= 7 ? 'tbd.anyDay' : 'tbd.days', { days: weekdays.map((d) => t(`tbd.dow.${d}`)).join(` ${t('tbd.or')} `) })}</p>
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
