import { lazy } from 'react'

// Partes del sitio que se cargan cuando se visitan (reservas, eventos…).
// Si mientras la persona tenía la página abierta se publicó una versión nueva,
// los archivos viejos ya no existen y la carga falla: en ese caso se recarga
// la página una vez, así toma la versión nueva (en vez de quedar en blanco).
const KEY = 'papillon-recarga'

export function lazyPage(load) {
  return lazy(() =>
    load().catch((error) => {
      let last = 0
      try { last = Number(sessionStorage.getItem(KEY) || 0) } catch { /* sin almacenamiento */ }
      if (Date.now() - last > 15000) {
        try { sessionStorage.setItem(KEY, String(Date.now())) } catch { /* sin almacenamiento */ }
        window.location.reload()
        return new Promise(() => {}) // espera a que recargue
      }
      throw error // ya se recargó hace poco: lo muestra el aviso de error
    }),
  )
}
