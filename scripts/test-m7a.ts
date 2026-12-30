import fs from 'fs'
import os from 'os'
import path from 'path'

const realDbPath = path.resolve(process.cwd(), 'data/teleops_vue.db')
if (!fs.existsSync(realDbPath)) {
  console.error('❌ No existe data/teleops_vue.db.')
  process.exit(1)
}

const ts = Date.now()
const tmpDbPath = path.join(os.tmpdir(), `teleops_m7a_test_${ts}.db`)
fs.copyFileSync(realDbPath, tmpDbPath)

process.env.TELEOPS_DB_PATH = tmpDbPath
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
  return { status: res.status, data: json, raw: text }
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
  const pin = '774411'
  const adminEmail = 'admin.m7a@ocatics.test'
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, pin)
          VALUES (?, 'Admin M7A', 'ADMIN', 'SI', datetime('now'), ?)`,
    args: [adminEmail, hashPin(pin)]
  })

  const login = await apiReq('POST', '/api/auth/login', undefined, { identificador: adminEmail, credencial: pin })
  assert(login.status === 200 && login.data?.token, 'Login ADMIN falló')
  const token = login.data.token as string

  await runTest('1. /api/bodega/despachos sin mocks TK-PROG-* y conteos reales En Cola (2 tickets, 16 UND, 90 MTS)', async () => {
    const r = await apiReq('GET', '/api/bodega/despachos?modo=cola', token)
    assert(r.status === 200, `Status inesperado: ${r.status}`)
    assert(!r.raw.includes('TK-PROG-'), 'Se encontraron despachos mock TK-PROG-* en /api/bodega/despachos')
    assert(!r.raw.includes('COL. SAN RAFAEL'), 'Se encontró entidad mock COL. SAN RAFAEL en Bodega')
    const kpis = r.data?.kpis || {}
    assert(Number(kpis.ticketsEnCola ?? kpis.ticketsProgramados) === 2, `ticketsEnCola esperado 2, llegó ${kpis.ticketsEnCola ?? kpis.ticketsProgramados}`)
    assert(Number(kpis.totalUnidades) === 16, `totalUnidades esperado 16, llegó ${kpis.totalUnidades}`)
    assert(Number(kpis.cableadoMts) === 90, `cableadoMts esperado 90, llegó ${kpis.cableadoMts}`)
    assert(Array.isArray(r.data?.consolidadoPicking) && r.data.consolidadoPicking.length === 7, `consolidadoPicking esperado 7 SKUs, llegó ${r.data?.consolidadoPicking?.length}`)
    return `cola=2 tickets, 16 UND, 90 MTS, 7 SKUs, 0 TK-PROG-*`
  })

  await runTest('2. GET /api/tickets/paginado?soloActivos=1 excluye Cerrado/Cancelado y resuelve OR-0002 como ESCUELA', async () => {
    const r = await apiReq('GET', '/api/tickets/paginado?soloActivos=1&page=1&limit=50', token)
    assert(r.status === 200 && r.data?.ok, `Status inesperado: ${r.status}`)
    assert(r.data.total === 2, `Órdenes Activas esperado 2, llegó ${r.data.total}`)
    for (const tk of r.data.items) {
      const est = String(tk.estado || '').toUpperCase()
      assert(est !== 'CERRADO' && est !== 'CANCELADO', `Ticket ${tk.ticket_id} con estado ${tk.estado} colado en soloActivos=1`)
    }
    const or2 = r.data.items.find((t: any) => t.ticket_id === 'OR-0002' || t.numero_ticket === 'OR-0002')
    assert(or2, 'OR-0002 no encontrado en soloActivos=1')
    assert(String(or2.tipo_servicio || '').toUpperCase() === 'ESCUELA', `OR-0002 tipo_servicio esperado ESCUELA, llegó ${or2.tipo_servicio}`)
    return `soloActivos=2 (sin Cerrado/Cancelado), OR-0002=ESCUELA`
  })

  await runTest('3. Catálogos paginados reales: materiales (539) y tecnicos (16) desde SQLite', async () => {
    const rMat = await apiReq('GET', '/api/catalogos/materiales/paginado?page=1&limit=25', token)
    assert(rMat.status === 200 && rMat.data?.total === 539 && rMat.data?.items?.length === 25,
      `Materiales inesperado: status=${rMat.status} total=${rMat.data?.total} len=${rMat.data?.items?.length}`)

    const rTec = await apiReq('GET', '/api/catalogos/tecnicos/paginado?page=1&limit=50', token)
    assert(rTec.status === 200 && rTec.data?.total === 16 && rTec.data?.items?.length === 16,
      `Tecnicos inesperado: status=${rTec.status} total=${rTec.data?.total} len=${rTec.data?.items?.length}`)

    return `materiales=539, tecnicos=16 reales desde SQLite`
  })

  await runTest('4. Escaneo estático anti-mock limpio en módulos de M7A', async () => {
    const archivosM7A = [
      'server/index.ts',
      'src/views/BodegaView.vue',
      'src/views/CatalogosView.vue',
      'src/components/modals/ModalNuevoTicket.vue',
      'src/data/fieldOpsCatalogs.ts'
    ]
    const patronesProhibidos = [
      /TK-PROG-0[12]/,
      /catalogoMock/,
      /DB_ENTIDADES_DESTACADAS/,
      /COL\.\s*SAN\s*RAFAEL/i,
      /NODO\s*PLAYON\s*CENTRO/i,
      /OSNALDER\s*ARTURO/i
    ]
    const hallazgos: string[] = []
    for (const rel of archivosM7A) {
      const full = path.resolve(process.cwd(), rel)
      if (!fs.existsSync(full)) continue
      const txt = fs.readFileSync(full, 'utf8')
      for (const rx of patronesProhibidos) {
        if (rx.test(txt)) hallazgos.push(`${rel} (${rx.source})`)
      }
    }
    assert(hallazgos.length === 0, `Mocks residuales en M7A: ${hallazgos.join(', ')}`)
    return `0 mocks en los 5 archivos objetivo de M7A`
  })

  const passed = results.filter(r => r.pass).length
  const failed = results.length - passed
  console.log(`\n=== RESULTADOS SUITE M7A (${passed}/${results.length} PASS) ===`)
  for (const r of results) {
    console.log(`${r.pass ? '✅ PASS' : '❌ FAIL'} | ${r.name} — ${r.pass ? r.detail : r.error}`)
  }
  if (failed > 0) process.exitCode = 1
} finally {
  srv.close()
  try { fs.unlinkSync(tmpDbPath) } catch {}
}
