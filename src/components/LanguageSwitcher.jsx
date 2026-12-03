import { useEffect, useId, useRef, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { LANGUAGES } from '../i18n'

// Selector de idioma: botón dorado y una lista propia con el estilo del sitio
// (el menú nativo del navegador se veía gris y con el azul del sistema).
// Se maneja con mouse, dedo o teclado (flechas, Enter, Escape).
export default function LanguageSwitcher() {
  const { t, i18n } = useTranslation()
  const { pathname } = useLocation()
  const navigate = useNavigate()
  const [open, setOpen] = useState(false)
  const [active, setActive] = useState(0)
  const root = useRef(null)
  const button = useRef(null)
  const items = useRef([])
  const listId = useId()

  const current = LANGUAGES.find((l) => l.code === i18n.language) ?? LANGUAGES[0]

  const choose = (code) => {
    setOpen(false)
    button.current?.focus({ focusVisible: false })
    if (code === i18n.language) return
    try {
      localStorage.setItem('lang', code)
    } catch {
      /* sin almacenamiento */
    }
    // Reemplaza el prefijo de idioma y mantiene la misma página
    const rest = pathname.split('/').slice(2).join('/')
    navigate(`/${code}${rest ? `/${rest}` : ''}`)
  }

  const openList = () => {
    setActive(Math.max(0, LANGUAGES.findIndex((l) => l.code === current.code)))
    setOpen(true)
  }

  // Al abrir, el foco va a la opción marcada
  useEffect(() => {
    if (open) items.current[active]?.focus()
  }, [open, active])

  // Se cierra al tocar afuera
  useEffect(() => {
    if (!open) return
    const onDown = (e) => { if (!root.current?.contains(e.target)) setOpen(false) }
    document.addEventListener('pointerdown', onDown)
    return () => document.removeEventListener('pointerdown', onDown)
  }, [open])

  const onListKey = (e) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => (a + 1) % LANGUAGES.length) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => (a - 1 + LANGUAGES.length) % LANGUAGES.length) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(LANGUAGES.length - 1) }
    else if (e.key === 'Escape') { e.preventDefault(); setOpen(false); button.current?.focus() }
    else if (e.key === 'Tab') setOpen(false)
  }

  return (
    <div className="lang-pick" ref={root} data-open={open}>
      <button
        ref={button}
        type="button"
        className="lang ornate ornate--sm"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('nav.language')}: ${current.label}`}
        onClick={() => (open ? setOpen(false) : openList())}
        onKeyDown={(e) => { if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); openList() } }}
      >
        <svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16">
          <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <path d="M3 12h18M12 3c3 3.2 3 14.8 0 18M12 3c-3 3.2-3 14.8 0 18" fill="none" stroke="currentColor" strokeWidth="1.6" />
        </svg>
        <span lang={current.code}>{current.label}</span>
        <svg className="lang-pick__chevron" aria-hidden="true" viewBox="0 0 12 12" width="11" height="11">
          <path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </button>
      {open && (
        <ul className="lang-pick__list" id={listId} role="listbox" aria-label={t('nav.language')} onKeyDown={onListKey}>
          {LANGUAGES.map((l, i) => {
            const selected = l.code === current.code
            return (
              <li
                key={l.code}
                ref={(el) => { items.current[i] = el }}
                role="option"
                aria-selected={selected}
                tabIndex={i === active ? 0 : -1}
                lang={l.code}
                className={`lang-pick__item ${selected ? 'is-on' : ''}`}
                onClick={() => choose(l.code)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(l.code) } }}
                onPointerEnter={() => setActive(i)}
              >
                <span className="lang-pick__gem" aria-hidden="true" />
                {l.label}
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
