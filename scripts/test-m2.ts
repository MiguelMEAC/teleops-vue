import fs from 'fs'
import os from 'os'
import path from 'path'

const realDbPath = path.resolve(process.cwd(), 'data/teleops_vue.db')
if (!fs.existsSync(realDbPath)) {
  console.error('❌ No existe data/teleops_vue.db. Ejecuta primero scripts/import-excel.ts')
  process.exit(1)
}

const tmpDbPath = path.join(os.tmpdir(), `teleops_m2_test_${Date.now()}.db`)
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
  // Sembrar usuarios de prueba aislados en la copia temporal (con PIN hasheado y 1 técnico sin PIN)
  const pinAdmin = '998877'
  const pinRole = '123456'
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m2.admin@oca.test', 'M2 Admin', 'ADMIN', '900001', hashPin(pinAdmin)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m2.prog@oca.test', 'M2 Programacion', 'PROGRAMACION', '900002', hashPin(pinRole)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m2.jefe@oca.test', 'M2 Jefe Soporte', 'JEFE_SOPORTE', '900003', hashPin(pinRole)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'SI', ?, ?)`,
    args: ['m2.sop@oca.test', 'M2 Soporte', 'SOPORTE', '900004', hashPin(pinRole)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, cedula, pin) VALUES (?, ?, ?, 'NO', ?, ?)`,
    args: ['m2.revocado@oca.test', 'M2 Revocado', 'SOPORTE', '900005', hashPin(pinRole)]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO tecnicos (tecnico_id, nombre, cuadrilla, telefono, rol, activo, cedula, email) VALUES (?, ?, ?, ?, 'TECNICO', 1, ?, ?)`,
    args: ['TEC-M2-1', 'TECNICO M2 UNO', 'BARBOSA', '3001112233', '880001', 'm2.tec1@oca.test']
  })
  await db.execute(
    `INSERT OR REPLACE INTO actividades (actividad_id, nombre_actividad, descripcion, valor, horas, tipo_entidad, activo) VALUES ('ACT-M2-RAD', 'MANTENIMIENTO RADIO M2', 'Test', 0.5, 1, 'CLIENTE', 'SI')`
  )
  await db.execute(
    `INSERT OR REPLACE INTO actividades (actividad_id, nombre_actividad, descripcion, valor, horas, tipo_entidad, activo) VALUES ('ACT-M2-INST', 'INSTALACION FTTH M2', 'Test', 1.5, 2, 'CLIENTE', 'SI')`
  )

  let tokAdmin = ''
  let tokProg = ''
  let tokJefe = ''
  let tokSop = ''
  let tokTec = ''

  // 1. Auth, PIN hash, bloqueo 5 intentos, cédula rechazada con PIN, simulación solo ADMIN, logout
  await runTest('1. Auth HMAC, PIN hash, bloqueo 5 intentos, cédula vs PIN y simulación ADMIN', async () => {
    clearAuthStateForTests()

    // Sin token -> 401
    const rUnauth = await apiReq('GET', '/api/tickets')
    assert(rUnauth.status === 401, `Sin token debe ser 401, fue ${rUnauth.status}`)

    // Usuario con PIN: intentar entrar solo con cédula debe rechazarse (401)
    const rCedOnly = await apiReq('POST', '/api/auth/login', undefined, { identificador: '900001' })
    assert(rCedOnly.status === 401, `Cédula sin PIN en usuario con PIN debe ser 401, fue ${rCedOnly.status}`)

    // Bloqueo tras 5 intentos fallidos (429)
    for (let i = 0; i < 5; i++) {
      await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm2.sop@oca.test', credencial: '000000' })
    }
    const rLock = await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm2.sop@oca.test', credencial: pinRole })
    assert(rLock.status === 429, `Tras 5 fallos debe retornar 429, fue ${rLock.status}`)
    clearAuthStateForTests()

    // Usuario revocado -> 403
    const rRev = await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm2.revocado@oca.test', credencial: pinRole })
    assert(rRev.status === 403, `Usuario revocado debe ser 403, fue ${rRev.status}`)

    // Logins válidos
    const rA = await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm2.admin@oca.test', credencial: pinAdmin })
    assert(rA.status === 200 && rA.data.token && !('pin' in rA.data.usuario), 'Login ADMIN válido y sin exponer pin')
    tokAdmin = rA.data.token

    const rP = await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm2.prog@oca.test', credencial: pinRole })
    assert(rP.status === 200, 'Login PROGRAMACION')
    tokProg = rP.data.token

    const rJ = await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm2.jefe@oca.test', credencial: pinRole })
    assert(rJ.status === 200, 'Login JEFE_SOPORTE')
    tokJefe = rJ.data.token

    const rS = await apiReq('POST', '/api/auth/login', undefined, { identificador: 'm2.sop@oca.test', credencial: pinRole })
    assert(rS.status === 200, 'Login SOPORTE')
    tokSop = rS.data.token

    // Técnico sin PIN entra con su cédula
    const rT = await apiReq('POST', '/api/auth/login', undefined, { identificador: '880001' })
    assert(rT.status === 200 && rT.data.usuario.rol === 'TECNICO', 'Login TECNICO por cédula sin PIN')
    tokTec = rT.data.token

    // Simulación de rol: solo ADMIN real
    const rSimSop = await apiReq('POST', '/api/auth/simular-rol', tokSop, { rol: 'ADMIN' })
    assert(rSimSop.status === 403, `SOPORTE simulando rol debe ser 403, fue ${rSimSop.status}`)

    const rSimAdm = await apiReq('POST', '/api/auth/simular-rol', tokAdmin, { rol: 'TECNICO' })
    assert(rSimAdm.status === 200 && rSimAdm.data.usuario.rol === 'TECNICO' && rSimAdm.data.usuario.rolReal === 'ADMIN', 'ADMIN simulando TECNICO')

    // Logout revoca token
    const rOut = await apiReq('POST', '/api/auth/logout', rSimAdm.data.token)
    assert(rOut.status === 200, 'Logout OK')
    const rMeRev = await apiReq('GET', '/api/auth/me', rSimAdm.data.token)
    assert(rMeRev.status === 401, 'Token revocado debe dar 401 en /me')

    // Auditoría solo ADMIN
    const rAudSop = await apiReq('GET', '/api/auditoria', tokSop)
    assert(rAudSop.status === 403, 'GET /api/auditoria SOPORTE -> 403')
    const rAudAdm = await apiReq('GET', '/api/auditoria', tokAdmin)
    assert(rAudAdm.status === 200 && rAudAdm.data.ok, 'GET /api/auditoria ADMIN -> 200')

    return '401/403/429/logout/simular-rol/sin-pin verificados'
  })

  let tkCerradoJefe = ''

  // 2. Flujo feliz (Creado -> Programado -> Visita -> Auditar -> Cerrado por PROGRAMACION y JEFE_SOPORTE + liquidacion_puntos)
  await runTest('2. Flujo feliz + liquidacion_puntos (PROGRAMACION y JEFE_SOPORTE)', async () => {
    const c1 = await apiReq('POST', '/api/tickets', tokSop, {
      tipoTicket: 'CLIENTE', tipoEntidad: 'CLIENTE', entidadId: 'CLI-M2-1',
      cliente_nombre: 'CLIENTE M2 UNO', actividadId: 'ACT-M2-RAD', prioridad: 'Alta', zona: 'BARBOSA'
    })
    assert(c1.status === 200 && c1.data.ticket?.ticket_id, 'Crear ticket 1')
    const tk1 = c1.data.ticket.ticket_id

    const p1 = await apiReq('POST', `/api/tickets/${tk1}/programar`, tokProg, { tecnicoId: 'TEC-M2-1', fecha: '2026-12-21', hora: '09:00' })
    assert(p1.status === 200, 'Programar tk1')

    const cf1 = await apiReq('POST', `/api/tickets/${tk1}/confirmar-visita`, tokSop, { observacion: 'Confirmado' })
    assert(cf1.status === 200, 'Confirmar visita tk1')

    const nv1 = await apiReq('POST', `/api/tickets/${tk1}/novedad-visita`, tokTec, { motivo: 'Acceso lento' })
    assert(nv1.status === 200, 'Novedad visita tk1')

    const ma1 = await apiReq('POST', `/api/tickets/${tk1}/marcar-auditar`, tokTec, { observacionCierre: 'Listo', evidenciasUrl: 'https://drive.google.com/ok1' })
    assert(ma1.status === 200, 'TECNICO marca auditar tk1')

    const ap1 = await apiReq('POST', `/api/tickets/${tk1}/aprobar`, tokProg, { puntos: 0.5, feedback: 'OK Prog' })
    assert(ap1.status === 200 && ap1.data.estado === 'Cerrado', 'PROGRAMACION aprueba tk1')

    // Ticket 2 aprobado por JEFE_SOPORTE (1.5 pts)
    const c2 = await apiReq('POST', '/api/tickets', tokSop, {
      tipoTicket: 'CLIENTE', tipoEntidad: 'CLIENTE', entidadId: 'CLI-M2-2',
      cliente_nombre: 'CLIENTE M2 DOS', actividadId: 'ACT-M2-INST', prioridad: 'Media', zona: 'BARBOSA'
    })
    tkCerradoJefe = c2.data.ticket.ticket_id
    await apiReq('POST', `/api/tickets/${tkCerradoJefe}/programar`, tokProg, { tecnicoId: 'TEC-M2-1', fecha: '2026-12-21', hora: '10:30' })
    await apiReq('POST', `/api/tickets/${tkCerradoJefe}/marcar-auditar`, tokTec, { observacionCierre: 'Instalado', evidenciasUrl: 'https://drive.google.com/ok2' })
    const ap2 = await apiReq('POST', `/api/tickets/${tkCerradoJefe}/aprobar`, tokJefe, { puntos: 1.5, feedback: 'OK Jefe' })
    assert(ap2.status === 200 && ap2.data.estado === 'Cerrado', 'JEFE_SOPORTE aprueba tk2')

    const liq = await db.execute({
      sql: 'SELECT * FROM liquidacion_puntos WHERE ticket_id IN (?, ?)',
      args: [tk1, tkCerradoJefe]
    })
    assert(liq.rows.length === 2, `Deben existir 2 filas en liquidacion_puntos, hay ${liq.rows.length}`)
    const sum = liq.rows.reduce((a, r: any) => a + Number(r.puntos || 0), 0)
    assert(Math.abs(sum - 2.0) < 0.001, `Suma liquidacion_puntos debe ser 2.0, fue ${sum}`)

    return `${tk1}(0.5) + ${tkCerradoJefe}(1.5) = 2.0 pts en liquidacion_puntos`
  })

  // 3. POSPONER / EN_ESPERA + Rechazo DOCUMENTAL (REVISOR_SOPORTE + bloqueo TECNICO) + Rechazo TERRENO
  await runTest('3. POSPONER/EN_ESPERA, rechazo DOCUMENTAL (bloqueo TECNICO) y rechazo TERRENO', async () => {
    const c = await apiReq('POST', '/api/tickets', tokSop, {
      tipoTicket: 'CLIENTE', tipoEntidad: 'CLIENTE', entidadId: 'CLI-M2-3',
      cliente_nombre: 'CLIENTE M2 TRES', actividadId: 'ACT-M2-RAD', prioridad: 'Media'
    })
    const tk = c.data.ticket.ticket_id

    await apiReq('POST', `/api/tickets/${tk}/programar`, tokProg, { tecnicoId: 'TEC-M2-1', fecha: '2026-12-21' })
    const psp = await apiReq('POST', `/api/tickets/${tk}/posponer`, tokProg, { estadoDestino: 'POSPONER', seAsistio: false, motivoPendiente: 'Lluvia' })
    assert(psp.status === 200 && psp.data.estado === 'POSPONER', 'Debe quedar POSPONER')

    await apiReq('POST', `/api/tickets/${tk}/programar`, tokProg, { tecnicoId: 'TEC-M2-1', fecha: '2026-12-21' })
    const esp = await apiReq('POST', `/api/tickets/${tk}/posponer`, tokProg, { estadoDestino: 'EN_ESPERA', seAsistio: true, motivoPendiente: 'Falta llave' })
    assert(esp.status === 200 && esp.data.estado === 'EN_ESPERA', 'Debe quedar EN_ESPERA')

    await apiReq('POST', `/api/tickets/${tk}/programar`, tokProg, { tecnicoId: 'TEC-M2-1', fecha: '2026-12-21' })
    await apiReq('POST', `/api/tickets/${tk}/marcar-auditar`, tokTec, { observacionCierre: 'Culminado' })

    // Rechazo DOCUMENTAL -> REVISOR_SOPORTE
    const rDoc = await apiReq('POST', `/api/tickets/${tk}/rechazar`, tokJefe, { tipoRechazo: 'DOCUMENTAL', motivo: 'Foto borrosa' })
    assert(rDoc.status === 200 && rDoc.data.estado === 'REVISOR_SOPORTE', 'Rechazo DOCUMENTAL -> REVISOR_SOPORTE')

    // TECNICO bloqueado en subsanar (403)
    const rSubTec = await apiReq('POST', `/api/tickets/${tk}/subsanar`, tokTec, { evidenciasUrl: 'https://drive.google.com/x' })
    assert(rSubTec.status === 403, `TECNICO subsanando debe ser 403, fue ${rSubTec.status}`)

    // SOPORTE subsana -> Auditar
    const rSubSop = await apiReq('POST', `/api/tickets/${tk}/subsanar`, tokSop, { observacion: 'Foto nítida', evidenciasUrl: 'https://drive.google.com/nitida' })
    assert(rSubSop.status === 200 && rSubSop.data.estado === 'Auditar', 'SOPORTE subsana -> Auditar')

    // Rechazo TERRENO -> PENDIENTE_REPROGRAMACION
    const rTer = await apiReq('POST', `/api/tickets/${tk}/rechazar`, tokProg, { tipoRechazo: 'TERRENO', motivo: 'Falta sellar caja' })
    assert(rTer.status === 200 && rTer.data.estado === 'PENDIENTE_REPROGRAMACION', 'Rechazo TERRENO -> PENDIENTE_REPROGRAMACION')

    // Notificaciones In-App
    const rNotif = await apiReq('GET', '/api/notificaciones', tokProg)
    assert(rNotif.status === 200 && Array.isArray(rNotif.data.notificaciones), 'GET /api/notificaciones OK')

    return `${tk}: POSPONER -> EN_ESPERA -> REVISOR_SOPORTE (TECNICO 403) -> Auditar -> PENDIENTE_REPROGRAMACION`
  })

  // 4. Cancelación de ticket Cerrado con reverso de puntos a 0 y borrado en liquidacion_puntos
  await runTest('4. Cancelación de ticket Cerrado revierte puntos a 0 y borra liquidacion_puntos', async () => {
    const rCan = await apiReq('POST', `/api/tickets/${tkCerradoJefe}/cancelar`, tokAdmin, { motivo: 'Anulación prueba M2' })
    assert(rCan.status === 200 && rCan.data.estado === 'Cancelado' && rCan.data.puntos_otorgados === 0, 'Cancelado con 0 pts')

    const tkDb = await db.execute({ sql: 'SELECT estado, puntos, puntos_otorgados FROM tickets WHERE ticket_id = ?', args: [tkCerradoJefe] })
    assert(tkDb.rows[0]?.estado === 'Cancelado' && Number(tkDb.rows[0]?.puntos_otorgados) === 0, 'DB ticket en Cancelado y 0 pts')

    const liqDb = await db.execute({ sql: 'SELECT * FROM liquidacion_puntos WHERE ticket_id = ?', args: [tkCerradoJefe] })
    assert(liqDb.rows.length === 0, `Debe eliminar fila de liquidacion_puntos, quedaron ${liqDb.rows.length}`)

    return `${tkCerradoJefe} -> Cancelado, puntos=0, 0 filas en liquidacion_puntos`
  })

  // 5. Bloqueos 403, transiciones inválidas y aislamiento STARLINK
  await runTest('5. Bloqueos 403, transiciones inválidas y aislamiento STARLINK', async () => {
    // STARLINK en CLIENTE -> 400
    const rStar = await apiReq('POST', '/api/tickets', tokSop, {
      tipoTicket: 'CLIENTE', tipoEntidad: 'CLIENTE', entidadId: 'CLI-STAR',
      cliente_nombre: 'CLIENTE STAR', tecnologia: 'STARLINK', actividad: 'MANTENIMIENTO STARLINK'
    })
    assert(rStar.status === 400, `STARLINK en CLIENTE debe ser 400, fue ${rStar.status}`)

    // Crear ticket en Creado y tratar de saltar directo a Cerrado
    const c = await apiReq('POST', '/api/tickets', tokSop, {
      tipoTicket: 'CLIENTE', tipoEntidad: 'CLIENTE', entidadId: 'CLI-M2-INV',
      cliente_nombre: 'CLIENTE INV', actividadId: 'ACT-M2-RAD'
    })
    const tkInv = c.data.ticket.ticket_id

    const rJump = await apiReq('POST', `/api/tickets/${tkInv}/aprobar`, tokAdmin, { puntos: 0.5 })
    assert(rJump.status === 400, `Creado -> Cerrado via /aprobar debe ser 400, fue ${rJump.status}`)

    const rPatchCerr = await apiReq('PATCH', `/api/tickets/${tkInv}`, tokAdmin, { estado: 'Cerrado' })
    assert(rPatchCerr.status === 400, `Creado -> Cerrado via PATCH debe ser 400, fue ${rPatchCerr.status}`)

    // SOPORTE aprobando -> 403
    const rSopAp = await apiReq('POST', `/api/tickets/${tkInv}/aprobar`, tokSop, { puntos: 0.5 })
    assert(rSopAp.status === 403, `SOPORTE aprobando debe ser 403, fue ${rSopAp.status}`)

    // Editar y programar un Cancelado -> 400
    const rEditCan = await apiReq('PATCH', `/api/tickets/${tkCerradoJefe}`, tokAdmin, { prioridad: 'Alta' })
    assert(rEditCan.status === 400, `Editar Cancelado debe ser 400, fue ${rEditCan.status}`)

    const rProgCan = await apiReq('POST', `/api/tickets/${tkCerradoJefe}/programar`, tokProg, { tecnicoId: 'TEC-M2-1', fecha: '2026-12-21' })
    assert(rProgCan.status === 400, `Programar Cancelado debe ser 400, fue ${rProgCan.status}`)

    return '6/6 bloqueos (STARLINK, Creado->Cerrado x2, SOPORTE 403, Cancelado inmutable x2) OK'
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
console.log(JSON.stringify({ passed, failed, tmpCleaned: !fs.existsSync(tmpDbPath), results }, null, 2))
if (failed > 0) process.exit(1)
