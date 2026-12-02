import SafeImg from './SafeImg'

// Cinta de fotos continua: pasa sola, en bucle y sin huecos (la lista va
// dos veces seguidas y la animación mueve exactamente la mitad).
// Se pausa con el mouse encima o manteniendo el dedo apretado.
// Con "reducir movimiento" no se mueve: queda una fila que se desliza a mano.
const SECONDS_PER_PHOTO = 6

export default function Carousel({ images, label }) {
  if (!images?.length) return null
  const loop = [...images, ...images]
  return (
    <div className="marquee" role="region" aria-label={label}>
      <ul className="marquee__track" style={{ '--marquee-duration': `${images.length * SECONDS_PER_PHOTO}s` }}>
        {loop.map((img, i) => (
          // La segunda vuelta es solo visual: se oculta a los lectores de pantalla
          <li key={`${img.src}-${i}`} className="marquee__item" aria-hidden={i >= images.length || undefined}>
            <SafeImg src={img.src} alt={i < images.length ? img.alt || '' : ''} loading={i < 4 ? 'eager' : 'lazy'} draggable="false" />
          </li>
        ))}
      </ul>
    </div>
  )
}
