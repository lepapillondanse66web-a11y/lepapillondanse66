import { useTranslation } from 'react-i18next'
import { REVIEWS, REVIEW_LINK } from '../config/reviews'
import OrnateButton from './OrnateButton'

// Opiniones de alumnas (src/config/reviews.js). Mientras no haya ninguna
// cargada, se muestra solo la invitación a dejar la primera en Google.
export default function Reviews() {
  const { t } = useTranslation()
  if (!REVIEWS.length) {
    return (
      <section className="block lilac reviews reviews--empty">
        <h2 className="block__title">{t('reviews.emptyTitle')}</h2>
        <p className="info reviews__invite">{t('reviews.emptyText')}</p>
        <p className="review__stars reviews__deco" aria-hidden="true">★★★★★</p>
        <p className="center">
          <OrnateButton as="a" size="sm" href={REVIEW_LINK} target="_blank" rel="noopener">
            {t('reviews.leave')}
          </OrnateButton>
        </p>
      </section>
    )
  }
  return (
    <section className="block lilac reviews">
      <h2 className="block__title">{t('reviews.title')}</h2>
      <ul className="reviews__list">
        {REVIEWS.map((r) => (
          <li key={r.name + r.text.slice(0, 20)} className="review">
            <p className="review__stars" aria-label={t('reviews.stars', { n: r.stars ?? 5 })}>
              {'★'.repeat(r.stars ?? 5)}
            </p>
            <blockquote className="review__text" lang="fr" dir="auto">{r.text}</blockquote>
            <p className="review__name">{r.name}</p>
          </li>
        ))}
      </ul>
      <p className="center">
        <OrnateButton as="a" size="sm" href={REVIEW_LINK} target="_blank" rel="noopener">
          {t('reviews.leave')}
        </OrnateButton>
      </p>
    </section>
  )
}
