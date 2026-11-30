import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import OrnateButton from '../components/OrnateButton'
import { usePrice } from '../components/ServiceCard'
import { BookingForm, BookingSuccess } from './BookingForm'
import { book, fetchPackages, visitorTz } from './api'

// Paquetes mensuales (sala y online). Se compran sin elegir fecha:
// Zulgey los activa cuando recibe el pago.
export default function Packages() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const price = usePrice()
  const [packs, setPacks] = useState(null)
  const [open, setOpen] = useState(null)
  const [done, setDone] = useState({})

  useEffect(() => {
    fetchPackages().then(setPacks).catch(() => setPacks([]))
  }, [])

  if (!packs?.length) return null

  const title = (p) => {
    const months = p.months === 1 ? t('packs.month1') : t('packs.months', { n: p.months })
    const base = t('packs.title', { mode: t(`packs.${p.mode}`), months })
    return p.per_week > 1 ? `${base} · ${t('packs.perWeek', { n: p.per_week })}` : base
  }

  async function buy(p, values) {
    const res = await book({ ...values, lang, tz: visitorTz(), packageKey: p.key })
    setDone((d) => ({ ...d, [p.key]: { email: values.email, name: values.name, phone: values.phone, booking: res.booking } }))
  }

  return (
    <div className="packs" id="forfaits">
      <h2 className="events__subtitle">{t('packs.heading')}</h2>
      <p className="info">{t('packs.intro')}</p>
      {['presencial', 'online'].map((mode) => {
        const list = packs.filter((p) => p.mode === mode)
        if (!list.length) return null
        return (
          <div key={mode} className="packs__group">
            <h3 className="packs__mode">{t(`packs.${mode}Title`)}</h3>
            <p className="packs__text">{t(`packs.${mode}Text`)}</p>
            <ul className="packs__list">
              {list.map((p) => {
                const result = done[p.key]
                return (
                  <li key={p.key} className={`pack ${open === p.key || result ? 'pack--open' : ''}`}>
                    <h4 className="pack__title">
                      {p.months === 1 ? t('packs.month1') : t('packs.months', { n: p.months })}
                    </h4>
                    <p className="pack__price">{price(Number(p.price))}</p>
                    <p className="pack__rhythm">
                      {p.per_week === 1 ? t('packs.perWeek1') : t('packs.perWeek', { n: p.per_week })}
                    </p>
                    <p className={`pack__extra ${p.months >= 3 ? 'pack__extra--gem' : ''}`}>
                      {p.months >= 3 ? `✦ ${t('packs.theory')}` : t('packs.danceOnly')}
                    </p>
                    {result ? (
                      <BookingSuccess title={t('packs.successTitle')} email={result.email} booking={result.booking}
                        what={title(p)} name={result.name} phone={result.phone} />
                    ) : open === p.key ? (
                      <BookingForm onSubmit={(v) => buy(p, v)} submitLabel={t('packs.submit', { amount: price(Number(p.price)) })} />
                    ) : (
                      <OrnateButton size="sm" className="ornate--book" onClick={() => setOpen(p.key)}>
                        {t('packs.choose')}
                      </OrnateButton>
                    )}
                  </li>
                )
              })}
            </ul>
          </div>
        )
      })}
      <p className="info info--small">{t('packs.note')}</p>
    </div>
  )
}
