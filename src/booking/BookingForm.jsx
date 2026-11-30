import { SITE } from '../config/site'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import OrnateButton from '../components/OrnateButton'
import { usePrice } from '../components/ServiceCard'
import { formatDay, formatTime, localLabel, tzName, visitorTz } from './api'

// Formulario de datos de la clienta (reservas y eventos).
// onSubmit(values) devuelve una promesa; si falla con { code } se muestra
// el mensaje traducido.
// trial: { price } en las clases con prueba gratis → se elige prueba o normal
export function BookingForm({ onSubmit, submitLabel, trial = null, trialOnly = null, choices = null }) {
  const { t } = useTranslation()
  const [sending, setSending] = useState(false)
  const [error, setError] = useState(null)

  async function handle(e) {
    e.preventDefault()
    const values = Object.fromEntries(new FormData(e.currentTarget))
    if (trial) values.trial = values.kind === 'trial'
    if (trialOnly) values.trial = true
    delete values.kind
    setSending(true)
    setError(null)
    try {
      await onSubmit(values)
    } catch (err) {
      setError(err.code || 'generic')
      setSending(false)
    }
  }

  const msg = error && (t(`booking.errors.${error}`, { defaultValue: '' }) || t('booking.errors.generic'))

  return (
    <form className="bk-form" onSubmit={handle}>
      <label className="bk-field">
        <span>{t('booking.name')}</span>
        <input name="name" required maxLength={120} autoComplete="name" />
      </label>
      <label className="bk-field">
        <span>{t('booking.email')}</span>
        <input name="email" type="email" required maxLength={200} autoComplete="email" dir="ltr" />
      </label>
      <label className="bk-field">
        <span>{t('booking.phone')}</span>
        <input name="phone" type="tel" maxLength={40} autoComplete="tel" dir="ltr" />
      </label>
      {choices && (
        <label className="bk-field">
          <span>{choices.label}</span>
          <select name="choice" required defaultValue="">
            <option value="" disabled>—</option>
            {choices.options.map((o) => <option key={o}>{o}</option>)}
          </select>
        </label>
      )}
      {trialOnly && <p className="bk-trial-only">{trialOnly}</p>}
      {trial && (
        <fieldset className="bk-field bk-mode">
          <legend>{t('booking.kind.question')}</legend>
          <label><input type="radio" name="kind" value="trial" required /> {trial.trialPrice ? t('booking.kind.trialPaid', { price: trial.trialPrice }) : t('booking.kind.trial')}</label>
          <label><input type="radio" name="kind" value="normal" /> {t('booking.kind.normal', { price: trial.price })}</label>
        </fieldset>
      )}
      <label className="bk-field">
        <span>{t('booking.notes')}</span>
        <textarea name="notes" rows={3} maxLength={2000} />
      </label>
      {/* Trampa para robots: las personas no ven este campo */}
      <label className="bk-hp" aria-hidden="true">
        Website <input name="website" tabIndex={-1} autoComplete="off" />
      </label>

      {msg && <p className="bk-error" role="alert">{msg}</p>}

      <p className="bk-privacy">{t('booking.policy')}</p>
      <p className="bk-privacy">{t('booking.privacy')}</p>
      <OrnateButton type="submit" className="ornate--book" disabled={sending}>
        {sending ? t('booking.sending') : submitLabel}
      </OrnateButton>
    </form>
  )
}

// Pantalla final: reservado + botón de PayPal si hay que pagar
// Mensaje de WhatsApp para Zulgey con todos los datos, para que le pase la cuenta
function waPayLink(t, lang, { what, slot, amount, name, email, phone }) {
  const when = slot ? `${formatDay(slot, lang)} · ${formatTime(slot, lang)} (${t('booking.franceTime')})` : ''
  const lines = [
    t('booking.wa.hello'),
    '',
    `• ${t('booking.wa.what')}: ${what}`,
    when ? `• ${t('booking.wa.when')}: ${when}` : null,
    `• ${t('booking.wa.amount')}: ${amount}`,
    `• ${t('booking.wa.name')}: ${name}`,
    `• Email: ${email}`,
    phone ? `• ${t('booking.wa.phone')}: ${phone}` : null,
    '',
    t('booking.wa.ask'),
  ].filter((l) => l !== null)
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(lines.join('\n'))}`
}

export function BookingSuccess({ title, email, booking, slot, trial = false, what = '', name = '', phone = '' }) {
  const { t, i18n } = useTranslation()
  const price = usePrice()
  const amount = price(booking?.price)
  return (
    <div className="bk-success" role="status">
      <h2 className="bk-success__title">{title || t('booking.successTitle')}</h2>
      {slot && (
        <p className="bk-success__when">
          {localLabel(slot, i18n.language) ? (
            <>
              <strong>{formatDay(slot, i18n.language, visitorTz())} · {formatTime(slot, i18n.language, visitorTz())}</strong> ({tzName()})
              <br />
              <small>{formatDay(slot, i18n.language)} · {formatTime(slot, i18n.language)} ({t('booking.franceTime')})</small>
            </>
          ) : (
            <><strong>{formatDay(slot, i18n.language)} · {formatTime(slot, i18n.language)}</strong> ({t('booking.franceTime')})</>
          )}
        </p>
      )}
      {trial && <p className="bk-success__trial">{t('booking.trialFree')}</p>}
      <p>{t('booking.successEmail', { email })}</p>
      {booking?.paypalUrl && (
        <>
          <p>{t('booking.successPay', { amount })}</p>
          <p className="center bk-success__pay">
            <OrnateButton as="a" className="ornate--book" href={booking.paypalUrl} target="_blank" rel="noopener">
              {t('booking.payNow', { amount })}
            </OrnateButton>
          </p>
          <p className="center bk-success__or">{t('booking.wa.or')}</p>
          <p className="center bk-success__pay">
            <a className="bk-wa" target="_blank" rel="noopener"
              href={waPayLink(t, i18n.language, { what: what || title || '', slot, amount, name, email, phone })}>
              <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2a8.2 8.2 0 0 1-4.2-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 0 0-.7.3 3 3 0 0 0-.9 2.2 5.2 5.2 0 0 0 1.1 2.7 11.8 11.8 0 0 0 4.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.4-.3Z"/></svg>
              {t('booking.wa.button')}
            </a>
          </p>
          <p className="center bk-success__wanote">{t('booking.wa.note')}</p>
        </>
      )}
      <p className="bk-success__home">
        <Link to={`/${i18n.language}`}>{t('booking.backHome')}</Link>
      </p>
    </div>
  )
}
