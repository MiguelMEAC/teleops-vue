import fs from 'fs'
import os from 'os'
import path from 'path'
import {
  calcularBonificacionCOP,
  obtenerRangoPresetBonificacion,
  esPeriodoMensualBonificacion
} from '../src/utils/bonificaciones.ts'

const realDbPath = path.resolve(process.cwd(), 'data/teleops_vue.db')
if (!fs.existsSync(realDbPath)) {
  console.error('❌ No existe data/teleops_vue.db. Ejecuta primero scripts/import-excel.ts')
  process.exit(1)
}

const ts = Date.now()
const tmpDbPath = path.join(os.tmpdir(), `teleops_m5a_test_${ts}.db`)
const tmpUploadsDir = path.join(os.tmpdir(), `teleops_m5a_uploads_${ts}`)
fs.copyFileSync(realDbPath, tmpDbPath)
fs.mkdirSync(tmpUploadsDir, { recursive: true })

process.env.TELEOPS_DB_PATH = tmpDbPath
process.env.TELEOPS_UPLOADS_DIR = tmpUploadsDir
process.env.TELEOPS_NO_AUTOSTART = '1'
process.env.REQUIRE_AUTH = 'true'

const { db } = await import('../server/db.ts')
const { hashPin, clearAuthStateForTests } = await import('../server/auth.ts')
const { startServer } = await import('../server/index.ts')

const srv = await startServer(0)
const port = (srv.address() as any).port
const BASE = `http://127.0.0.1:${port}`

async function apiReq(method: string, urlPath: string, token?: string, body?: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  let json: any = null
  try { json = JSON.parse(text) } catch { json = { raw: text } }
  return { status: res.status, headers: res.headers, data: json }
}

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`)
}

const results: Array<{ name: string; pass: boolean; detail?: string; error?: string }> = []
async function runTest(name: string, fn: () => Promise<string | void>) {
  try {
    const detail = await fn()
    results.push({ name, pass: true, detail: detail || 'ok' })
  } catch (err: any) {
    results.push({ name, pass: false, error: err?.message || String(err) })
  }
}

try {
  clearAuthStateForTests()
  const pin = '778899'
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m5a.admin@oca.test', 'M5A Admin', 'ADMIN', '950001', hashPin(pin)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m5a.tec@oca.test', 'M5A Tecnico Ajeno', 'TECNICO', '950002', hashPin(pin)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO tecnicos (tecnico_id, nombre, email, activo) VALUES (?, ?, ?, 'SI')`,
    args: ['TEC-M5A-99', 'M5A Tecnico Ajeno', 'm5a.tec@oca.test']
  })

  const loginAdmin = await apiReq('POST', '/api/auth/login', undefined, { email: 'm5a.admin@oca.test', pin })
  const loginTec = await apiReq('POST', '/api/auth/login', undefined, { email: 'm5a.tec@oca.test', pin })
  assert(loginAdmin.status === 200 && loginAdmin.data?.token, 'Login ADMIN falló')
  assert(loginTec.status === 200 && loginTec.data?.token, 'Login TECNICO falló')
  const adminToken = loginAdmin.data.token as string
  const tecToken = loginTec.data.token as string

  const sampleTk = await db.execute('SELECT ticket_id FROM tickets LIMIT 1')
  const ticketId = String(sampleTk.rows[0]?.ticket_id || 'OR-0003')

  // 1. GET /api/tickets/:id
  await runTest('1. GET /api/tickets/:id (detalle + asignaciones + cambios + 403/404)', async () => {
    const okRes = await apiReq('GET', `/api/tickets/${encodeURIComponent(ticketId)}`, adminToken)
    assert(okRes.status === 200 && okRes.data?.ok === true, `Esperado 200, recibido ${okRes.status}`)
    assert(okRes.data.ticket?.ticket_id === ticketId, 'ticket_id no coincide')
    assert(Array.isArray(okRes.data.asignaciones), 'asignaciones debe ser array')
    assert(Array.isArray(okRes.data.cambios), 'cambios debe ser array')

    const forbidden = await apiReq('GET', `/api/tickets/${encodeURIComponent(ticketId)}`, tecToken)
    assert(forbidden.status === 403, `TECNICO no asignado debía recibir 403, recibió ${forbidden.status}`)

    const notFound = await apiReq('GET', '/api/tickets/OR-NO-EXISTE-9999', adminToken)
    assert(notFound.status === 404, `Ticket inexistente debía recibir 404, recibió ${notFound.status}`)

    return `${ticketId}: ${okRes.data.asignaciones.length} asignaciones, ${okRes.data.cambios.length} cambios; 403/404 ok`
  })

  // 2. GET /api/programacion/bitacora
  await runTest('2. GET /api/programacion/bitacora (eventos reales + filtro + RBAC)', async () => {
    const res = await apiReq('GET', '/api/programacion/bitacora?limite=50', adminToken)
    assert(res.status === 200 && res.data?.ok === true, `Esperado 200, recibido ${res.status}`)
    assert(Array.isArray(res.data.eventos) && res.data.eventos.length > 0, 'Debe retornar eventos reales de asignaciones')

    const primerEvento = String(res.data.eventos[0].evento || '')
    const filt = await apiReq('GET', `/api/programacion/bitacora?evento=${encodeURIComponent(primerEvento)}`, adminToken)
    assert(filt.status === 200 && filt.data.eventos.every((e: any) => e.evento === primerEvento), 'Filtro por evento falló')

    const tecBlock = await apiReq('GET', '/api/programacion/bitacora', tecToken)
    assert(tecBlock.status === 403, `TECNICO debía recibir 403 en bitácora, recibió ${tecBlock.status}`)

    return `${res.data.eventos.length} eventos (filtro '${primerEvento}' ok, TECNICO 403)`
  })

  // 3. POST /api/tickets/:id/evidencias + /uploads/:filename
  await runTest('3. POST /api/tickets/:id/evidencias (PNG real, nosniff, rechazo MIME/tamaño)', async () => {
    // 1x1 PNG transparente válido
    const pngBase64 = 'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII='
    const up = await apiReq('POST', `/api/tickets/${encodeURIComponent(ticketId)}/evidencias`, adminToken, {
      nombre: '../../prueba_campo.png',
      mime: 'image/png',
      base64: `data:image/png;base64,${pngBase64}`
    })
    assert((up.status === 200 || up.status === 201) && up.data?.ok === true, `Upload PNG falló: ${up.status} ${JSON.stringify(up.data)}`)
    const relUrl = String(up.data.url || '')
    assert(relUrl.startsWith('/uploads/') && relUrl.endsWith('.png'), `URL inesperada: ${relUrl}`)

    // Verificar persistencia física en tmpUploadsDir
    const savedFile = path.join(tmpUploadsDir, path.basename(relUrl))
    assert(fs.existsSync(savedFile), 'Archivo físico no existe en TELEOPS_UPLOADS_DIR')

    // Verificar serving HTTP + X-Content-Type-Options: nosniff
    const fileRes = await fetch(`${BASE}${relUrl}`)
    assert(fileRes.status === 200, `GET ${relUrl} falló con ${fileRes.status}`)
    assert(fileRes.headers.get('x-content-type-options') === 'nosniff', 'Falta header X-Content-Type-Options: nosniff')

    // Verificar actualización en tickets.evidencias_url y registro_cambios
    const tkRow = await db.execute({ sql: 'SELECT evidencias_url FROM tickets WHERE ticket_id = ?', args: [ticketId] })
    assert(String(tkRow.rows[0]?.evidencias_url || '').includes(relUrl), 'evidencias_url no actualizado en tickets')
    const audRow = await db.execute({
      sql: `SELECT COUNT(*) AS c FROM registro_cambios WHERE entidad = 'Tickets' AND entidad_id = ? AND accion = 'SUBIR_EVIDENCIA'`,
      args: [ticketId]
    })
    assert(Number(audRow.rows[0]?.c || 0) >= 1, 'No se registró SUBIR_EVIDENCIA en registro_cambios')

    // Rechazar MIME/extensión peligrosa (.exe / svg)
    const badMime = await apiReq('POST', `/api/tickets/${encodeURIComponent(ticketId)}/evidencias`, adminToken, {
      nombre: 'virus.exe',
      mime: 'application/x-msdownload',
      base64: Buffer.from('MZ').toString('base64')
    })
    assert(badMime.status === 400, `MIME .exe debía devolver 400, devolvió ${badMime.status}`)

    const badSvg = await apiReq('POST', `/api/tickets/${encodeURIComponent(ticketId)}/evidencias`, adminToken, {
      nombre: 'xss.svg',
      mime: 'image/svg+xml',
      base64: Buffer.from('<svg></svg>').toString('base64')
    })
    assert(badSvg.status === 400, `SVG debía devolver 400, devolvió ${badSvg.status}`)

    // Rechazar exceso > 5 MB
    const bigBuf = Buffer.alloc(5 * 1024 * 1024 + 64, 65)
    const tooBig = await apiReq('POST', `/api/tickets/${encodeURIComponent(ticketId)}/evidencias`, adminToken, {
      nombre: 'enorme.png',
      mime: 'image/png',
      base64: bigBuf.toString('base64')
    })
    assert(tooBig.status === 400, `Archivo > 5 MB debía devolver 400, devolvió ${tooBig.status}`)

    return `PNG guardado (${relUrl}), nosniff ok, .exe/svg/>5MB rechazados (400)`
  })

  // 4. GET /api/frecuencias/torres -> 21 torres / 235 radios
  await runTest('4. GET /api/frecuencias/torres (21 torres y 235 radios reales)', async () => {
    const res = await apiReq('GET', '/api/frecuencias/torres', adminToken)
    assert(res.status === 200 && res.data?.ok === true, `Esperado 200, recibido ${res.status}`)
    const torres = Array.isArray(res.data.torres) ? res.data.torres : []
    const totalRadios = torres.reduce((acc: number, t: any) => acc + Number(t.total_radios || 0), 0)
    assert(torres.length === 21, `Esperado 21 torres, recibido ${torres.length}`)
    assert(totalRadios === 235, `Esperado 235 radios, recibido ${totalRadios}`)
    return `${torres.length} torres, ${totalRadios} radios reales`
  })

  // 5. Helper bonificaciones.ts (fórmula COP + 4 presets)
  await runTest('5. src/utils/bonificaciones.ts (fórmula COP exacta y 4 presets)', async () => {
    const b29 = calcularBonificacionCOP(29.9, true)
    assert(!b29.calificaBonificacion && b29.totalBonificacionCop === 0, '29.9 pts no debe calificar')

    const b30 = calcularBonificacionCOP(30, true)
    assert(b30.calificaBonificacion && b30.bonoBaseCop === 200000 && b30.bonoExtraCop === 0 && b30.totalBonificacionCop === 200000, '30 pts debe dar $200.000')

    const b325 = calcularBonificacionCOP(32.5, true)
    assert(b325.calificaBonificacion && b325.puntosExtra === 2.5 && b325.bonoExtraCop === 100000 && b325.totalBonificacionCop === 300000, '32.5 pts debe dar $300.000')

    const bNoMensual = calcularBonificacionCOP(35, false)
    assert(!bNoMensual.calificaBonificacion && bNoMensual.totalBonificacionCop === 0, 'Periodo no mensual no debe liquidar bono COP')

    const refDate = new Date(2026, 2, 15) // 2026-03-15
    const rMes = obtenerRangoPresetBonificacion('este_mes', refDate)
    assert(rMes.desde === '2026-03-01' && rMes.hasta === '2026-03-31' && rMes.esCorteMensual, `este_mes inválido: ${JSON.stringify(rMes)}`)

    const rAnt = obtenerRangoPresetBonificacion('mes_anterior', refDate)
    assert(rAnt.desde === '2026-02-01' && rAnt.hasta === '2026-02-28' && rAnt.esCorteMensual, `mes_anterior inválido: ${JSON.stringify(rAnt)}`)

    const r15 = obtenerRangoPresetBonificacion('15_dias', refDate)
    assert(r15.desde === '2026-02-28' && r15.hasta === '2026-03-15' && !r15.esCorteMensual, `15_dias inválido: ${JSON.stringify(r15)}`)

    const rAno = obtenerRangoPresetBonificacion('ano_actual', refDate)
    assert(rAno.desde === '2026-01-01' && rAno.hasta === '2026-03-15' && !rAno.esCorteMensual, `ano_actual inválido: ${JSON.stringify(rAno)}`)
    assert(esPeriodoMensualBonificacion('2026-03-01', '2026-03-31') === true, 'esPeriodoMensualBonificacion falló')

    return '29.9→$0, 30→$200k, 32.5→$300k, no-mensual→$0, 4 presets ok'
  })
} finally {
  await new Promise<void>(resolve => srv.close(() => resolve()))
  try { db.close() } catch { /* noop */ }
  for (const suffix of ['', '-wal', '-shm']) {
    try { fs.unlinkSync(`${tmpDbPath}${suffix}`) } catch { /* noop */ }
  }
  try { fs.rmSync(tmpUploadsDir, { recursive: true, force: true }) } catch { /* noop */ }
}

const passed = results.filter(r => r.pass).length
const failed = results.filter(r => !r.pass).length
console.log(`\n=== RESULTADOS SUITE M5A (${passed}/${results.length} PASS) ===`)
for (const r of results) {
  console.log(`${r.pass ? '✅ PASS' : '❌ FAIL'} | ${r.name}${r.detail ? ` — ${r.detail}` : ''}${r.error ? ` — ${r.error}` : ''}`)
}
if (failed > 0) process.exit(1)
