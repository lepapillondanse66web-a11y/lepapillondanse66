import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import CourseList from '../components/CourseList'
import OrnateButton from '../components/OrnateButton'
import InPerson from '../components/InPerson'
import BookLink from '../components/BookLink'
import ModeDoors from '../components/ModeDoors'

export default function Courses() {
  const { t, i18n } = useTranslation()
  return (
    <section className="block sky">
      <h1 className="block__title">{t('courses.title')}</h1>
      <p className="info">{t('courses.intro')}</p>
      <ModeDoors />

      {/* 1. Presencial */}
      <InPerson />

      {/* 2. Online, separado y con su propio título */}
      <div className="mode-section" id="online">
        <h2 className="mode-section__title">
          <span className="mode-badge mode-badge--online">{t('modes.badgeOnline')}</span>
          {t('modes.onlineTitle')}
        </h2>
        <p className="mode-section__text">{t('modes.onlineIntro')}</p>
        <p className="mode-section__when" dir="auto">{t('modes.onlineWhen')}</p>
      </div>
      <CourseList only={['online', 'both']} />

      {/* 3. Talleres (su tarjeta ya lleva la etiqueta "Taller") */}
      <CourseList only={['workshop']} />
      <p className="center">
        <BookLink>{t('closingCta.book')}</BookLink>
      </p>
      <p className="center">
        <OrnateButton as={Link} size="sm" to={`/${i18n.language}/soins`}>{t('services.discover')}</OrnateButton>
      </p>
    </section>
  )
}
