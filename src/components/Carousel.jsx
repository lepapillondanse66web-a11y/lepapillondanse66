import { useCallback, useEffect, useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import SafeImg from './SafeImg'

// Carrusel de fotos: la del centro se ve grande y las de los costados más chicas.
// Pasa solo cada pocos segundos (salvo que la persona prefiera menos movimiento),
// se pausa al pasar el mouse o tocarlo, y en el celular se desliza con el dedo.
const INTERVAL = 4500

export default function Carousel({ images, label }) {
  const { t } = useTranslation()
  const track = useRef(null)
  const [active, setActive] = useState(0)
  const [paused, setPaused] = useState(false)
  const resume = useRef(0)
  const reduced = typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

  const goTo = useCallback((i, smooth = true) => {
    const el = track.current
    if (!el) return
    const n = images.length
    const slide = el.children[((i % n) + n) % n]
    if (!slide) return
    // Centrar la foto dentro del carrusel sin mover el resto de la página
    const left = slide.offsetLeft - (el.clientWidth - slide.clientWidth) / 2
    el.scrollTo({ left, behavior: smooth && !reduced ? 'smooth' : 'auto' })
  }, [images.length, reduced])

  // Cuál foto está en el centro (sirve para el tamaño, los puntitos y el pase automático)
  useEffect(() => {
    const el = track.current
    if (!el) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const mid = el.scrollLeft + el.clientWidth / 2
        let best = 0
        let dist = Infinity
        ;[...el.children].forEach((c, i) => {
          const d = Math.abs(c.offsetLeft + c.clientWidth / 2 - mid)
          if (d < dist) { dist = d; best = i }
        })
        setActive(best)
      })
    }
    onScroll()
    el.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      cancelAnimationFrame(raf)
      el.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
    }
  }, [])

  // Arranca en la segunda foto, así se ven fotos a los dos lados desde el principio
  useEffect(() => {
    if (images.length > 2) goTo(1, false)
  }, [goTo, images.length])

  // Pase automático (se detiene si la pestaña no está visible)
  useEffect(() => {
    if (reduced || paused || images.length < 2) return
    const id = setInterval(() => {
      if (document.visibilityState === 'visible') goTo(active + 1)
    }, INTERVAL)
    return () => clearInterval(id)
  }, [active, paused, reduced, goTo, images.length])

  const onKey = (e) => {
    const rtl = getComputedStyle(e.currentTarget).direction === 'rtl'
    // Con teclado el cambio es inmediato (sin animación)
    if (e.key === 'ArrowRight') { e.preventDefault(); goTo(active + (rtl ? -1 : 1), false) }
    if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(active + (rtl ? 1 : -1), false) }
  }

  useEffect(() => () => clearTimeout(resume.current), [])

  return (
    <div
      className="carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label={label}
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onFocus={() => setPaused(true)}
      onBlur={() => setPaused(false)}
      onTouchStart={() => { clearTimeout(resume.current); setPaused(true) }}
      onTouchEnd={() => { clearTimeout(resume.current); resume.current = setTimeout(() => setPaused(false), 6000) }}
      onKeyDown={onKey}
    >
      <ul className="carousel__track" ref={track} tabIndex={0}>
        {images.map((img, i) => (
          <li
            key={img.src}
            className={`carousel__slide ${i === active ? 'is-active' : ''}`}
            aria-roledescription="slide"
            aria-label={`${i + 1} / ${images.length}`}
            onClick={() => i !== active && goTo(i)}
          >
            <SafeImg src={img.src} alt={img.alt || ''} loading={i < 3 ? 'eager' : 'lazy'} draggable="false" />
          </li>
        ))}
      </ul>

      <button type="button" className="carousel__nav carousel__nav--prev" onClick={() => goTo(active - 1)} aria-label={t('carousel.prev')}>
        <span aria-hidden="true">‹</span>
      </button>
      <button type="button" className="carousel__nav carousel__nav--next" onClick={() => goTo(active + 1)} aria-label={t('carousel.next')}>
        <span aria-hidden="true">›</span>
      </button>

      <div className="carousel__dots">
        {images.map((img, i) => (
          <button key={img.src} type="button" className={`carousel__dot ${i === active ? 'is-on' : ''}`}
            aria-label={t('carousel.goTo', { n: i + 1 })} aria-current={i === active} onClick={() => goTo(i)} />
        ))}
      </div>
    </div>
  )
}
