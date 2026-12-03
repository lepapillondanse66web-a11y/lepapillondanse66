import { NOINDEX, pageTitle } from '../config/seo'
import { useEffect, useLayoutEffect } from 'react'
import { Navigate, Outlet, useLocation, useParams } from 'react-router-dom'
import { useTranslation } from 'react-i18next'
import { Helmet } from 'react-helmet-async'
import { LANGUAGES, DEFAULT_LANG, getDir, isSupported } from '../i18n'
import { SITE } from '../config/site'
import Header from './Header'
import Footer from './Footer'
import Welcome, { skipWelcome } from './Welcome'
import useReveal from '../hooks/useReveal'

export default function LangLayout() {
  const { lang } = useParams()
  const { t, i18n } = useTranslation()
  const { pathname, hash } = useLocation()

  const valid = isSupported(lang)

  // Antes de pintar (useLayoutEffect): cambia el idioma sin parpadeo y sin
  // actualizar otros componentes mientras este se está dibujando
  useLayoutEffect(() => {
    if (!valid) return
    if (i18n.language !== lang) i18n.changeLanguage(lang)
    document.documentElement.lang = lang
    document.documentElement.dir = getDir(lang)
  }, [lang, valid, i18n])

  // Al cambiar de página vuelve arriba; si el link trae #ancla, baja a esa sección
  useEffect(() => {
    if (hash) {
      const el = document.getElementById(hash.slice(1))
      if (el) {
        el.scrollIntoView()
        return
      }
    }
    window.scrollTo(0, 0)
  }, [pathname, hash])

  useReveal(pathname)

  if (!valid) return <Navigate to={`/${DEFAULT_LANG}`} replace />

  const rest = pathname.split('/').slice(2).join('/')
  const urlFor = (code) => `${SITE.url}/${code}${rest ? `/${rest}` : ''}`

  return (
    <>
      <Helmet>
        <html lang={lang} dir={getDir(lang)} />
        <title>{pageTitle(rest, t)}</title>
        <meta name="description" content={t('meta.description')} />
        <meta property="og:title" content={pageTitle(rest, t)} />
        {NOINDEX.includes(rest) && <meta name="robots" content="noindex" />}
        <meta property="og:description" content={t('meta.description')} />
        <meta property="og:locale" content={lang} />
        <link rel="canonical" href={urlFor(lang)} />
        {LANGUAGES.map((l) => (
          <link key={l.code} rel="alternate" hrefLang={l.code} href={urlFor(l.code)} />
        ))}
        <link rel="alternate" hrefLang="x-default" href={urlFor(DEFAULT_LANG)} />
      </Helmet>
      {/* Las páginas de reserva (y el link de cancelar del email) abren directo,
          y desde ahí ya no se muestra la bienvenida al pasar a otra página */}
      {rest.startsWith('reserver') ? skipWelcome() : <Welcome />}
      <Header full={!rest} />
      <main id="main">
        {/* key = página sin el idioma: al cambiar de página hay fundido,
            al cambiar de idioma no */}
        <div key={rest} className="page-fade">
          <Outlet />
        </div>
      </main>
      <Footer />
    </>
  )
}
