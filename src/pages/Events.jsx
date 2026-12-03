import { Suspense, useEffect, useRef, useState } from 'react'
import { lazyPage } from '../lib/lazyPage'
import ErrorBoundary from '../components/ErrorBoundary'
import { useTranslation } from 'react-i18next'
import { Helmet } from 'react-helmet-async'
import { EVENTS, SITE } from '../config/site'
import OrnateButton from '../components/OrnateButton'
import OrnateFrame from '../components/OrnateFrame'
import Carousel from '../components/Carousel'
import { musicPlaying, pauseMusic, playMusic } from '../lib/music'
import { whenEntered } from '../components/Welcome'
import { BOOKING_ENABLED } from '../config/booking'

// Eventos con cupo e inscripción (solo con el sistema de reservas propio)
const UpcomingEvents = BOOKING_ENABLED ? lazyPage(() => import('../booking/UpcomingEvents')) : () => null

// Volumen del video de eventos (0 a 1)
const VIDEO_VOLUME = 0.35

// Video: si ninguna fuente carga, se oculta en vez de mostrar un reproductor roto
function EventVideo({ title }) {
  const ref = useRef(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    const last = ref.current?.querySelector('source:last-of-type')
    if (!last) return
    const onError = () => setFailed(true)
    last.addEventListener('error', onError)
    return () => last.removeEventListener('error', onError)
  }, [])

  // Arranca solo al entrar a la página, con el volumen bajo (como fondo).
  // Si sonaba la música, se pausa y vuelve cuando termina el video o al salir.
  // Si el navegador no deja reproducir con sonido, arranca sin sonido.
  // Con "reducir movimiento" activado no arranca solo.
  const musicWasOn = useRef(false)
  useEffect(() => {
    const v = ref.current
    if (!v || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return
    const cancel = whenEntered(() => {
      musicWasOn.current = musicPlaying()
      v.volume = VIDEO_VOLUME
      v.play().catch(() => {
        v.muted = true
        v.play().catch(() => {})
      })
    })
    return () => {
      cancel()
      if (musicWasOn.current) playMusic()
    }
  }, [])

  const onEnded = () => {
    if (musicWasOn.current) {
      musicWasOn.current = false
      playMusic()
    }
  }

  if (failed) return null
  return (
    <OrnateFrame className="events__video">
      {/* Al darle play al video se pausa la música de fondo */}
      <video ref={ref} onPlay={pauseMusic} onEnded={onEnded} controls playsInline preload="auto"
        poster={EVENTS.video.poster} title={title}>
        {EVENTS.video.sources.map((src) => <source key={src} src={src} type="video/mp4" />)}
      </video>
    </OrnateFrame>
  )
}

export default function Events() {
  const { t } = useTranslation()
  const { gallery } = EVENTS

  return (
    <section className="block sky">
      <Helmet><title>{t('events.metaTitle')}</title></Helmet>
      <h1 className="block__title">{t('events.title')}</h1>
      <p className="info">{t('events.intro')}</p>

      <EventVideo title={t('events.videoTitle')} />

      <ErrorBoundary silent>
        <Suspense fallback={null}>
          <UpcomingEvents />
        </Suspense>
      </ErrorBoundary>

      {gallery.length > 0 && (
        <>
          <h2 className="events__subtitle">{t('events.galleryTitle')}</h2>
          <Carousel images={gallery} label={t('events.galleryTitle')} />
        </>
      )}

      <div className="events__next">
        <h2 className="events__subtitle">{t('events.nextTitle')}</h2>
        <p>{t('events.nextText')}</p>
        <p className="center">
          <OrnateButton as="a" size="sm" href={SITE.social.instagram} target="_blank" rel="noopener">{t('insta.cta')}</OrnateButton>
        </p>
      </div>
    </section>
  )
}
