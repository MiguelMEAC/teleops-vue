import fs from 'fs'
import os from 'os'
import path from 'path'
import {
  calcularDistanciaHaversineKm,
  estimarTiempoMinutos
} from '../src/utils/geoCoords.ts'

const realDbPath = path.resolve(process.cwd(), 'data/teleops_vue.db')
if (!fs.existsSync(realDbPath)) {
  console.error('❌ No existe data/teleops_vue.db.')
  process.exit(1)
}

const ts = Date.now()
const tmpDbPath = path.join(os.tmpdir(), `teleops_m5c_test_${ts}.db`)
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
  return { status: res.status, data: json }
}

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`)
}

function listarVues(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) listarVues(full, acc)
    else if (entry.name.endsWith('.vue')) acc.push(full)
  }
  return acc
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
  const pin = '889900'
  const pinHash = hashPin(pin)
  const adminEmail = 'admin.m5c@ocatics.test'
  const tecEmail = 'tec.m5c@ocatics.test'

  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, pin)
          VALUES (?, 'Admin M5C', 'ADMIN', 'SI', datetime('now'), ?)`,
    args: [adminEmail, pinHash]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, pin)
          VALUES (?, 'Tecnico M5C', 'TECNICO', 'SI', datetime('now'), ?)`,
    args: [tecEmail, pinHash]
  })

  const loginAdmin = await apiReq('POST', '/api/auth/login', undefined, { identificador: adminEmail, credencial: pin })
  const loginTec = await apiReq('POST', '/api/auth/login', undefined, { identificador: tecEmail, credencial: pin })
  assert(loginAdmin.status === 200 && loginAdmin.data?.token, 'Login ADMIN falló')
  assert(loginTec.status === 200 && loginTec.data?.token, 'Login TECNICO falló')
  const tokAdmin = loginAdmin.data.token as string
  const tokTec = loginTec.data.token as string

  // Crear vehículo, jornada y tanqueada semilla en DB temporal
  const vehId = `VEH-M5C-${ts}`
  const jorId = `JOR-M5C-${ts}`
  const tanqId = `TAN-M5C-${ts}`

  await db.execute({
    sql: `INSERT INTO flota_vehiculos (vehiculo_id, placa, nombre_identificador, marca_modelo, tipo, kilometraje_actual, tecnico_id, tecnico_nombre, activo)
          VALUES (?, 'M5C-999', 'Camioneta Test', 'Hilux Test', 'CAMIONETA', 10000, 'TEC-01', 'Tecnico Uno', 1)`,
    args: [vehId]
  })
  await db.execute({
    sql: `INSERT INTO flota_jornadas (jornada_id, vehiculo_id, fecha, km_inicial, km_final, recorrido, observaciones, estado)
          VALUES (?, ?, '2026-12-20', 10000, 10050, 50, 'Inicial', 'CERRADA')`,
    args: [jorId, vehId]
  })
  await db.execute({
    sql: `INSERT INTO flota_tanqueadas (tanqueada_id, vehiculo_id, fecha, valor_cop, galones, precio_galon, observaciones)
          VALUES (?, ?, '2026-12-20', 150000, 10, 15000, 'Tanqueo inicial')`,
    args: [tanqId, vehId]
  })

  await runTest('1. PUT /api/flota/jornadas/:id (recálculo, 400 negativo, 403 TECNICO, traza EDITAR_JORNADA)', async () => {
    const r403 = await apiReq('PUT', `/api/flota/jornadas/${jorId}`, tokTec, {
      fecha: '2026-12-21', km_inicial: 10000, km_final: 10120
    })
    assert(r403.status === 403, `Esperado 403 para TECNICO, llegó ${r403.status}`)

    const r400 = await apiReq('PUT', `/api/flota/jornadas/${jorId}`, tokAdmin, {
      fecha: '2026-12-21', km_inicial: 10200, km_final: 10100
    })
    assert(r400.status === 400, `Esperado 400 si km_final < km_inicial, llegó ${r400.status}`)

    const r200 = await apiReq('PUT', `/api/flota/jornadas/${jorId}`, tokAdmin, {
      fecha: '2026-12-21', km_inicial: 10010, km_final: 10160, observaciones: 'Ajuste verificado'
    })
    assert(r200.status === 200 && r200.data?.ok, `PUT jornada falló: ${JSON.stringify(r200.data)}`)
    const rec = Number(r200.data?.jornada?.recorrido ?? r200.data?.jornada?.km_recorridos)
    assert(rec === 150, `Recorrido esperado 150, llegó ${rec}`)

    const traza = await db.execute({
      sql: `SELECT * FROM registro_cambios WHERE entidad_id = ? AND accion = 'EDITAR_JORNADA'`,
      args: [jorId]
    })
    assert(traza.rows.length >= 1, 'No se registró traza EDITAR_JORNADA')
    return `recorrido=150, 400/403 y traza EDITAR_JORNADA (${traza.rows.length}) OK`
  })

  await runTest('2. PUT /api/flota/tanqueadas/:id (recálculo valor_galon, 400, 403, traza EDITAR_TANQUEO)', async () => {
    const r403 = await apiReq('PUT', `/api/flota/tanqueadas/${tanqId}`, tokTec, {
      fecha: '2026-12-21', km_odometro: 10160, galones: 8, valor_total: 128000
    })
    assert(r403.status === 403, `Esperado 403 para TECNICO, llegó ${r403.status}`)

    const r400 = await apiReq('PUT', `/api/flota/tanqueadas/${tanqId}`, tokAdmin, {
      fecha: '2026-12-21', km_odometro: 10160, galones: -2, valor_total: 100000
    })
    assert(r400.status === 400, `Esperado 400 si galones < 0, llegó ${r400.status}`)

    const r200 = await apiReq('PUT', `/api/flota/tanqueadas/${tanqId}`, tokAdmin, {
      fecha: '2026-12-21',
      km_odometro: 10160,
      galones: 8,
      valor_total: 128000,
      estacion_servicio: 'EDS Norte',
      observaciones: 'Factura ajustada'
    })
    assert(r200.status === 200 && r200.data?.ok, `PUT tanqueada falló: ${JSON.stringify(r200.data)}`)
    const vg = Number(r200.data?.tanqueada?.valor_galon ?? r200.data?.tanqueada?.precio_galon)
    assert(vg === 16000, `valor_galon esperado 16000, llegó ${vg}`)

    const traza = await db.execute({
      sql: `SELECT * FROM registro_cambios WHERE entidad_id = ? AND accion = 'EDITAR_TANQUEO'`,
      args: [tanqId]
    })
    assert(traza.rows.length >= 1, 'No se registró traza EDITAR_TANQUEO')
    return `valor_galon=16000, 400/403 y traza EDITAR_TANQUEO (${traza.rows.length}) OK`
  })

  await runTest('3. PUT /api/flota/vehiculos/:id/tecnico (reasignación, SIN_ASIGNAR, 403, traza)', async () => {
    const r403 = await apiReq('PUT', `/api/flota/vehiculos/${vehId}/tecnico`, tokTec, {
      tecnico_id: 'TEC-02', tecnico_nombre: 'Tecnico Dos'
    })
    assert(r403.status === 403, `Esperado 403 para TECNICO, llegó ${r403.status}`)

    const r200 = await apiReq('PUT', `/api/flota/vehiculos/${vehId}/tecnico`, tokAdmin, {
      tecnico_id: 'TEC-02',
      tecnico_nombre: 'Tecnico Dos',
      tecnico_secundario_id: 'SIN_ASIGNAR',
      tecnico_secundario_nombre: ''
    })
    assert(r200.status === 200 && r200.data?.ok, `PUT técnico vehículo falló: ${JSON.stringify(r200.data)}`)

    const traza = await db.execute({
      sql: `SELECT * FROM registro_cambios WHERE entidad_id = ? AND accion = 'REASIGNAR_VEHICULO'`,
      args: [vehId]
    })
    assert(traza.rows.length >= 1, 'No se registró traza REASIGNAR_VEHICULO')
    return `reasignado TEC-02 + SIN_ASIGNAR, 403 y traza (${traza.rows.length}) OK`
  })

  await runTest('4. geoCoords.ts (Haversine Bucaramanga/Floridablanca/Piedecuesta + casos borde)', async () => {
    const dBgaFlo = calcularDistanciaHaversineKm(7.1193, -73.1227, 7.0622, -73.0864)
    assert(dBgaFlo !== null && dBgaFlo > 6 && dBgaFlo < 9, `Distancia BGA-Floridablanca inesperada: ${dBgaFlo}`)
    const dBgaPie = calcularDistanciaHaversineKm(7.1193, -73.1227, 6.9875, -73.0497)
    assert(dBgaPie !== null && dBgaPie > 15 && dBgaPie < 20, `Distancia BGA-Piedecuesta inesperada: ${dBgaPie}`)
    assert(calcularDistanciaHaversineKm(7.1193, -73.1227, 7.1193, -73.1227) === 0, 'Mismo punto debe ser 0')
    assert(calcularDistanciaHaversineKm(0, 0, 7.1193, -73.1227) === null, '(0,0) debe devolver null')
    assert(calcularDistanciaHaversineKm(NaN, -73.1, 7.1, -73.1) === null, 'NaN debe devolver null')
    assert(calcularDistanciaHaversineKm(95, -73.1, 7.1, -73.1) === null, 'Lat > 90 debe devolver null')

    assert(estimarTiempoMinutos(0) === 0, '0 km -> 0 min')
    assert(estimarTiempoMinutos(-5) === null, 'km < 0 -> null')
    assert(estimarTiempoMinutos(NaN) === null, 'NaN -> null')
    const minPie = estimarTiempoMinutos(dBgaPie!)
    assert(minPie !== null && minPie >= 20 && minPie <= 40, `Tiempo BGA-Piedecuesta inesperado: ${minPie}`)
    return `BGA-FLO=${dBgaFlo}km, BGA-PIE=${dBgaPie}km (~${minPie}min), bordes OK`
  })

  await runTest('5. Escaneo estático global src/**/*.vue: 0 usos de window.prompt / window.confirm', async () => {
    const vues = listarVues(path.resolve(process.cwd(), 'src'))
    const rx = /\b(?:window\.)?(?:prompt|confirm)\s*\(/
    const hallazgos: string[] = []
    for (const full of vues) {
      const rel = path.relative(process.cwd(), full).replace(/\\/g, '/')
      const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (rx.test(line)) hallazgos.push(`${rel}:${idx + 1}`)
      })
    }
    assert(hallazgos.length === 0, `Hallazgos prompt/confirm en src/**/*.vue: ${hallazgos.join(', ')}`)
    return `0 usos de prompt/confirm en ${vues.length} archivos .vue`
  })

  const passed = results.filter(r => r.pass).length
  const failed = results.length - passed
  console.log(`\n=== RESULTADOS SUITE M5C (${passed}/${results.length} PASS) ===`)
  for (const r of results) {
    console.log(`${r.pass ? '✅ PASS' : '❌ FAIL'} | ${r.name} — ${r.pass ? r.detail : r.error}`)
  }
  if (failed > 0) process.exitCode = 1
} finally {
  srv.close()
  try { fs.unlinkSync(tmpDbPath) } catch {}
}
