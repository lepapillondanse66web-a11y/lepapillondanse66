// Datos fijos del sitio (no se traducen)
export const SITE = {
  name: 'Le Papillon Danse 66',
  url: 'https://www.lepapillondanse66.com',
  phone: '+33 7 59 74 15 77',
  phoneHref: 'tel:+33759741577',
  whatsapp: '33759741577',
  email: 'lepapillondanse@gmail.com',
  social: {
    facebook: 'https://www.facebook.com/share/1F7gmMpUMo/',
    instagram: 'https://www.instagram.com/lepapillondanse66',
    youtube: 'https://www.youtube.com/@LepapillonDanse',
  },
  // Sala de las clases presenciales
  studio: {
    name: 'Salle Sweet Om « Centre del Món »',
    street: '1 bis rue de la Pépinière Robin',
    city: '66000 Perpignan',
    mapEmbed: 'https://www.google.com/maps?q=Salle%20Sweet%20Om%2C%201%20bis%20rue%20de%20la%20P%C3%A9pini%C3%A8re%20Robin%2C%2066000%20Perpignan&output=embed',
    directions: 'https://www.google.com/maps/dir/?api=1&destination=1%20bis%20rue%20de%20la%20P%C3%A9pini%C3%A8re%20Robin%2C%2066000%20Perpignan',
  },
  // Ficha de inscripción: poner el PDF en public/docs/inscription.pdf
  signupPdf: '/docs/inscription.pdf',
  // Música de fondo (se baja con `npm run images`)
  music: '/audio/music.mp3',
  // Formulario: crear un form en https://formspree.io y poner el ID en .env
  formspreeId: import.meta.env.VITE_FORMSPREE_ID || '',
}

// Imágenes: se bajan del sitio original con `npm run images`
export const IMAGES = {
  logo: '/images/logo.png',
  // Etapas de la Méthode Mariposa (chenille, chrysalide, papillon)
  stages: ['/images/stages/chenille.jpg?v=2', '/images/stages/chrysalide.jpg', '/images/stages/papillon.jpg'],
  // Capas del logo para animar las alas (ver FlutterLogo)
  // ?v=N: subir el número cada vez que cambian las capas, así el navegador no usa las viejas
  logoLayers: {
    base: '/images/logo-base.png?v=5',
    wingL: '/images/logo-wing-l.png?v=5',
    wingR: '/images/logo-wing-r.png?v=5',
    // Ala derecha completa (la parte que tapa el brazo, copiada del ala izquierda en espejo): solo para el vuelo de la intro
    wingRFull: '/images/logo-wing-r-full.png?v=5',
    front: '/images/logo-front.png?v=5',
    antennae: '/images/logo-antennae.png?v=5',
  },
  // Retrato de Sully recortado del afiche (página de terapias)
  portrait: '/images/sully-portrait.jpg?v=2',
  sky: '/images/sky.jpg',
  about: '/images/about.jpg?v=2',
  philosophyBg: '/images/philosophy-bg-full.jpg',
  sully: '/images/sully.jpg',
  // ?v=2: fotos nuevas del Wix (dic 2026); subir el número si se cambian
  courses: [
    '/images/course-intuitive.jpg?v=2',
    '/images/course-orientale.jpg?v=2',
    '/images/course-prepa.jpg',
    '/images/course-ateliers.jpg?v=2',
  ],
}

// Video de presentación de Sully (vertical, habla en francés).
// Subtítulos: un archivo .vtt por idioma en public/video/subtitulos/.
// Se prende solo el del idioma de la página (en francés quedan apagados,
// pero se pueden activar desde el reproductor).
export const SULLY_VIDEO = {
  src: '/video/sully.mp4',
  poster: '/video/sully-poster.jpg',
  subtitles: {
    fr: '/video/subtitulos/sully-fr.vtt',
    es: '/video/subtitulos/sully-es.vtt',
    en: '/video/subtitulos/sully-en.vtt',
    ar: '/video/subtitulos/sully-ar.vtt',
  },
}

// Eventos: video profesional (hafla en la playa) y galería de fotos.
// Para la galería: poner las fotos en public/images/eventos/ y agregarlas a
// `gallery` ({ src, alt }). Si la lista está vacía, la galería no se muestra.
export const EVENTS = {
  video: {
    poster: '/video/hafla-poster.jpg?v=2', // cuadro del segundo 2,6 (frente al mar)
    sources: ['/video/hafla.mp4'],
  },
  // Fotos profesionales del hafla en la playa (rescatadas del Wix de Zulgey)
  gallery: [
    { src: '/images/eventos/hafla-1.jpg', alt: 'Sully danse sur la plage' },
    { src: '/images/eventos/hafla-2.jpg', alt: 'Sully avec son voile' },
    { src: '/images/eventos/hafla-3.jpg', alt: 'Danse à deux sur la plage' },
    { src: '/images/eventos/hafla-4.jpg', alt: 'Sully, danse orientale au bord de la mer' },
    { src: '/images/eventos/hafla-5.jpg', alt: 'Danse en groupe sur la plage' },
    { src: '/images/eventos/hafla-6.jpg', alt: 'Atelier sur la plage' },
    { src: '/images/eventos/hafla-7.jpg', alt: 'Sully danse (noir et blanc)' },
    { src: '/images/eventos/hafla-8.jpg', alt: 'Pique-nique dansé sur la plage' },
  ],
}
