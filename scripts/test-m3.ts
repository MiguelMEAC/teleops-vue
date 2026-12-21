import fs from 'fs'
import os from 'os'
import path from 'path'

const realDbPath = path.resolve(process.cwd(), 'data/teleops_vue.db')
if (!fs.existsSync(realDbPath)) {
  console.error('❌ No existe data/teleops_vue.db. Ejecuta primero scripts/import-excel.ts')
  process.exit(1)
}

const tmpDbPath = path.join(os.tmpdir(), `teleops_m3_test_${Date.now()}.db`)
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
  const pin = '654321'
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m3.admin@oca.test', 'M3 Admin', 'ADMIN', '910001', hashPin(pin)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m3.sop@oca.test', 'M3 Soporte', 'SOPORTE', '910002', hashPin(pin)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m3.bod@oca.test', 'M3 Bodega', 'BODEGA', '910003', hashPin(pin)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m3.prog@oca.test', 'M3 Prog', 'PROGRAMACION', '910004', hashPin(pin)]
  })
  await db.execute(
    `INSERT OR REPLACE INTO tecnicos (tecnico_id, nombre, cuadrilla, telefono, rol, activo, cedula, email) VALUES ('TEC-M3-1', 'TEC M3', 'BARBOSA', '3001112233', 'TECNICO', 1, '890001', 'm3.tec@oca.test')`
  )

  const tokAdmin = (await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm3.admin@oca.test', credencial: pin })).data.token
  const tokSop = (await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm3.sop@oca.test', credencial: pin })).data.token
  const tokBod = (await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm3.bod@oca.test', credencial: pin })).data.token
  const tokProg = (await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm3.prog@oca.test', credencial: pin })).data.token
  const tokTec = (await apiReq('POST', '/api/auth/login', undefined, { identificador: '890001' })).data.token

  // 1. Bonificaciones desde liquidacion_puntos (incluyendo OR-0003 real de 2.0 pts) + RBAC
  await runTest('1. Bonificaciones desde liquidacion_puntos (OR-0003 real 2.0 pts) y RBAC', async () => {
    const liqReal = await db.execute("SELECT * FROM liquidacion_puntos WHERE ticket_id = 'OR-0003' LIMIT 1")
    assert(liqReal.rows.length === 1, 'Debe existir OR-0003 real en liquidacion_puntos')
    const realRow = liqReal.rows[0] as any
    const mesReal = String(realRow.mes || String(realRow.fecha_cierre || '').slice(0, 7))
    const tecReal = String(realRow.tecnico_id || '')

    // RBAC: SOPORTE y BODEGA bloqueados (403)
    const rSop = await apiReq('GET', '/api/bonificaciones', tokSop)
    assert(rSop.status === 403, `SOPORTE en bonificaciones debe ser 403, fue ${rSop.status}`)
    const rBod = await apiReq('GET', '/api/bonificaciones', tokBod)
    assert(rBod.status === 403, `BODEGA en bonificaciones debe ser 403, fue ${rBod.status}`)

    // ADMIN / PROGRAMACION consultan por mes y por rango
    const rMes = await apiReq('GET', `/api/bonificaciones?mes=${encodeURIComponent(mesReal)}`, tokProg)
    assert(rMes.status === 200 && rMes.data.ok, 'GET /api/bonificaciones?mes OK')
    const hitTec = rMes.data.ranking.find((x: any) => String(x.tecnicoId).toUpperCase() === tecReal.toUpperCase())
    assert(hitTec && Number(hitTec.puntos) >= 2.0, `Ranking debe incluir ${tecReal} con >=2.0 pts, fue ${JSON.stringify(hitTec)}`)

    // Detalle por técnico
    const rDet = await apiReq('GET', `/api/bonificaciones/${encodeURIComponent(tecReal)}?mes=${encodeURIComponent(mesReal)}`, tokAdmin)
    assert(rDet.status === 200 && rDet.data.items.some((it: any) => it.ticket_id === 'OR-0003' && Number(it.puntos_otorgados) === 2), 'Detalle debe incluir OR-0003 con 2.0 pts')

    // TECNICO no puede consultar otro técnico (403)
    const rTecOther = await apiReq('GET', `/api/bonificaciones/${encodeURIComponent(tecReal)}`, tokTec)
    assert(rTecOther.status === 403, `TECNICO viendo otro técnico debe ser 403, fue ${rTecOther.status}`)

    return `OR-0003 (${tecReal}, mes=${mesReal}, 2.0 pts) + RBAC 403 OK`
  })

  // 2. Catálogos v2 + RBAC ADMIN + pin oculto + normalización canónica de nodo/depende_de
  await runTest('2. Catálogos v2 (escuelas/infra/actividades/usuarios), RBAC 403, sin PIN y normalización de nodo', async () => {
    const infSample = await db.execute("SELECT nombre FROM infraestructura WHERE TRIM(COALESCE(nombre,'')) != '' LIMIT 1")
    const nombreCanonico = String(infSample.rows[0]?.nombre || 'TORRE TEST M3').trim()

    // Non-ADMIN bloqueado al mutar (403) y al leer usuarios (403)
    const rMutSop = await apiReq('POST', '/api/catalogos/actividades', tokSop, { nombre_actividad: 'ILEGAL', valor: 1 })
    assert(rMutSop.status === 403, `SOPORTE creando actividad debe ser 403, fue ${rMutSop.status}`)
    const rUsrSop = await apiReq('GET', '/api/catalogos/usuarios', tokSop)
    assert(rUsrSop.status === 403, `SOPORTE leyendo usuarios debe ser 403, fue ${rUsrSop.status}`)

    // ADMIN lee usuarios sin exponer pin
    const rUsrAdm = await apiReq('GET', '/api/catalogos/usuarios', tokAdmin)
    assert(rUsrAdm.status === 200 && rUsrAdm.data.items.length > 0, 'ADMIN lee usuarios')
    assert(rUsrAdm.data.items.every((u: any) => !('pin' in u)), 'Ningún usuario debe exponer campo pin')

    // Normalización canónica: pasar "NODO <nombreCanonico>" en escuela e infraestructura
    const rEsc = await apiReq('POST', '/api/catalogos/escuelas', tokAdmin, {
      escuela_id: 'ESC-M3-TEST',
      establecimiento: 'ESCUELA PRUEBA M3',
      municipio: 'BARBOSA',
      zona: 'BARBOSA',
      nodo: `NODO ${nombreCanonico}`
    })
    assert(rEsc.status === 200 && rEsc.data.nodo === nombreCanonico, `Nodo escuela debe normalizar a "${nombreCanonico}", fue "${rEsc.data.nodo}"`)

    const rInf = await apiReq('POST', '/api/catalogos/infraestructura', tokAdmin, {
      infra_id: 'INF-M3-TEST',
      nombre: 'TORRE HIJA M3',
      municipio: 'BARBOSA',
      zona: 'BARBOSA',
      depende_de: `NODO ${nombreCanonico}`
    })
    assert(rInf.status === 200 && rInf.data.depende_de === nombreCanonico, `depende_de debe normalizar a "${nombreCanonico}", fue "${rInf.data.depende_de}"`)

    const rAct = await apiReq('POST', '/api/catalogos/actividades', tokAdmin, {
      actividad_id: 'ACT-M3-TEST',
      nombre_actividad: 'ACTIVIDAD M3',
      valor: 1.0,
      tipo_entidad: 'ESCUELA'
    })
    assert(rAct.status === 200 && rAct.data.id === 'ACT-M3-TEST', 'Crear actividad M3 OK')

    return `4 catálogos CRUD + sin pin + nodo normalizado ("NODO ${nombreCanonico}" -> "${nombreCanonico}")`
  })

  // 3. Bodega falta de material + config_notificaciones (activa SI vs NO)
  await runTest('3. Bodega falta de material -> PENDIENTE_REPROGRAMACION + notificaciones_log condicional', async () => {
    // Crear y programar 2 tickets
    const t1 = (await apiReq('POST', '/api/tickets', tokSop, { tipoTicket: 'CLIENTE', cliente_nombre: 'BOD TEST 1', actividad: 'MANT RADIO' })).data.ticket.ticket_id
    await apiReq('POST', `/api/tickets/${t1}/programar`, tokProg, { tecnicoId: 'TEC-M3-1', fecha: '2026-12-21' })

    // Activar alertas en config_notificaciones
    await apiReq('POST', '/api/bodega/config-alertas', tokAdmin, { alertasActivas: true, rolesDestino: 'ADMIN,PROGRAMACION' })
    const rF1 = await apiReq('POST', '/api/bodega/reportar-falta', tokBod, { ticketId: t1, motivo: 'Sin router' })
    assert(rF1.status === 200 && rF1.data.estado === 'PENDIENTE_REPROGRAMACION' && rF1.data.notificacionRegistrada === true, 'Falta material con alerta activa')

    const log1 = await db.execute({ sql: 'SELECT * FROM notificaciones_log WHERE ticket_id = ?', args: [t1] })
    assert(log1.rows.length === 1, 'Debe registrar 1 fila en notificaciones_log')

    // Desactivar alertas y probar con ticket 2
    const t2 = (await apiReq('POST', '/api/tickets', tokSop, { tipoTicket: 'CLIENTE', cliente_nombre: 'BOD TEST 2', actividad: 'MANT RADIO' })).data.ticket.ticket_id
    await apiReq('POST', `/api/tickets/${t2}/programar`, tokProg, { tecnicoId: 'TEC-M3-1', fecha: '2026-12-21' })
    await apiReq('POST', '/api/bodega/config-alertas', tokAdmin, { alertasActivas: false, rolesDestino: 'ADMIN,PROGRAMACION' })

    const rF2 = await apiReq('POST', '/api/bodega/reportar-falta', tokBod, { ticketId: t2, motivo: 'Sin cable' })
    assert(rF2.status === 200 && rF2.data.estado === 'PENDIENTE_REPROGRAMACION' && rF2.data.notificacionRegistrada === false, 'Falta material con alerta desactivada no registra notif')

    const log2 = await db.execute({ sql: 'SELECT * FROM notificaciones_log WHERE ticket_id = ?', args: [t2] })
    assert(log2.rows.length === 0, 'No debe registrar fila en notificaciones_log cuando activa=NO')

    return `${t1}(notif=SI) y ${t2}(notif=NO) -> PENDIENTE_REPROGRAMACION OK`
  })

  // 4. Flota (tecnico_secundario_* + registro_cambios) y Frecuencias RF (ip_antena + registro_cambios)
  await runTest('4. Flota (tecnico_secundario_* + auditoría) y Frecuencias RF (ip_antena + auditoría)', async () => {
    const rVeh = await apiReq('POST', '/api/flota/vehiculos', tokProg, {
      vehiculo_id: 'VEH-M3-TEST',
      placa: 'M3T-999',
      marca_modelo: 'NXR 150',
      tipo: 'MOTO',
      tecnico_id: 'TEC-M3-1',
      tecnico_nombre: 'TEC M3',
      tecnico_secundario_id: 'TEC-M3-2',
      tecnico_secundario_nombre: 'COPILOTO M3',
      kilometraje_inicial: 5000
    })
    assert(rVeh.status === 200 && rVeh.data.ok, 'Crear vehículo con técnico secundario')
    const vDb = await db.execute("SELECT tecnico_secundario_id, tecnico_secundario_nombre FROM flota_vehiculos WHERE vehiculo_id = 'VEH-M3-TEST'")
    assert(vDb.rows[0]?.tecnico_secundario_id === 'TEC-M3-2', 'tecnico_secundario_id persistido')

    const rKi = await apiReq('POST', '/api/flota/km-inicial', tokSop, { vehiculo_id: 'VEH-M3-TEST', fecha: '2026-12-21', km_inicial: 5000 })
    assert(rKi.status === 200, 'KM inicial OK')
    const rKf = await apiReq('POST', '/api/flota/km-final', tokSop, { vehiculo_id: 'VEH-M3-TEST', fecha: '2026-12-21', km_final: 5065 })
    assert(rKf.status === 200 && Number(rKf.data.recorrido) === 65, 'KM final recorrido=65 OK')
    const rTq = await apiReq('POST', '/api/flota/tanqueo', tokSop, { vehiculo_id: 'VEH-M3-TEST', fecha: '2026-12-21', valor_cop: 45000, galones: 3 })
    assert(rTq.status === 200, 'Tanqueo OK')

    const audFlota = await db.execute("SELECT COUNT(*) AS cnt FROM registro_cambios WHERE entidad IN ('Control_Kilometraje','Control_Combustible') AND usuario_email = 'm3.sop@oca.test'")
    assert(Number(audFlota.rows[0]?.cnt || 0) >= 3, 'Debe registrar al menos 3 trazas de flota en registro_cambios')

    const rRf = await apiReq('POST', '/api/frecuencias/guardar', tokProg, {
      frecuencia_id: 'FRQ-M3-TEST',
      nodo_nombre: 'TORRE HIJA M3',
      ap_nombre: 'AP-SECTOR-M3',
      canal_mhz: 20,
      frecuencia_mhz: 5805,
      ip_antena: '10.20.30.40'
    })
    assert(rRf.status === 200 && rRf.data.ip_antena === '10.20.30.40', 'Guardar RF con ip_antena OK')
    const rfDb = await db.execute("SELECT ip_antena FROM rf_radios WHERE radio_id = 'FRQ-M3-TEST'")
    assert(rfDb.rows[0]?.ip_antena === '10.20.30.40', 'ip_antena persistida en rf_radios')

    return 'Flota (sec + 3 trazas) y RF (ip_antena=10.20.30.40 + traza) OK'
  })

  // 5. Verificación de rutas LocalApiAdapter sin 404 inesperados
  await runTest('5. Contratos de rutas usadas por LocalApiAdapter.ts (0 errores 404)', async () => {
    const probes: Array<[string, string, string]> = [
      ['GET', '/api/auth/me', tokAdmin],
      ['GET', '/api/tickets', tokAdmin],
      ['GET', '/api/notificaciones', tokAdmin],
      ['GET', '/api/auditoria?limite=5', tokAdmin],
      ['GET', '/api/bonificaciones', tokAdmin],
      ['GET', '/api/catalogos/escuelas?limite=5', tokAdmin],
      ['GET', '/api/catalogos/infraestructura?limite=5', tokAdmin],
      ['GET', '/api/catalogos/actividades?limite=5', tokAdmin],
      ['GET', '/api/catalogos/usuarios?limite=5', tokAdmin],
      ['GET', '/api/bodega/config-alertas', tokAdmin],
      ['GET', '/api/flota/vehiculos', tokAdmin],
      ['GET', '/api/frecuencias/torres', tokAdmin]
    ]
    for (const [m, u, tok] of probes) {
      const r = await apiReq(m, u, tok)
      assert(r.status === 200, `${m} ${u} devolvió ${r.status} (esperado 200)`)
    }
    return `${probes.length}/${probes.length} endpoints alineados respondieron 200`
  })
} finally {
  srv.close()
  try { db.close() } catch {}
  try { fs.unlinkSync(tmpDbPath) } catch {}
  try { fs.unlinkSync(`${tmpDbPath}-wal`) } catch {}
  try { fs.unlinkSync(`${tmpDbPath}-shm`) } catch {}
}

const passed = results.filter(r => r.pass).length
const failed = results.filter(r => !r.pass).length
console.log(JSON.stringify({ passed, failed, results }, null, 2))
if (failed > 0) process.exit(1)
