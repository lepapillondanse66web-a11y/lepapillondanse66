// Emails en los 4 idiomas del sitio (a la clienta) y en español (a Zulgey)
import { amountText, cancelLink, type Full, type Lang, type PackFull } from './common.ts'
import type { Mail } from './email.ts'

const PHONE = '+33 7 59 74 15 77'
const WHATSAPP = '33759741577'

const T = {
  fr: {
    hello: 'Bonjour {name},',
    confirmSubject: 'Votre réservation : {title}',
    introPending: 'Merci pour votre réservation ! Votre place est retenue et en attente de paiement.',
    introConfirmed: 'Merci pour votre réservation, elle est confirmée !',
    when: 'Date', duration: 'Durée', place: 'Lieu', amount: 'Montant', free: 'Gratuit',
    tz: 'heure de France', yourTime: 'Votre heure', min: 'min',
    online: 'En ligne : vous recevrez le lien de connexion avant le rendez-vous.',
    payText: 'Pour confirmer votre réservation, merci de régler {amount} à l’avance par virement : écrivez à Zulgey sur WhatsApp avec le bouton ci-dessous, elle vous enverra les coordonnées bancaires.',
    payBtn: 'Payer {amount} avec PayPal',
    waBtn: 'Payer par virement (WhatsApp)',
    waOr: 'ou, si vous préférez le virement, écrivez à Zulgey sur WhatsApp : elle vous enverra les coordonnées bancaires.',
    waHello: 'Bonjour Zulgey ! Je viens de réserver sur le site :',
    waAsk: "Je souhaite payer par virement. Pouvez-vous m'envoyer les coordonnées bancaires ? Merci !",
    waName: 'Nom', waPhone: 'Téléphone',
    payNote: 'Sans paiement avant le cours, la réservation est annulée. Si vous avez déjà payé, ne tenez pas compte de ce message.',
    cancelText: "Un empêchement ? Vous pouvez annuler jusqu'à {h} h avant votre rendez-vous :",
    policy: 'Les paiements ne sont pas remboursés, mais vous pouvez changer la date : écrivez-nous au moins 24 à 48 h avant.',
    package: 'Forfait',
    packageNote: '{n} séances de {m} min : vous réservez ici la première, les suivantes sont fixées avec Sully.',
    cancelBtn: 'Annuler ma réservation',
    questions: `Une question ? Répondez simplement à cet e-mail ou écrivez-nous sur WhatsApp au ${PHONE}.`,
    sign: 'À très bientôt,<br>Sully — Le Papillon Danse 66',
    reminderSubject: 'Rappel : {title}, {date}',
    reminderIntro: 'Petit rappel : votre rendez-vous approche.',
    reminderPay: "Nous n'avons pas encore reçu votre paiement. Pour garder votre place, merci de régler {amount} :",
    cancelledSubject: 'Réservation annulée : {title}',
    cancelledIntro: 'Votre réservation a bien été annulée.',
    rebook: 'Vous pouvez réserver un nouveau créneau quand vous le souhaitez :',
    rebookBtn: 'Réserver',
    tbdTime: 'horaire à convenir avec Zulgey sur WhatsApp',
    pkTitle: 'Forfait {mode} · {months}',
    pkSalle: 'cours en salle', pkOnline: 'cours en ligne',
    pkMonth1: '1 mois', pkMonths: '{n} mois',
    pkWeek: 'Rythme', pkPerWeek: '{n} cours par semaine', pkPerWeek1: '1 cours par semaine',
    pkValid: 'Validité', pkFrom: 'du {from} au {to} inclus',
    pkStart: '{months} à partir de la réception du paiement',
    pkSalleNote: 'Lundi 18:00–19:15 (heure de France), Salle Sweet Om ; avec 2 cours par semaine, aussi le mercredi 11:00–12:00. Danse uniquement. Les vacances de la salle ne sont pas décomptées.',
    pkOnlineNote: 'Zulgey vous contactera pour fixer les jours et horaires (mercredi ou samedi après-midi).',
    pkIntro: 'Merci ! Votre forfait est réservé et en attente de paiement.',
    pkPayText: 'Pour activer votre forfait, merci de régler {amount} à l’avance par virement : écrivez à Zulgey sur WhatsApp, elle vous enverra les coordonnées bancaires.',
    pkPaidIntro: 'Nous avons bien reçu votre paiement de {amount}. Votre forfait est actif !',
    pkSubject: 'Votre forfait : {title}',
    pkTheory: 'Inclut du matériel théorique', pkIncl: 'Inclus',
    paidSubject: 'Paiement reçu : {title}',
    paidIntro: 'Nous avons bien reçu votre paiement de {amount}. Votre réservation est confirmée !',
  },
  es: {
    hello: 'Hola {name}:',
    confirmSubject: 'Tu reserva: {title}',
    introPending: '¡Gracias por tu reserva! Tu lugar quedó guardado y está pendiente de pago.',
    introConfirmed: '¡Gracias por tu reserva, ya está confirmada!',
    when: 'Fecha', duration: 'Duración', place: 'Lugar', amount: 'Monto', free: 'Gratis',
    tz: 'hora de Francia', yourTime: 'Tu hora', min: 'min',
    online: 'En línea: te enviaremos el link de conexión antes del encuentro.',
    payText: 'Para confirmar tu reserva, aboná {amount} por adelantado por transferencia: escribile a Zulgey por WhatsApp con el botón de abajo y ella te pasa los datos de la cuenta.',
    payBtn: 'Pagar {amount} con PayPal',
    waBtn: 'Pagar por transferencia (WhatsApp)',
    waOr: 'o, si preferís transferencia, escribile a Zulgey por WhatsApp y ella te pasa los datos de la cuenta.',
    waHello: '¡Hola Zulgey! Acabo de reservar en la página:',
    waAsk: 'Quiero pagar por transferencia. ¿Me pasás los datos de la cuenta? ¡Gracias!',
    waName: 'Nombre', waPhone: 'Teléfono',
    payNote: 'Si no se recibe el pago antes de la clase, la reserva se cancela. Si ya pagaste, ignorá este mensaje.',
    cancelText: '¿Te surgió un imprevisto? Podés cancelar hasta {h} h antes del encuentro:',
    policy: 'Los pagos no se reembolsan, pero podés cambiar la fecha: escribinos con 24 a 48 h de anticipación.',
    package: 'Paquete',
    packageNote: '{n} sesiones de {m} min: acá reservás la primera y las siguientes se acuerdan con Sully.',
    cancelBtn: 'Cancelar mi reserva',
    questions: `¿Alguna pregunta? Respondé este email o escribinos por WhatsApp al ${PHONE}.`,
    sign: '¡Hasta pronto!<br>Sully — Le Papillon Danse 66',
    reminderSubject: 'Recordatorio: {title}, {date}',
    reminderIntro: 'Un pequeño recordatorio: tu encuentro se acerca.',
    reminderPay: 'Todavía no recibimos tu pago. Para mantener tu lugar, aboná {amount}:',
    cancelledSubject: 'Reserva cancelada: {title}',
    cancelledIntro: 'Tu reserva fue cancelada.',
    rebook: 'Podés reservar un nuevo horario cuando quieras:',
    rebookBtn: 'Reservar',
    tbdTime: 'horario a convenir con Zulgey por WhatsApp',
    pkTitle: 'Plan {months} · {mode}',
    pkSalle: 'clases en la sala', pkOnline: 'clases online',
    pkMonth1: '1 mes', pkMonths: '{n} meses',
    pkWeek: 'Ritmo', pkPerWeek: '{n} clases por semana', pkPerWeek1: '1 clase por semana',
    pkValid: 'Vigencia', pkFrom: 'del {from} al {to} inclusive',
    pkStart: '{months} desde que se recibe el pago',
    pkSalleNote: 'Lunes de 18:00 a 19:15 (hora de Francia), Salle Sweet Om; con 2 clases por semana, también el miércoles de 11:00 a 12:00. Solo danza. Las vacaciones de la sala no se descuentan.',
    pkOnlineNote: 'Zulgey te va a escribir para arreglar los días y horarios (miércoles o sábado a la tarde).',
    pkIntro: '¡Gracias! Tu plan quedó reservado y está pendiente de pago.',
    pkPayText: 'Para activar tu plan, aboná {amount} por adelantado por transferencia: escribile a Zulgey por WhatsApp y ella te pasa los datos de la cuenta.',
    pkPaidIntro: 'Recibimos tu pago de {amount}. ¡Tu plan ya está activo!',
    pkSubject: 'Tu plan: {title}',
    pkTheory: 'Incluye material teórico', pkIncl: 'Incluye',
    paidSubject: 'Pago recibido: {title}',
    paidIntro: 'Recibimos tu pago de {amount}. ¡Tu reserva está confirmada!',
  },
  en: {
    hello: 'Hello {name},',
    confirmSubject: 'Your booking: {title}',
    introPending: 'Thank you for your booking! Your place is held and awaiting payment.',
    introConfirmed: 'Thank you for your booking, it is confirmed!',
    when: 'Date', duration: 'Duration', place: 'Place', amount: 'Amount', free: 'Free',
    tz: 'French time', yourTime: 'Your time', min: 'min',
    online: 'Online: you will receive the meeting link before the session.',
    payText: 'To confirm your booking, please pay {amount} in advance by bank transfer: message Zulgey on WhatsApp with the button below and she will send you the bank details.',
    payBtn: 'Pay {amount} with PayPal',
    waBtn: 'Pay by bank transfer (WhatsApp)',
    waOr: 'or, if you prefer a bank transfer, message Zulgey on WhatsApp and she will send you the bank details.',
    waHello: 'Hello Zulgey! I just booked on the website:',
    waAsk: 'I would like to pay by bank transfer. Could you send me the bank details? Thank you!',
    waName: 'Name', waPhone: 'Phone',
    payNote: 'If the payment is not received before the class, the booking is cancelled. If you have already paid, please ignore this message.',
    cancelText: 'Something came up? You can cancel up to {h} hours before your appointment:',
    policy: 'Payments are non-refundable, but you can change the date: message us at least 24 to 48 hours ahead.',
    package: 'Package',
    packageNote: '{n} sessions of {m} min: you book the first one here, the rest are arranged with Sully.',
    cancelBtn: 'Cancel my booking',
    questions: `Any questions? Just reply to this email or message us on WhatsApp at ${PHONE}.`,
    sign: 'See you soon,<br>Sully — Le Papillon Danse 66',
    reminderSubject: 'Reminder: {title}, {date}',
    reminderIntro: 'A little reminder: your appointment is coming up.',
    reminderPay: "We haven't received your payment yet. To keep your place, please pay {amount}:",
    cancelledSubject: 'Booking cancelled: {title}',
    cancelledIntro: 'Your booking has been cancelled.',
    rebook: 'You can book a new time whenever you like:',
    rebookBtn: 'Book',
    tbdTime: 'time to be arranged with Zulgey on WhatsApp',
    pkTitle: '{months} plan · {mode}',
    pkSalle: 'studio classes', pkOnline: 'online classes',
    pkMonth1: '1 month', pkMonths: '{n} months',
    pkWeek: 'Frequency', pkPerWeek: '{n} classes per week', pkPerWeek1: '1 class per week',
    pkValid: 'Valid', pkFrom: 'from {from} to {to} inclusive',
    pkStart: '{months} from when the payment is received',
    pkSalleNote: 'Monday 18:00–19:15 (France time), Salle Sweet Om; with 2 classes a week, also Wednesday 11:00–12:00. Dance only. Studio holidays are not counted.',
    pkOnlineNote: 'Zulgey will contact you to arrange days and times (Wednesday or Saturday afternoon).',
    pkIntro: 'Thank you! Your plan is reserved and awaiting payment.',
    pkPayText: 'To activate your plan, please pay {amount} in advance by bank transfer: message Zulgey on WhatsApp and she will send you the bank details.',
    pkPaidIntro: 'We have received your payment of {amount}. Your plan is active!',
    pkSubject: 'Your plan: {title}',
    pkTheory: 'Includes theory material', pkIncl: 'Includes',
    paidSubject: 'Payment received: {title}',
    paidIntro: 'We have received your payment of {amount}. Your booking is confirmed!',
  },
  ar: {
    hello: 'مرحبًا {name}،',
    confirmSubject: 'حجزك: {title}',
    introPending: 'شكرًا على حجزك! تم حجز مكانك وهو في انتظار الدفع.',
    introConfirmed: 'شكرًا على حجزك، لقد تم تأكيده!',
    when: 'الموعد', duration: 'المدة', place: 'المكان', amount: 'المبلغ', free: 'مجاني',
    tz: 'بتوقيت فرنسا', yourTime: 'توقيتك', min: 'دقيقة',
    online: 'عبر الإنترنت: ستصلك رابط الاتصال قبل الموعد.',
    payText: 'لتأكيد حجزك، يُرجى دفع {amount} مسبقًا بالتحويل البنكي: راسلي زولغي على واتساب عبر الزر أدناه وسترسل لك معلومات الحساب.',
    payBtn: 'ادفعي {amount} عبر PayPal',
    waBtn: 'الدفع بالتحويل (واتساب)',
    waOr: 'أو إذا كنت تفضلين التحويل البنكي، راسلي زولغي على واتساب وسترسل لك معلومات الحساب.',
    waHello: 'مرحبا زولغي! حجزت للتو على الموقع:',
    waAsk: 'أرغب في الدفع بالتحويل البنكي. هل يمكنك إرسال معلومات الحساب؟ شكرا!',
    waName: 'الاسم', waPhone: 'الهاتف',
    payNote: 'إذا لم يتم استلام الدفع قبل الحصة، يُلغى الحجز. إذا كنتِ قد دفعتِ بالفعل، يُرجى تجاهل هذه الرسالة.',
    cancelText: 'هل طرأ ظرف ما؟ يمكنك الإلغاء حتى {h} ساعة قبل الموعد:',
    policy: 'المبالغ المدفوعة غير قابلة للاسترداد، لكن يمكنك تغيير الموعد: راسلينا قبل 24 إلى 48 ساعة على الأقل.',
    package: 'الباقة',
    packageNote: '{n} جلسات مدة كل منها {m} دقيقة: تحجزين هنا الجلسة الأولى، ويتم تحديد الباقي مع Sully.',
    cancelBtn: 'إلغاء حجزي',
    questions: `لديكِ سؤال؟ يكفي الرد على هذه الرسالة أو مراسلتنا عبر واتساب على ${PHONE}.`,
    sign: 'إلى اللقاء قريبًا،<br>Sully — Le Papillon Danse 66',
    reminderSubject: 'تذكير: {title}، {date}',
    reminderIntro: 'تذكير صغير: موعدك يقترب.',
    reminderPay: 'لم نستلم دفعتك بعد. للاحتفاظ بمكانك، يُرجى دفع {amount}:',
    cancelledSubject: 'تم إلغاء الحجز: {title}',
    cancelledIntro: 'تم إلغاء حجزك.',
    rebook: 'يمكنك حجز موعد جديد متى شئتِ:',
    rebookBtn: 'احجزي',
    tbdTime: 'الموعد يُحدَّد مع زولغي عبر واتساب',
    pkTitle: 'باقة {mode} · {months}',
    pkSalle: 'دروس في القاعة', pkOnline: 'دروس عبر الإنترنت',
    pkMonth1: 'شهر واحد', pkMonths: '{n} أشهر',
    pkWeek: 'الإيقاع', pkPerWeek: '{n} درس في الأسبوع', pkPerWeek1: 'درس واحد في الأسبوع',
    pkValid: 'الصلاحية', pkFrom: 'من {from} إلى {to}',
    pkStart: '{months} من تاريخ استلام الدفع',
    pkSalleNote: 'الاثنين 18:00–19:15 (بتوقيت فرنسا)، Salle Sweet Om؛ ومع درسين في الأسبوع، الأربعاء أيضًا 11:00–12:00. رقص فقط. لا تُحتسب عطل القاعة.',
    pkOnlineNote: 'ستتواصل معك زولغي لتحديد الأيام والمواعيد (الأربعاء أو السبت بعد الظهر).',
    pkIntro: 'شكرا! تم حجز باقتك وهي في انتظار الدفع.',
    pkPayText: 'لتفعيل باقتك، يُرجى دفع {amount} مسبقًا بالتحويل البنكي: راسلي زولغي على واتساب وسترسل لك معلومات الحساب.',
    pkPaidIntro: 'استلمنا دفعتك بقيمة {amount}. باقتك مفعّلة!',
    pkSubject: 'باقتك: {title}',
    pkTheory: 'يشمل موادًا نظرية', pkIncl: 'يشمل',
    paidSubject: 'تم استلام الدفع: {title}',
    paidIntro: 'لقد استلمنا دفعتك بقيمة {amount}. تم تأكيد حجزك!',
  },
} satisfies Record<Lang, Record<string, string>>

type Dict = (typeof T)['fr']

const fill = (s: string, v: Record<string, string>) =>
  s.replace(/\{(\w+)\}/g, (_, k) => v[k] ?? '')

const esc = (s: string) =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]!)

const locale = (lang: Lang) => (lang === 'ar' ? 'ar-u-nu-latn' : lang === 'en' ? 'en-GB' : lang)

export function formatDate(iso: string, lang: Lang, tz: string, style: 'full' | 'short' = 'full') {
  return new Intl.DateTimeFormat(locale(lang), {
    timeZone: tz,
    dateStyle: style === 'full' ? 'full' : 'medium',
    timeStyle: 'short',
    hourCycle: 'h23',
  }).format(new Date(iso))
}

const money = (n: number) => `${amountText(n)} €`

const dateOnly = (iso: string, lang: Lang, tz: string, style: 'full' | 'short' = 'full') =>
  new Intl.DateTimeFormat(locale(lang), { timeZone: tz, dateStyle: style === 'full' ? 'full' : 'medium' }).format(new Date(iso))

// Fecha y hora de la reserva; si el horario es "a convenir", solo el día
function whenText(b: Full['booking'], t: Dict, tz: string) {
  return b.time_tbd ? `${dateOnly(b.starts_at, b.lang, tz)} · ${t.tbdTime}` : `${formatDate(b.starts_at, b.lang, tz)} (${t.tz})`
}

// ---------------------------------------------------------------------------
// Diseño del email (colores del sitio: dorado y turquesa)
// ---------------------------------------------------------------------------
const button = (href: string, label: string, color = '#762b87') =>
  `<p style="margin:22px 0;text-align:center">
    <a href="${esc(href)}" style="background:${color};color:#fff;text-decoration:none;
      padding:12px 26px;border-radius:999px;font-weight:bold;display:inline-block">${esc(label)}</a>
  </p>`

function layout(lang: Lang, body: string) {
  const dir = lang === 'ar' ? 'rtl' : 'ltr'
  return `<!doctype html><html lang="${lang}" dir="${dir}"><body style="margin:0;background:#fff3e8">
  <div style="max-width:560px;margin:0 auto;padding:24px 16px;font-family:Georgia,'Times New Roman',serif;
    color:#3d244c;line-height:1.55;font-size:16px" dir="${dir}">
    <p style="text-align:center;font-size:20px;letter-spacing:.06em;color:#b08533;margin:0 0 18px">
      ✦ Le Papillon Danse 66 ✦</p>
    <div style="background:#fff;border:1px solid #e8d8b0;border-radius:14px;padding:24px">${body}</div>
  </div></body></html>`
}

function details(f: Full, t: Dict) {
  const { booking: b, settings: s } = f
  const lang = b.lang
  const rows: [string, string][] = [
    [t.when, whenText(b, t, s.timezone)],
  ]
  // Si reservó desde otro país: también la hora en su zona
  if (!b.time_tbd && b.client_tz && formatDate(b.starts_at, lang, b.client_tz) !== formatDate(b.starts_at, lang, s.timezone)) {
    const place = b.client_tz.split('/').pop()!.replace(/_/g, ' ')
    rows.push([t.yourTime, `${formatDate(b.starts_at, lang, b.client_tz)} (${place})`])
  }
  if (!f.isEvent && f.sessions > 1) rows.push([t.package, fill(t.packageNote, { n: String(f.sessions), m: String(f.minutes) })])
  else if (!f.isEvent) rows.push([t.duration, `${f.minutes} ${t.min}`])
  if (f.online) rows.push([t.place, t.online])
  else if (f.location) rows.push([t.place, f.location])
  rows.push([t.amount, b.price > 0 ? money(b.price) : t.free])
  return `<h2 style="font-size:19px;color:#762b87;margin:18px 0 8px">${esc(title(f))}</h2>
  <table role="presentation" style="border-collapse:collapse;width:100%">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#8a7350;vertical-align:top;white-space:nowrap">${esc(k)}</td>
      <td style="padding:4px 0">${esc(v)}</td></tr>`)
    .join('')}</table>`
}

const title = (f: Full) => f.title[f.booking.lang] || f.title.fr || f.title.es || ''

function payBlock(f: Full, t: Dict, intro: string) {
  const b = f.booking
  return payButtons(t, intro, f.settings.paypal_url, b.price, [
    title(f),
    `${t.when}: ${whenText(b, t, f.settings.timezone)}`,
  ], b)
}

// PayPal + WhatsApp (transferencia: le escribe a Zulgey con todos los datos)
function payButtons(
  t: Dict, intro: string, _paypalBase: string, price: number, what: string[],
  c: { client_name: string; client_email: string; client_phone: string | null },
) {
  const amount = money(price)
  const lines = [
    t.waHello, '',
    ...what.map((w) => `• ${w}`),
    `• ${t.amount}: ${amount}`,
    `• ${t.waName}: ${c.client_name}`,
    `• Email: ${c.client_email}`,
    ...(c.client_phone ? [`• ${t.waPhone}: ${c.client_phone}`] : []),
    '', t.waAsk,
  ]
  const wa = `https://wa.me/${WHATSAPP}?text=${encodeURIComponent(lines.join('\n'))}`
  return `<p>${esc(fill(intro, { amount }))}</p>
    ${button(wa, t.waBtn, '#1f8f55')}
    <p style="font-size:13px;color:#8a7350">${esc(t.payNote)}</p>`
}

const footer = (f: Full, t: Dict, withCancel = true) => `
  ${withCancel ? `<p style="margin-top:22px">${esc(fill(t.cancelText, { h: String(f.settings.cancel_hours ?? 24) }))}<br>
    <a href="${esc(cancelLink(f.settings, f.booking))}" style="color:#762b87">${esc(t.cancelBtn)}</a></p>
    <p style="font-size:13px;color:#8a7350">${esc(t.policy)}</p>` : ''}
  <p>${esc(t.questions)}</p>
  <p>${t.sign}</p>`

const mailTo = (f: Full, subject: string, body: string): Mail => ({
  to: f.booking.client_email,
  subject,
  html: layout(f.booking.lang, body),
  replyTo: f.settings.admin_email,
})

// ---------------------------------------------------------------------------
// Emails a la clienta
// ---------------------------------------------------------------------------
export function confirmationEmail(f: Full): Mail {
  const t = T[f.booking.lang] ?? T.fr
  const pending = f.booking.status === 'pending_payment'
  const body = `<p>${esc(fill(t.hello, { name: f.booking.client_name }))}</p>
    <p>${esc(pending ? t.introPending : t.introConfirmed)}</p>
    ${details(f, t)}
    ${pending ? payBlock(f, t, t.payText) : ''}
    ${footer(f, t)}`
  return mailTo(f, fill(t.confirmSubject, { title: title(f) }), body)
}

export function reminderEmail(f: Full): Mail {
  const t = T[f.booking.lang] ?? T.fr
  const date = formatDate(f.booking.starts_at, f.booking.lang, f.settings.timezone, 'short')
  const body = `<p>${esc(fill(t.hello, { name: f.booking.client_name }))}</p>
    <p>${esc(t.reminderIntro)}</p>
    ${details(f, t)}
    ${f.booking.status === 'pending_payment' ? payBlock(f, t, t.reminderPay) : ''}
    ${footer(f, t)}`
  return mailTo(f, fill(t.reminderSubject, { title: title(f), date }), body)
}

export function cancelledEmail(f: Full): Mail {
  const t = T[f.booking.lang] ?? T.fr
  const site = f.settings.site_url.replace(/\/+$/, '')
  const body = `<p>${esc(fill(t.hello, { name: f.booking.client_name }))}</p>
    <p>${esc(t.cancelledIntro)}</p>
    ${details(f, t)}
    <p style="margin-top:18px">${esc(t.rebook)}</p>
    ${button(`${site}/${f.booking.lang}/reserver`, t.rebookBtn)}
    ${footer(f, t, false)}`
  return mailTo(f, fill(t.cancelledSubject, { title: title(f) }), body)
}

export function paidEmail(f: Full): Mail {
  const t = T[f.booking.lang] ?? T.fr
  const body = `<p>${esc(fill(t.hello, { name: f.booking.client_name }))}</p>
    <p>${esc(fill(t.paidIntro, { amount: money(f.booking.price) }))}</p>
    ${details(f, t)}
    ${footer(f, t)}`
  return mailTo(f, fill(t.paidSubject, { title: title(f) }), body)
}

// ---------------------------------------------------------------------------
// Avisos a Zulgey (en español)
// ---------------------------------------------------------------------------
const STATUS_ES = {
  pending_payment: 'Pendiente de pago',
  paid: 'Pagada',
  confirmed: 'Confirmada (gratis)',
  cancelled: 'Cancelada',
}

const LANG_ES: Record<Lang, string> = { fr: 'francés', es: 'español', en: 'inglés', ar: 'árabe' }

export function adminEmail(f: Full, kind: 'new' | 'cancelled' | 'unpaid'): Mail {
  const b = f.booking
  const name = f.title.es || f.title.fr || ''
  const date = b.time_tbd ? dateOnly(b.starts_at, 'es', f.settings.timezone) : formatDate(b.starts_at, 'es', f.settings.timezone)
  const rows: [string, string][] = [
    [f.isEvent ? 'Evento' : 'Servicio', f.sessions > 1 ? `${name} (paquete de ${f.sessions} sesiones)` : name],
    ['Fecha', b.time_tbd ? `${date} · horario a convenir: escribile por WhatsApp y fijá la hora en el panel` : `${date} (hora de Francia)`],
    ['Clienta', b.client_name],
    ['Email', b.client_email],
    ['Teléfono', b.client_phone ?? '—'],
    ['Idioma', LANG_ES[b.lang] ?? b.lang],
    ['Monto', b.price > 0 ? money(b.price) : 'Gratis'],
    ['Estado', STATUS_ES[b.status]],
  ]
  if (b.notes) rows.push(['Mensaje', b.notes])
  const site = f.settings.site_url.replace(/\/+$/, '')
  const intro = {
    new: '¡Nueva reserva!',
    cancelled: 'Una clienta canceló su reserva.',
    unpaid: 'Aviso: esta reserva todavía no está pagada y la clase es dentro de poco. A la clienta le llegó un recordatorio con el botón de WhatsApp para pagarte. Si ya te pagó, marcala como pagada en el panel.',
  }[kind]
  const body = `<p>${esc(intro)}</p>
    <table role="presentation" style="border-collapse:collapse;width:100%">${rows
      .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#8a7350;vertical-align:top">${esc(k)}</td>
        <td style="padding:4px 0;white-space:pre-wrap">${esc(v)}</td></tr>`)
      .join('')}</table>
    ${button(`${site}/admin`, 'Abrir el panel')}`
  return {
    to: f.settings.admin_email,
    subject: `${{ new: 'Nueva reserva', cancelled: 'Reserva cancelada', unpaid: 'Sin pagar' }[kind]}: ${name} · ${b.time_tbd ? dateOnly(b.starts_at, 'es', f.settings.timezone, 'short') + ' (a convenir)' : formatDate(b.starts_at, 'es', f.settings.timezone, 'short')} · ${b.client_name}`,
    html: layout('es', body),
    replyTo: b.client_email,
  }
}

// ---------------------------------------------------------------------------
// Paquetes mensuales
// ---------------------------------------------------------------------------
const dayText = (d: string, lang: Lang) =>
  new Intl.DateTimeFormat(locale(lang), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(`${d}T12:00:00Z`))

export function packageTitle(p: PackFull['pack'], lang: Lang) {
  const t = T[lang] ?? T.fr
  const months = p.months === 1 ? t.pkMonth1 : fill(t.pkMonths, { n: String(p.months) })
  const base = fill(t.pkTitle, { mode: p.mode === 'online' ? t.pkOnline : t.pkSalle, months })
  return p.per_week > 1 ? `${base} · ${fill(t.pkPerWeek, { n: String(p.per_week) })}` : base
}

function packRows(f: PackFull, t: Dict, lang: Lang) {
  const { pack: p, purchase: x } = f
  const months = p.months === 1 ? t.pkMonth1 : fill(t.pkMonths, { n: String(p.months) })
  const rows: [string, string][] = [
    [t.pkWeek, p.per_week === 1 ? t.pkPerWeek1 : fill(t.pkPerWeek, { n: String(p.per_week) })],
    [t.pkValid, x.starts_on && x.ends_on
      ? fill(t.pkFrom, { from: dayText(x.starts_on, lang), to: dayText(x.ends_on, lang) })
      : fill(t.pkStart, { months })],
    [t.place, p.mode === 'online' ? t.pkOnlineNote : t.pkSalleNote],
    ...(p.mode === 'online' && p.months >= 3 ? [[t.pkIncl, t.pkTheory] as [string, string]] : []),
    [t.amount, money(x.price)],
  ]
  return `<h2 style="font-size:19px;color:#762b87;margin:18px 0 8px">${esc(packageTitle(p, lang))}</h2>
  <table role="presentation" style="border-collapse:collapse;width:100%">${rows
    .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#8a7350;vertical-align:top;white-space:nowrap">${esc(k)}</td>
      <td style="padding:4px 0">${esc(v)}</td></tr>`)
    .join('')}</table>`
}

const packEnd = (t: Dict) => `<p>${esc(t.questions)}</p><p>${t.sign}</p>`

export function packageEmail(f: PackFull, kind: 'new' | 'paid'): Mail {
  const x = f.purchase
  const lang = x.lang
  const t = T[lang] ?? T.fr
  const amount = money(x.price)
  const body = kind === 'new'
    ? `<p>${esc(fill(t.hello, { name: x.client_name }))}</p>
      <p>${esc(t.pkIntro)}</p>
      ${packRows(f, t, lang)}
      ${payButtons(t, t.pkPayText, f.settings.paypal_url, x.price, [packageTitle(f.pack, lang)], x)}
      ${packEnd(t)}`
    : `<p>${esc(fill(t.hello, { name: x.client_name }))}</p>
      <p>${esc(fill(t.pkPaidIntro, { amount }))}</p>
      ${packRows(f, t, lang)}
      ${packEnd(t)}`
  return {
    to: x.client_email,
    subject: fill(kind === 'new' ? t.pkSubject : t.paidSubject, { title: packageTitle(f.pack, lang) }),
    html: layout(lang, body),
    replyTo: f.settings.admin_email,
  }
}

export function adminPackageEmail(f: PackFull): Mail {
  const x = f.purchase
  const name = packageTitle(f.pack, 'es')
  const rows: [string, string][] = [
    ['Paquete', `${name} · ${f.pack.per_week === 1 ? '1 clase' : `${f.pack.per_week} clases`} por semana${f.pack.mode === 'online' && f.pack.months >= 3 ? ' · con material teórico' : ''}`],
    ['Clienta', x.client_name],
    ['Email', x.client_email],
    ['Teléfono', x.client_phone ?? '—'],
    ['Idioma', LANG_ES[x.lang] ?? x.lang],
    ['Monto', money(x.price)],
    ['Estado', STATUS_ES[x.status]],
  ]
  if (x.starts_on) rows.push([f.pack.mode === 'presencial' ? 'Primera clase' : 'Quiere empezar', dayText(x.starts_on, 'es')])
  if (x.client_tz) rows.push(['Zona horaria', x.client_tz])
  if (x.notes) rows.push(['Mensaje', x.notes])
  const site = f.settings.site_url.replace(/\/+$/, '')
  const body = `<p>¡Reservaron un plan! La persona te va a escribir por WhatsApp para pagar por adelantado. Cuando te pague, marcalo como pagado en el panel (pestaña Paquetes).${f.pack.mode === 'online' ? ' Escribile para arreglar los días de las clases online.' : ''}</p>
    <table role="presentation" style="border-collapse:collapse;width:100%">${rows
      .map(([k, v]) => `<tr><td style="padding:4px 12px 4px 0;color:#8a7350;vertical-align:top">${esc(k)}</td>
        <td style="padding:4px 0;white-space:pre-wrap">${esc(v)}</td></tr>`)
      .join('')}</table>
    ${button(`${site}/admin/paquetes`, 'Abrir el panel')}`
  return {
    to: f.settings.admin_email,
    subject: `Nuevo paquete: ${name} · ${x.client_name}`,
    html: layout('es', body),
    replyTo: x.client_email,
  }
}
