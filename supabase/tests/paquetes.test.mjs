// Paquetes mensuales: npm run test:db
import { PGlite } from '@electric-sql/pglite'
import { btree_gist } from '@electric-sql/pglite/contrib/btree_gist'
import { readFileSync } from 'node:fs'

const db = new PGlite({ extensions: { btree_gist } })
await db.exec(`
  create role anon; create role authenticated; create role service_role;
  create schema auth; create table auth.users (id uuid primary key, email text);
  create function auth.uid() returns uuid language sql stable as
    $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  set timezone = 'UTC';`)
for (const f of ['20261030000000_reservas', '20261031000000_reglas_zulgey', '20261118000000_clases_danza', '20261130000000_zona_horaria_alumna', '20261130010000_primera_clase_gratis', '20261130020000_clase_de_prueba', '20261130030000_prueba_paga', '20261130040000_vacaciones_presencial', '20261201000000_paquetes', '20261201010000_paquetes_inicio', '20261202000000_dias_sin_online', '20261202010000_turnos_a_convenir', '20261202020000_panel_servicios'])
  await db.exec(readFileSync(new URL(`../migrations/${f}.sql`, import.meta.url), 'utf8'))

const q = async (sql, p) => (await db.query(sql, p)).rows
let fails = 0
const ok = (c, m) => { console.log(c ? '✔' : '✘', m); if (!c) fails++ }
const err = async (sql, p, code, m) => { try { await db.query(sql, p); ok(false, m + ' (sin error)') } catch (e) { ok(e.message.includes(code), `${m} → ${e.message}`) } }
const d = (x) => new Date(x).toISOString().slice(0, 10)
const buy = async (key, email = 'a@m.com') => (await q(`select * from create_package_purchase($1, 'Ana', $2, '', 'es', '')`, [key, email]))[0]

await db.exec('set role anon')
const shown = (await q(`select key from packages order by sort`)).map((r) => r.key)
await q('reset role')
ok(shown.join() === 'presencial1,presencial3,online1,online3', `en la página se ven 4 paquetes → ${shown.join()}`)

const a = await buy('presencial1')
ok(Number(a.price) === 45 && a.status === 'pending_payment' && !a.starts_on, `compra pendiente de pago, sin fecha → ${a.price} ${a.status}`)
await err(`select * from create_package_purchase('presencial1x2', 'A', 'a@m.com', '', 'es', '')`, [], 'service_not_found', 'paquete apagado (2 por semana sin precio) no se puede comprar')

// Online: sin vacaciones
const [o] = await q(`insert into package_purchases (package_id, price, client_name, client_email, status, starts_on)
  select id, 45, 'O', 'o@m.com', 'paid', '2026-12-10' from packages where key='online1' returning *`)
ok(d(o.ends_on) === '2027-01-09', `online 1 mes desde 10/12 vence el 9/1 → ${o.ends_on}`)

// Presencial: Navidad (21/12 al 3/1 = 14 días) corre el paquete
const [p1] = await q(`update package_purchases set status='paid', starts_on='2026-12-10' where id=$1 returning *`, [a.id])
ok(d(p1.ends_on) === '2027-01-23' && p1.paid_at, `presencial 1 mes desde 10/12 vence el 23/1 (9/1 + 14 días de vacaciones) → ${d(p1.ends_on)}`)
const [p2] = await q(`update package_purchases set starts_on='2027-02-01' where id=$1 returning *`, [a.id])
ok(d(p2.ends_on) === '2027-02-28', `presencial en febrero, sin vacaciones → ${d(p2.ends_on)}`)
const b = await buy('presencial3', 'b@m.com')
const [p3] = await q(`update package_purchases set status='paid', starts_on='2027-03-01' where id=$1 returning *`, [b.id])
ok(d(p3.ends_on) === '2027-06-07', `3 meses desde 1/3: vence el 31/5 + 7 días de Semana Santa → ${d(p3.ends_on)}`)
const [p4] = await q(`update package_purchases set status='paid', starts_on=null where id=$1 returning *`, [(await buy('online3', 'c@m.com')).id])
ok(p4.starts_on && p4.ends_on, `al marcarlo pagado sin fecha arranca hoy → ${d(p4.starts_on)} a ${d(p4.ends_on)}`)
const [c] = await q(`update package_purchases set status='cancelled' where id=$1 returning *`, [b.id])
ok(c.cancelled_at && !c.paid_at, 'cancelar guarda la fecha y saca la de pago')

await q(`update packages set price=80, active=true where key='presencial1x2'`)
ok(Number((await buy('presencial1x2', 'd@m.com')).price) === 80, 'cuando Zulgey le pone precio, se puede comprar el de 2 por semana')

// Fecha de inicio elegida por la alumna
const nextDow = (dow) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + 1); while (d.getUTCDay() !== dow) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10) }
const mon = nextDow(1), tue = nextDow(2)
await q(`delete from class_closures`)
const [s1] = await q(`select * from create_package_purchase('presencial1', 'S', 's@m.com', '', 'es', '', $1)`, [mon])
ok(d(s1.starts_on) === mon && s1.status === 'pending_payment' && s1.ends_on, `sala: arranca el lunes elegido ${mon} → vence ${d(s1.ends_on)}`)
await err(`select * from create_package_purchase('presencial1', 'S', 's@m.com', '', 'es', '', $1)`, [tue], 'slot_unavailable', 'sala: un martes no tiene clase')
const [s2] = await q(`select * from create_package_purchase('online1', 'S', 's@m.com', '', 'es', '', $1)`, [tue])
ok(d(s2.starts_on) === tue, 'online: cualquier día sirve como inicio')
await err(`select * from create_package_purchase('online1', 'S', 's@m.com', '', 'es', '', '2020-01-01')`, [], 'invalid_input', 'no se puede empezar en el pasado')
const [s3] = await q(`update package_purchases set status='paid' where id=$1 returning *`, [s1.id])
ok(d(s3.starts_on) === mon, 'al marcarlo pagado se respeta la fecha elegida')
ok((await q(`select free_trial from services where key='pilatesOnline'`))[0].free_trial === false, 'preparación corporal (online) ya no tiene clase de prueba')

const bd = (await q(`select d::text from blocked_days('2026-12-18', '2027-01-05') d`)).map((r) => Object.values(r)[0])
ok(bd[0] === '2026-12-20' && bd.at(-1) === '2027-01-03' && bd.length === 15, `sin turnos del 20/12 al 3/1 → ${bd[0]} … ${bd.at(-1)} (${bd.length} días)`)
ok((await q(`select count(*)::int n from available_slots('tarot', '2026-12-21', '2027-01-02')`))[0].n === 0, 'las sesiones online no se pueden reservar en esas fechas')

// Turnos online a convenir: terapias miércoles o sábado, llamada cualquier día
const nextD = (dow, after = 1) => { const d = new Date(); d.setUTCDate(d.getUTCDate() + after); while (d.getUTCDay() !== dow) d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10) }
const wed = nextD(3), sat = nextD(6), thu = nextD(4)
const tb = async (key, day) => (await q(`select * from create_booking_tbd($1, $2, 'T', 't@m.com', '', 'es', '')`, [key, day]))[0]
const t1 = await tb('tarot', wed)
ok(t1.time_tbd && t1.status === 'pending_payment' && Number(t1.price) === 40, `tarot el miércoles ${wed}: pendiente de pago, horario a convenir`)
ok(!!(await tb('tarot', sat)).id, 'tarot el sábado también')
await err(`select * from create_booking_tbd('tarot', $1, 'T', 't@m.com', '', 'es', '')`, [thu], 'slot_unavailable', 'tarot un jueves no')
const c1 = await tb('call', thu)
ok(c1.time_tbd && c1.status === 'confirmed', 'la llamada gratis cualquier día, confirmada')
await err(`select * from create_booking_tbd('call', '2026-12-24', 'T', 't@m.com', '', 'es', '')`, [], 'slot_unavailable', 'nada en los días bloqueados (vacaciones)')
await err(`select * from create_booking_tbd('intuitiveDance', $1, 'T', 't@m.com', '', 'es', '')`, [wed], 'invalid_input', 'las clases de danza siguen con su calendario')

// Clase de prueba en la sala: lunes o miércoles, horario por WhatsApp
const lun = nextD(1)
const trial = async (key, day, email) => (await q(`select * from create_booking_tbd($1, $2, 'P', $3, '', 'es', '', true)`, [key, day, email]))[0]
const p1t = await trial('intuitiveDance', lun, 'p1@m.com')
ok(p1t.is_trial && p1t.time_tbd && Number(p1t.price) === 15 && p1t.status === 'pending_payment', `prueba el lunes ${lun}: 15 €, a convenir`)
ok(!!(await trial('orientalIntuitive', wed, 'p2@m.com')).id, 'prueba de oriental el miércoles')
await err(`select * from create_booking_tbd('intuitiveDance', $1, 'P', 'p3@m.com', '', 'es', '', true)`, [thu], 'slot_unavailable', 'prueba un jueves no')
await err(`select * from create_booking_tbd('intuitiveDance', $1, 'P', 'P1@m.com', '', 'es', '', true)`, [wed], 'trial_used', 'una sola prueba por persona')
await err(`select * from create_booking_tbd('intuitiveDance', '2026-12-21', 'P', 'p4@m.com', '', 'es', '', true)`, [], 'slot_unavailable', 'sin prueba en las vacaciones de la sala')
await err(`select * from create_booking_tbd('pilatesOnline', $1, 'P', 'p5@m.com', '', 'es', '', true)`, [lun], 'invalid_input', 'preparación corporal no tiene prueba')
await err(`update services set trial_days = '{8}' where key = 'tarot'`, [], 'check', 'no se puede guardar un día que no existe')
const modes = await q(`select key, plan_modes from services where plan_modes is not null order by sort`)
ok(modes.length === 3, `planes: ${modes.map((m) => m.key + ' ' + m.plan_modes).join(' · ')}`)
await db.exec('set role anon')
ok((await q(`select count(*)::int n from class_slots`))[0].n >= 2, 'los horarios de la sala se pueden leer desde la página')
await q('reset role')

console.log(fails ? `\n${fails} fallas` : '\nTodo bien')
process.exit(fails ? 1 : 0)
