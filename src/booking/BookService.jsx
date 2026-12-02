import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Helmet } from 'react-helmet-async'
import { ServiceMeta, usePrice } from '../components/ServiceCard'
import { findService } from '../config/booking'
import Calendar from './Calendar'
import { BookingForm, BookingSuccess } from './BookingForm'
import DanceOptions from './Packages'
import TbdBooking from './TbdBooking'
import { book, dayKey, fetchClosures, fetchService, fetchSlots, formatDay, formatTime, localLabel, sameOffset, tzName, visitorTz } from './api'

// /:lang/reserver/:key → elegir día, horario y completar datos
const shortDay = (d, lang) => new Date(`${d}T12:00:00Z`).toLocaleDateString(lang === 'ar' ? 'ar' : lang, { day: 'numeric', month: 'short', timeZone: 'UTC' })

export default function BookService() {
  const { key, lang } = useParams()
  const { t } = useTranslation()
  const [service, setService] = useState(null)
  const [days, setDays] = useState(null)
  const [failed, setFailed] = useState(false)
  const [day, setDay] = useState(null)
  const [slot, setSlot] = useState(null)
  const [done, setDone] = useState(null)
  const [closures, setClosures] = useState([])
  const [trialChosen, setTrialChosen] = useState(false)

  const load = () =>
    Promise.all([fetchService(key), fetchSlots(key)])
      .then(([s, d]) => {
        setService(s)
        setDays(d)
        // Abre con el primer día libre ya elegido (o mantiene el elegido si sigue libre)
        setDay((cur) => (cur && d.has(cur) ? cur : [...d.keys()].sort()[0] ?? null))
      })
      .catch(() => setFailed(true))

  useEffect(() => {
    load()
    fetchClosures().then(setClosures)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  const isCall = key === 'call'
  const title = isCall ? t('book.call.title') : t(`services.items.${key}.title`, { defaultValue: service?.name?.[lang] || '' })
  const text = isCall ? t('book.call.text') : t(`services.items.${key}.text`, { defaultValue: '' })
  // Precio y duración: los de la base (los que edita Zulgey) o los del sitio
  const meta = service
    ? { key, price: Number(service.price), minutes: service.minutes, online: service.online, freeTrial: service.free_trial, trialPrice: Number(service.trial_price ?? 0), sessions: service.sessions, plans: service.plan_modes?.length ? service.plan_modes : undefined }
    : findService(key)

  const price = usePrice()
  // Clases de danza: primero se elige clase de prueba o plan de 1 / 3 meses.
  // Dónde se dan los planes lo marca Zulgey en el panel (plan_modes)
  const modes = service ? (service.plan_modes?.length ? service.plan_modes : null) : findService(key)?.plans
  const withPlans = !!modes
  const hasTrial = !!(meta?.freeTrial && meta.trialPrice > 0)
  const tz = visitorTz()
  const showLocal = slot && !sameOffset(slot, 'Europe/Paris', tz)

  async function submit(values) {
    try {
      // Si reserva desde otro país, Zulgey ve también la hora de la alumna
      const local = localLabel(slot, 'es', tz, true)
      const notes = local
        ? `[Hora de la alumna: ${local} (${tzName(tz)})]${values.notes ? ' ' + values.notes : ''}`
        : values.notes
      const res = await book({ ...values, notes, lang, tz, serviceKey: key, startsAt: slot })
      setDone({ email: values.email, name: values.name, phone: values.phone, booking: res.booking, slot, trial: values.trial })
      window.scrollTo({ top: 0, behavior: 'smooth' })
    } catch (e) {
      if (e.code === 'slot_unavailable') {
        // Alguien lo tomó primero: se recargan los horarios
        setSlot(null)
        load()
      }
      throw e
    }
  }

  if (failed || (service === null && days)) {
    return (
      <section className="block sky bk">
        <p className="bk-error" role="alert">{t(failed ? 'booking.errors.generic' : 'booking.errors.service_not_found')}</p>
        <p className="center"><Link to={`/${lang}/reserver`}>{t('booking.all')}</Link></p>
      </section>
    )
  }

  return (
    <section className="block sky bk">
      <Helmet><title>{`${title} | ${t('booking.title')} | Le Papillon Danse 66`}</title></Helmet>
      <p className="bk-back"><Link to={`/${lang}/reserver`}>{lang === 'ar' ? '→' : '←'} {t('booking.all')}</Link></p>
      <h1 className="block__title">{title}</h1>
      {meta && <div className="bk-meta"><ServiceMeta service={meta} /></div>}
      {meta?.sessions > 1 && !done && (
        <p className="info bk-text">{t('booking.packageNote', { count: meta.sessions })}</p>
      )}
      {text && !done && <p className="info bk-text">{text}</p>}

      <div className="bk-card">
        {done ? (
          <BookingSuccess email={done.email} booking={done.booking} slot={done.slot}
            name={done.name} phone={done.phone} what={done.trial ? `${title} (${t('booking.wa.trial')})` : title}
            trial={meta?.freeTrial && meta.price > 0 && Number(done.booking?.price) === 0} />
        ) : service?.tbd_days?.length ? (
          <TbdBooking serviceKey={key} title={title} weekdays={service.tbd_days} />
        ) : trialChosen && service?.trial_days?.length ? (
          <TbdBooking key="trial" serviceKey={key} title={title} weekdays={service.trial_days} trial
            onBack={() => setTrialChosen(false)} />
        ) : withPlans && !trialChosen ? (
          <DanceOptions serviceKey={key} classTitle={title} modes={modes} days={days}
            trialPrice={hasTrial ? meta.trialPrice : null} onTrial={() => setTrialChosen(true)} />
        ) : !days ? (
          <p className="bk-loading">{t('booking.loading')}</p>
        ) : days.size === 0 ? (
          <p className="bk-empty">{t('booking.noSlots')}</p>
        ) : slot ? (
          <>
            <div className="bk-chosen">
              <span>
                {showLocal ? (
                  <>
                    {/* Primero su hora; debajo, la de Francia como referencia */}
                    <strong>{formatDay(slot, lang, tz)} · {formatTime(slot, lang, tz)}</strong>
                    <small> ({tzName(tz)})</small>
                    <span className="bk-france">{formatDay(slot, lang)} · {formatTime(slot, lang)} ({t('booking.franceTime')})</span>
                  </>
                ) : (
                  <>
                    <strong>{formatDay(slot, lang)} · {formatTime(slot, lang)}</strong>
                    <small> ({t('booking.franceTime')})</small>
                  </>
                )}
              </span>
              <button type="button" className="bk-link" onClick={() => setSlot(null)}>{t('booking.change')}</button>
            </div>
            <h2 className="bk-step">{t('booking.details')}</h2>
            <BookingForm onSubmit={submit} submitLabel={t('booking.submit')}
              trial={meta?.freeTrial && meta.price > 0 && !(meta.trialPrice > 0) ? { price: price(meta.price), trialPrice: null } : null}
              trialOnly={withPlans && hasTrial ? t('booking.trialOnly', { price: price(meta.trialPrice) }) : null} />
          </>
        ) : (
          <div className="bk-pick">
            {withPlans && (
              <p className="bk-switch"><button type="button" className="bk-link" onClick={() => { setTrialChosen(false); setSlot(null) }}>
                {lang === 'ar' ? '→' : '←'} {t('packs.otherOptions')}</button></p>
            )}
            <div>
              <h2 className="bk-step">{t('booking.pickDay')}</h2>
              <Calendar days={days} today={dayKey(new Date())} selected={day} onSelect={setDay} />
            </div>
            <div className="bk-times-wrap">
              <h2 className="bk-step">{t('booking.pickTime')}</h2>
              {day && days.has(day) && (
                <>
                  <p className="bk-day">{formatDay(days.get(day)[0], lang)}</p>
                  <ul className="bk-times">
                    {days.get(day).map((iso) => (
                      <li key={iso}>
                        <button type="button" className="bk-time" onClick={() => setSlot(iso)}>
                          {/* Solo la hora de quien reserva (en Francia, la de Francia) */}
                          {localLabel(iso, lang, tz) ?? formatTime(iso, lang)}
                        </button>
                      </li>
                    ))}
                  </ul>
                </>
              )}
              {service?.category === 'dance' && closures.length > 0 && (
                <p className="bk-tz bk-closed">
                  {t('booking.closed', { dates: closures.map((z) => t('booking.closedRange', { from: shortDay(z.starts_on, lang), to: shortDay(z.ends_on, lang) })).join(' · ') })}
                </p>
              )}
              <p className="bk-tz">
                {sameOffset(new Date().toISOString(), 'Europe/Paris', tz)
                  ? t('booking.tzNote')
                  : t('booking.tzLocal', { zone: tzName(tz) })}
              </p>
            </div>
          </div>
        )}
      </div>
    </section>
  )
}
