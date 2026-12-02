import { useId } from 'react'
import { Curl, Gem } from './OrnateButton'

// Marco con el mismo estilo que los botones grandes (OrnateButton size="lg"):
// borde dorado doble con fondo crema, gema verde arriba y volutas a los costados.
export default function OrnateFrame({ className = '', children }) {
  const id = `goldf${useId().replace(/[^a-zA-Z0-9]/g, '')}`
  return (
    <div className={`ornate-frame ${className}`}>
      <svg width="0" height="0" className="ornate__defs" aria-hidden="true">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#f5e3b3" />
            <stop offset=".4" stopColor="#d6a84f" />
            <stop offset=".65" stopColor="#f2d896" />
            <stop offset="1" stopColor="#b08533" />
          </linearGradient>
        </defs>
      </svg>
      <Curl id={id} side="start" />
      <Gem id={id} />
      <div className="ornate-frame__inner">{children}</div>
      <Curl id={id} side="end" />
    </div>
  )
}
