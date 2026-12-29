import fs from 'fs'
import os from 'os'
import path from 'path'

const realDbPath = path.resolve(process.cwd(), 'data/teleops_vue.db')
if (!fs.existsSync(realDbPath)) {
  console.error('❌ No existe data/teleops_vue.db.')
  process.exit(1)
}

const ts = Date.now()
const tmpDbPath = path.join(os.tmpdir(), `teleops_m5d_test_${ts}.db`)
const tmpUploadsDir = path.join(os.tmpdir(), `teleops_m5d_uploads_${ts}`)
fs.copyFileSync(realDbPath, tmpDbPath)
fs.mkdirSync(tmpUploadsDir, { recursive: true })
fs.writeFileSync(path.join(tmpUploadsDir, 'sample.txt'), 'm5d-upload-test')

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
  const pin = '991122'
  const pinHash = hashPin(pin)
  const adminEmail = 'admin.m5d@ocatics.test'
  const tecEmail = 'tec.m5d@ocatics.test'

  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, pin)
          VALUES (?, 'Admin M5D', 'ADMIN', 'SI', datetime('now'), ?)`,
    args: [adminEmail, pinHash]
  })
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, pin)
          VALUES (?, 'Tecnico M5D', 'TECNICO', 'SI', datetime('now'), ?)`,
    args: [tecEmail, pinHash]
  })

  const loginAdmin = await apiReq('POST', '/api/auth/login', undefined, { identificador: adminEmail, credencial: pin })
  const loginTec = await apiReq('POST', '/api/auth/login', undefined, { identificador: tecEmail, credencial: pin })
  assert(loginAdmin.status === 200 && loginAdmin.data?.token, 'Login ADMIN falló')
  assert(loginTec.status === 200 && loginTec.data?.token, 'Login TECNICO falló')
  const tokAdmin = loginAdmin.data.token as string
  const tokTec = loginTec.data.token as string

  await runTest('1. GET /api/tickets/paginado (page/limit/q/resumen + aislamiento TECNICO)', async () => {
    const r = await apiReq('GET', '/api/tickets/paginado?page=1&limit=2', tokAdmin)
    assert(r.status === 200 && r.data?.ok, `Status inesperado: ${r.status}`)
    assert(Array.isArray(r.data.items) && r.data.items.length <= 2, 'limit=2 no respetado')
    assert(r.data.total >= 5, `Total tickets esperado >=5, llegó ${r.data.total}`)
    assert(r.data.resumen && typeof r.data.resumen.total === 'number', 'Falta resumen KPI')

    const rQ = await apiReq('GET', '/api/tickets/paginado?q=INT-0004', tokAdmin)
    assert(rQ.status === 200 && rQ.data.total >= 1, 'Búsqueda q=INT-0004 sin resultados')

    const rTec = await apiReq('GET', '/api/tickets/paginado?page=1&limit=50', tokTec)
    assert(rTec.status === 200 && rTec.data.total === 0, `Aislamiento TECNICO falló: total=${rTec.data.total}`)
    return `total=${r.data.total}, page1=${r.data.items.length}, q=INT-0004 ok, TECNICO aislado (0)`
  })

  await runTest('2. GET /api/catalogos/:entidad/paginado (clientes 1682, escuelas 1592, q, sin pin, 400)', async () => {
    const rCli = await apiReq('GET', '/api/catalogos/clientes/paginado?page=1&limit=25', tokAdmin)
    assert(rCli.status === 200 && rCli.data.total === 1682 && rCli.data.items.length === 25,
      `Clientes paginado inesperado: total=${rCli.data.total}, len=${rCli.data.items?.length}`)

    const rEsc = await apiReq('GET', '/api/catalogos/escuelas/paginado?page=1&limit=50', tokAdmin)
    assert(rEsc.status === 200 && rEsc.data.total === 1592 && rEsc.data.items.length === 50,
      `Escuelas paginado inesperado: total=${rEsc.data.total}, len=${rEsc.data.items?.length}`)

    const rQ = await apiReq('GET', '/api/catalogos/escuelas/paginado?q=BARBOSA&limit=10', tokAdmin)
    assert(rQ.status === 200 && rQ.data.total > 0 && rQ.data.total < 1592, `Filtro q=BARBOSA inesperado: ${rQ.data.total}`)

    const rUsr = await apiReq('GET', '/api/catalogos/usuarios/paginado?page=1&limit=50', tokAdmin)
    assert(rUsr.status === 200 && Array.isArray(rUsr.data.items) && rUsr.data.items.length > 0, 'Usuarios paginado falló')
    for (const u of rUsr.data.items) {
      assert(!('pin' in u), 'Campo pin expuesto en /api/catalogos/usuarios/paginado')
    }

    const rUsr403 = await apiReq('GET', '/api/catalogos/usuarios/paginado', tokTec)
    assert(rUsr403.status === 403, `Esperado 403 TECNICO en usuarios, llegó ${rUsr403.status}`)

    const r400 = await apiReq('GET', '/api/catalogos/tabla_invalida/paginado', tokAdmin)
    assert(r400.status === 400, `Esperado 400 entidad inválida, llegó ${r400.status}`)

    return `clientes=1682, escuelas=1592, q=BARBOSA(${rQ.data.total}), usuarios sin pin, 403/400 OK`
  })

  await runTest('3. GET /api/admin/salud-bd (ADMIN quickCheck=ok, 403 TECNICO)', async () => {
    const r403 = await apiReq('GET', '/api/admin/salud-bd', tokTec)
    assert(r403.status === 403, `Esperado 403 TECNICO, llegó ${r403.status}`)

    const r = await apiReq('GET', '/api/admin/salud-bd', tokAdmin)
    assert(r.status === 200 && r.data?.ok, `salud-bd falló: ${JSON.stringify(r.data)}`)
    assert(String(r.data.quickCheck).toLowerCase() === 'ok', `quickCheck inesperado: ${r.data.quickCheck}`)
    assert(Array.isArray(r.data.tablas) && r.data.tablas.length >= 20, `Tablas insuficientes: ${r.data.tablas?.length}`)
    assert(r.data.uploadsCount >= 1 && r.data.uploadsBytes > 0, 'uploadsCount/uploadsBytes no detectados')
    return `quickCheck=${r.data.quickCheck}, tablas=${r.data.tablas.length}, dbBytes=${r.data.totalDbBytes}, uploads=${r.data.uploadsCount}`
  })

  await runTest('4. POST /api/admin/cierre-7pm (dryRun sin mutar, ejecución real + CIERRE_JORNADA_7PM, 403)', async () => {
    const r403 = await apiReq('POST', '/api/admin/cierre-7pm', tokTec, { dryRun: true })
    assert(r403.status === 403, `Esperado 403 TECNICO, llegó ${r403.status}`)

    const tk7Id = `OR-7PM-${ts}`
    await db.execute({
      sql: `INSERT INTO tickets (ticket_id, numero_ticket, cliente_nombre, tipo_servicio, actividad, estado, prioridad, zona, fecha_creacion, fecha_programada, puntos)
            VALUES (?, ?, 'Cliente 7PM', 'CLIENTE', 'MANTENIMIENTO', 'Programado', 'Media', 'BARBOSA', '2026-12-01T08:00:00', '2026-12-01', 1)`,
      args: [tk7Id, tk7Id]
    })

    const rDry = await apiReq('POST', '/api/admin/cierre-7pm', tokAdmin, { dryRun: true })
    assert(rDry.status === 200 && rDry.data?.dryRun === true && rDry.data.elegibles >= 1 && rDry.data.procesados === 0,
      `dryRun inesperado: ${JSON.stringify(rDry.data)}`)

    const chkDry = await db.execute({ sql: 'SELECT estado FROM tickets WHERE ticket_id = ?', args: [tk7Id] })
    assert(chkDry.rows[0]?.estado === 'Programado', 'dryRun mutó el estado del ticket')

    const rReal = await apiReq('POST', '/api/admin/cierre-7pm', tokAdmin, { dryRun: false })
    assert(rReal.status === 200 && rReal.data?.dryRun === false && rReal.data.procesados >= 1,
      `cierre-7pm real falló: ${JSON.stringify(rReal.data)}`)

    const chkReal = await db.execute({ sql: 'SELECT estado FROM tickets WHERE ticket_id = ?', args: [tk7Id] })
    assert(chkReal.rows[0]?.estado === 'PENDIENTE_REPROGRAMACION', `Estado final esperado PENDIENTE_REPROGRAMACION, llegó ${chkReal.rows[0]?.estado}`)

    const asig = await db.execute({
      sql: `SELECT * FROM asignaciones WHERE ticket_id = ? AND evento = 'CIERRE_JORNADA_7PM'`,
      args: [tk7Id]
    })
    assert(asig.rows.length >= 1, 'No se insertó asignación CIERRE_JORNADA_7PM')
    return `dryRun=${rDry.data.elegibles} (sin mutar), real=${rReal.data.procesados} -> PENDIENTE_REPROGRAMACION + evento OK`
  })

  await runTest('5. POST /api/admin/archivar (dryRun + archivado real >90d a *_historico + purga notif >60d, 403)', async () => {
    const r403 = await apiReq('POST', '/api/admin/archivar', tokTec, { dryRun: true })
    assert(r403.status === 403, `Esperado 403 TECNICO, llegó ${r403.status}`)

    const oldDate = '2025-01-15T10:00:00'
    const tkOldId = `OR-OLD-${ts}`
    const asigOldId = `ASIG-OLD-${ts}`
    const chgOldId = `CHG-OLD-${ts}`
    const chgFlotaId = `CHG-FLT-${ts}`
    const notifOldId = `NTF-OLD-${ts}`

    await db.execute({
      sql: `INSERT INTO tickets (ticket_id, numero_ticket, cliente_nombre, tipo_servicio, actividad, estado, prioridad, zona, fecha_creacion, fecha_actualizacion, puntos)
            VALUES (?, ?, 'Cliente Antiguo', 'CLIENTE', 'MANTENIMIENTO', 'Cerrado', 'Media', 'BARBOSA', ?, ?, 1)`,
      args: [tkOldId, tkOldId, oldDate, oldDate]
    })
    await db.execute({
      sql: `INSERT INTO asignaciones (asignacion_id, ticket_id, evento, fecha_programada, hora_programada, tecnico_id, tecnico_nombre, estado_visita, observacion, puntos_otorgados, evidencias_url, creado_por, fecha_registro)
            VALUES (?, ?, 'CIERRE', '2025-01-15', '10:00', 'TEC-01', 'Tec 1', 'Cerrado', 'ok', 1, '', 'admin', ?)`,
      args: [asigOldId, tkOldId, oldDate]
    })
    await db.execute({
      sql: `INSERT INTO registro_cambios (cambio_id, fecha, usuario_email, entidad, entidad_id, accion, campo, valor_anterior, valor_nuevo, detalle)
            VALUES (?, ?, 'admin', 'Tickets', ?, 'CIERRE', 'estado', 'Auditar', 'Cerrado', 'old')`,
      args: [chgOldId, oldDate, tkOldId]
    })
    await db.execute({
      sql: `INSERT INTO registro_cambios (cambio_id, fecha, usuario_email, entidad, entidad_id, accion, campo, valor_anterior, valor_nuevo, detalle)
            VALUES (?, ?, 'admin', 'Control_Kilometraje', 'VEH-1', 'EDITAR_JORNADA', 'km', '10', '20', 'old flota')`,
      args: [chgFlotaId, oldDate]
    })
    await db.execute({
      sql: `INSERT INTO notificaciones_log (notif_id, fecha_registro, tipo, ticket_id, destinatarios, estado, detalle)
            VALUES (?, ?, 'ALERTA', ?, 'admin@test', 'ENVIADO', 'old notif')`,
      args: [notifOldId, oldDate, tkOldId]
    })

    const rDry = await apiReq('POST', '/api/admin/archivar', tokAdmin, { dryRun: true, diasLimite: 90, diasNotif: 60 })
    assert(rDry.status === 200 && rDry.data?.dryRun === true && rDry.data.tickets >= 1 && rDry.data.notificacionesPurgadas >= 1,
      `dryRun archivar inesperado: ${JSON.stringify(rDry.data)}`)

    const stillAlive = await db.execute({ sql: 'SELECT ticket_id FROM tickets WHERE ticket_id = ?', args: [tkOldId] })
    assert(stillAlive.rows.length === 1, 'dryRun borró el ticket vivo')

    const rReal = await apiReq('POST', '/api/admin/archivar', tokAdmin, { dryRun: false, diasLimite: 90, diasNotif: 60 })
    assert(rReal.status === 200 && rReal.data?.dryRun === false && rReal.data.tickets >= 1 && rReal.data.asignaciones >= 1 && rReal.data.cambios >= 1 && rReal.data.cambiosFlota >= 1 && rReal.data.notificacionesPurgadas >= 1,
      `archivar real falló: ${JSON.stringify(rReal.data)}`)

    const goneLive = await db.execute({ sql: 'SELECT ticket_id FROM tickets WHERE ticket_id = ?', args: [tkOldId] })
    const inHist = await db.execute({ sql: 'SELECT ticket_id FROM tickets_historico WHERE ticket_id = ?', args: [tkOldId] })
    const asigHist = await db.execute({ sql: 'SELECT asignacion_id FROM asignaciones_historico WHERE asignacion_id = ?', args: [asigOldId] })
    const chgHist = await db.execute({ sql: 'SELECT cambio_id FROM registro_cambios_historico WHERE cambio_id IN (?, ?)', args: [chgOldId, chgFlotaId] })
    const ntfGone = await db.execute({ sql: 'SELECT notif_id FROM notificaciones_log WHERE notif_id = ?', args: [notifOldId] })

    assert(goneLive.rows.length === 0 && inHist.rows.length === 1, 'Ticket no fue movido a tickets_historico')
    assert(asigHist.rows.length === 1, 'Asignación no fue movida a asignaciones_historico')
    assert(chgHist.rows.length === 2, 'Cambios (ticket + flota) no fueron movidos a registro_cambios_historico')
    assert(ntfGone.rows.length === 0, 'Notificación antigua no fue purgada')

    return `archivados: tickets=${rReal.data.tickets}, asig=${rReal.data.asignaciones}, cambios=${rReal.data.cambios} (flota=${rReal.data.cambiosFlota}), notifPurgadas=${rReal.data.notificacionesPurgadas}`
  })

  await runTest('6. POST /api/admin/compactar-bd (ADMIN VACUUM + traza COMPACTAR_BD, 403 TECNICO)', async () => {
    const r403 = await apiReq('POST', '/api/admin/compactar-bd', tokTec)
    assert(r403.status === 403, `Esperado 403 TECNICO, llegó ${r403.status}`)

    const r = await apiReq('POST', '/api/admin/compactar-bd', tokAdmin)
    assert(r.status === 200 && r.data?.ok && r.data.bytesAntes > 0 && r.data.bytesDespues > 0,
      `compactar-bd falló: ${JSON.stringify(r.data)}`)

    const traza = await db.execute(`SELECT * FROM registro_cambios WHERE accion = 'COMPACTAR_BD'`)
    assert(traza.rows.length >= 1, 'No se registró traza COMPACTAR_BD')
    return `antes=${r.data.bytesAntes}B, despues=${r.data.bytesDespues}B, liberados=${r.data.bytesLiberados}B (${r.data.duracionMs}ms)`
  })

  await runTest('7. Escaneo estático global src/**/*.vue: 0 usos de window.prompt / window.confirm', async () => {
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
  console.log(`\n=== RESULTADOS SUITE M5D (${passed}/${results.length} PASS) ===`)
  for (const r of results) {
    console.log(`${r.pass ? '✅ PASS' : '❌ FAIL'} | ${r.name} — ${r.pass ? r.detail : r.error}`)
  }
  if (failed > 0) process.exitCode = 1
} finally {
  srv.close()
  try { fs.unlinkSync(tmpDbPath) } catch {}
  try { fs.rmSync(tmpUploadsDir, { recursive: true, force: true }) } catch {}
}
