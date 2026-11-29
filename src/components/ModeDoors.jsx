import { useTranslation } from 'react-i18next'

// Las dos "puertas" de la página de Cursos: presencial y online, bien
// separadas para que nadie reserve una creyendo que es la otra.
export default function ModeDoors() {
  const { t } = useTranslation()
  const schedule = t('inPerson.schedule', { returnObjects: true })
  return (
    <nav className="doors" aria-label={t('modes.choose')}>
      <p className="doors__ask">{t('modes.choose')}</p>
      <div className="doors__grid">
        <a className="door door--inperson" href="#presentiel">
          <span className="mode-badge mode-badge--inperson">{t('modes.badgeInPerson')}</span>
          <span className="door__title">{t('modes.inPersonTitle')}</span>
          <span className="door__text">{t('modes.inPersonText')}</span>
          <span className="door__when">
            {schedule.map((s) => <span key={s} dir="auto">{s}</span>)}
          </span>
          <span className="door__go">{t('modes.see')} ↓</span>
        </a>
        <a className="door door--online" href="#online">
          <span className="mode-badge mode-badge--online">{t('modes.badgeOnline')}</span>
          <span className="door__title">{t('modes.onlineTitle')}</span>
          <span className="door__text">{t('modes.onlineText')}</span>
          <span className="door__when" dir="auto">{t('modes.onlineWhen')}</span>
          <span className="door__go">{t('modes.see')} ↓</span>
        </a>
      </div>
    </nav>
  )
}
