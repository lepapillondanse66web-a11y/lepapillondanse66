import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { IMAGES, SULLY_VIDEO } from '../config/site'
import SafeImg from '../components/SafeImg'
import OrnateFrame from '../components/OrnateFrame'
import OrnateButton from '../components/OrnateButton'
import { musicPlaying, pauseMusic, playMusic } from '../lib/music'

const SUB_LABELS = { fr: 'Français', es: 'Español', en: 'English', ar: 'العربية' }

// Video de presentación: no arranca solo (es Sully hablando). Al darle play se
// pausa la música de fondo y vuelve cuando termina o al salir de la página.
function SullyVideo() {
  const { t, i18n } = useTranslation()
  const lang = i18n.language
  const ref = useRef(null)
  const musicWasOn = useRef(false)
  const [failed, setFailed] = useState(false)

  useEffect(() => () => { if (musicWasOn.current) playMusic() }, [])

  const onPlay = () => {
    if (musicPlaying()) musicWasOn.current = true
    pauseMusic()
  }
  const onEnded = () => {
    if (musicWasOn.current) {
      musicWasOn.current = false
      playMusic()
    }
  }

  if (failed) return null
  return (
    <div className="sully-video">
      <OrnateFrame className="sully-video__frame">
        <video key={lang} ref={ref} controls playsInline preload="metadata" poster={SULLY_VIDEO.poster}
          title={t('sully.videoTitle')} lang="fr" onPlay={onPlay} onEnded={onEnded} onError={() => setFailed(true)}
          src={SULLY_VIDEO.src}>
          {Object.entries(SULLY_VIDEO.subtitles).map(([code, src]) => (
            <track key={code} kind="subtitles" src={src} srcLang={code} label={SUB_LABELS[code]}
              default={code === lang && lang !== 'fr'} />
          ))}
        </video>
      </OrnateFrame>
      <div className="sully-video__text">
        <h2 className="block__title">{t('sully.videoTitle')}</h2>
        <blockquote className="sully-video__quote">{t('sully.videoQuote')}</blockquote>
        <p className="info">
          {t('sully.videoText')}
          {t('sully.videoLang') && <><br /><small>{t('sully.videoLang')}</small></>}
        </p>
        <p>
          <OrnateButton as={Link} size="sm" to={`/${lang}/reserver/intuitiveDance`}>{t('sully.videoCta')}</OrnateButton>
        </p>
      </div>
    </div>
  )
}

export default function Sully() {
  const { t } = useTranslation()
  const paragraphs = t('sully.paragraphs', { returnObjects: true })
  return (
    <section className="block sky">
      <h1 className="block__title">{t('sully.title')}</h1>
      <div className="about">
        <div className="about__text">
          <p className="strong">{t('sully.lead')}</p>
          {paragraphs.map((p) => <p key={p}>{p}</p>)}
        </div>
        <SafeImg src={IMAGES.sully} alt={t('sully.title')} className="about__img img-blend fade-edges" loading="eager" />
      </div>
      <SullyVideo />
    </section>
  )
}
