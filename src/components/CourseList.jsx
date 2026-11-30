import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IMAGES } from '../config/site'
import { COURSE_SERVICES, findService } from '../config/booking'
import SafeImg from './SafeImg'
import OrnateButton from './OrnateButton'
import { ServiceActions, ServiceMeta } from './ServiceCard'

// Modalidad de cada curso (mismo orden que courses.items): se muestra con una
// etiqueta grande para que se distinga online de presencial a simple vista.
// both = se puede tomar en la sala de Perpignan o online (según David, 30/11)
export const COURSE_MODES = ['both', 'both', 'both', 'workshop']

export default function CourseList({ only } = {}) {
  const { t, i18n } = useTranslation()
  const all = t('courses.items', { returnObjects: true })
  const items = all
    .map((c, i) => ({ ...c, i }))
    .filter((c) => !only || only.includes(COURSE_MODES[c.i]))

  return (
    <ul className="courses">
      {items.map(({ i, ...c }) => {
        const service = findService(COURSE_SERVICES[i])
        const mode = COURSE_MODES[i]
        return (
          <li key={c.title} className="course">
            <h3 className="course__title">
              <span className="mode-badges">
                {(mode === 'both' ? ['inperson', 'online'] : [mode]).map((m) => (
                  <span key={m} className={`mode-badge mode-badge--${m}`}>{t(`modes.badge.${m}`)}</span>
                ))}
              </span>
              {c.title}
            </h3>
            <div className="course__body">
              <p className="course__text">{c.text}</p>
              {service ? (
                <>
                  <ServiceMeta service={service} />
                  <ServiceActions service={service} />
                </>
              ) : (
                <div className="service-actions">
                  <OrnateButton as={Link} size="sm" to={`/${i18n.language}/contact`}>
                    {t('atelierCta')}
                  </OrnateButton>
                </div>
              )}
            </div>
            {/* Foto redonda con borde dorado, como en el sitio original */}
            <div className="round">
              <SafeImg src={IMAGES.courses[i]} alt={c.title} />
            </div>
          </li>
        )
      })}
    </ul>
  )
}
