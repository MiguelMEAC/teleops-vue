import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { Router } from 'express'
import { db } from './db'
import { requireAuth, requireRole, type AuthenticatedRequest } from './auth'
import { registrarCambioAudit, ahoraBogotaIso, hoyBogotaYmd, type SqlExecutor } from './workflow'
import { getUploadsDir } from './evidencias'

export const mantenimientoRouter = Router()

const TABLAS_BD = [
  'tecnicos',
  'clientes',
  'tickets',
  'bodega_materiales',
  'despachos_materiales',
  'rf_nodos',
  'rf_radios',
  'flota_vehiculos',
  'flota_jornadas',
  'flota_tanqueadas',
  'config_bodega',
  'usuarios',
  'escuelas',
  'infraestructura',
  'actividades',
  'asignaciones',
  'registro_cambios',
  'liquidacion_puntos',
  'notificaciones_log',
  'config_notificaciones',
  'tickets_historico',
  'asignaciones_historico',
  'registro_cambios_historico'
] as const

const BATCH_SQL_IDS = 200
let compactandoEnCurso = false
let schedulerTimer: ReturnType<typeof setInterval> | null = null
let ultimaEjecucionBogotaYmd = ''

function getDbPath(): string {
  const dataDir = path.resolve(process.cwd(), 'data')
  return process.env.TELEOPS_DB_PATH
    ? path.resolve(process.env.TELEOPS_DB_PATH)
    : path.join(dataDir, 'teleops_vue.db')
}

function safeStatSize(filePath: string): number {
  try {
    const st = fs.statSync(filePath)
    return st.isFile() ? st.size : 0
  } catch {
    return 0
  }
}

function getDbSizes(): {
  dbPath: string
  dbBytes: number
  walBytes: number
  shmBytes: number
  totalDbBytes: number
} {
  const dbPath = getDbPath()
  const dbBytes = safeStatSize(dbPath)
  const walBytes = safeStatSize(`${dbPath}-wal`)
  const shmBytes = safeStatSize(`${dbPath}-shm`)
  return {
    dbPath,
    dbBytes,
    walBytes,
    shmBytes,
    totalDbBytes: dbBytes + walBytes + shmBytes
  }
}

function contarArchivosDir(dir: string): { count: number; bytes: number } {
  if (!fs.existsSync(dir)) return { count: 0, bytes: 0 }
  let count = 0
  let bytes = 0
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      const sub = contarArchivosDir(full)
      count += sub.count
      bytes += sub.bytes
    } else if (entry.isFile()) {
      count++
      bytes += safeStatSize(full)
    }
  }
  return { count, bytes }
}

function normalizarFechaYmd(raw: unknown): string {
  const s = String(raw || '').trim()
  if (!s) return ''
  const iso = s.match(/^(\d{4}-\d{2}-\d{2})/)
  if (iso) return iso[1]
  const latam = s.match(/^(\d{2})\/(\d{2})\/(\d{4})/)
  if (latam) return `${latam[3]}-${latam[2]}-${latam[1]}`
  return ''
}

function parseFechaMs(raw: unknown): number | null {
  const s = String(raw || '').trim()
  if (!s) return null
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    const ts = Date.parse(`${s}T00:00:00-05:00`)
    return Number.isFinite(ts) ? ts : null
  }
  if (/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}(:\d{2})?$/.test(s)) {
    const norm = s.length === 16 ? `${s}:00` : s
    const ts = Date.parse(`${norm.replace(' ', 'T')}-05:00`)
    return Number.isFinite(ts) ? ts : null
  }
  const latam = s.match(/^(\d{2})\/(\d{2})\/(\d{4})(?:[ T](\d{2}:\d{2}(?::\d{2})?))?/)
  if (latam) {
    const hora = latam[4] ? (latam[4].length === 5 ? `${latam[4]}:00` : latam[4]) : '00:00:00'
    const ts = Date.parse(`${latam[3]}-${latam[2]}-${latam[1]}T${hora}-05:00`)
    return Number.isFinite(ts) ? ts : null
  }
  const ts = Date.parse(s)
  return Number.isFinite(ts) ? ts : null
}

function esAntiguoDias(rawFecha: unknown, dias: number, ahoraMs: number): boolean {
  const ts = parseFechaMs(rawFecha)
  if (ts === null) return false
  return ahoraMs - ts >= dias * 86_400_000
}

interface ElegiblesArchivadoData {
  ticketIds: string[]
  asignacionIds: string[]
  cambioTicketIds: string[]
  cambioFlotaIds: string[]
  notifIds: string[]
}

async function calcularElegiblesArchivado(diasLimite: number, diasNotif: number): Promise<ElegiblesArchivadoData> {
  const ahoraMs = Date.now()
  const tkRes = await db.execute(
    `SELECT ticket_id, fecha_actualizacion, fecha_creacion
     FROM tickets
     WHERE UPPER(TRIM(COALESCE(estado, ''))) IN ('CERRADO', 'CANCELADO')`
  )
  const ticketIds: string[] = []
  for (const row of tkRes.rows as Array<Record<string, any>>) {
    const refFecha = String(row.fecha_actualizacion || '').trim() || String(row.fecha_creacion || '').trim()
    if (esAntiguoDias(refFecha, diasLimite, ahoraMs)) {
      const id = String(row.ticket_id || '').trim()
      if (id) ticketIds.push(id)
    }
  }

  const ticketSet = new Set(ticketIds)
  const asignacionIds: string[] = []
  if (ticketIds.length > 0) {
    const asigRes = await db.execute('SELECT asignacion_id, ticket_id FROM asignaciones')
    for (const row of asigRes.rows as Array<Record<string, any>>) {
      const tkId = String(row.ticket_id || '').trim()
      const asigId = String(row.asignacion_id || '').trim()
      if (asigId && ticketSet.has(tkId)) {
        asignacionIds.push(asigId)
      }
    }
  }

  const cambiosRes = await db.execute('SELECT cambio_id, fecha, entidad, entidad_id FROM registro_cambios')
  const cambioTicketIds: string[] = []
  const cambioFlotaIds: string[] = []
  const vistoCambio = new Set<string>()
  for (const row of cambiosRes.rows as Array<Record<string, any>>) {
    const cid = String(row.cambio_id || '').trim()
    if (!cid || vistoCambio.has(cid)) continue
    const ent = String(row.entidad || '').trim().toUpperCase()
    const entId = String(row.entidad_id || '').trim()
    if ((ent === 'TICKETS' || ent === 'TICKET') && ticketSet.has(entId)) {
      vistoCambio.add(cid)
      cambioTicketIds.push(cid)
    } else if (
      (ent === 'CONTROL_KILOMETRAJE' || ent === 'CONTROL_COMBUSTIBLE') &&
      esAntiguoDias(row.fecha, diasLimite, ahoraMs)
    ) {
      vistoCambio.add(cid)
      cambioFlotaIds.push(cid)
    }
  }

  const notifRes = await db.execute('SELECT notif_id, fecha_registro FROM notificaciones_log')
  const notifIds: string[] = []
  for (const row of notifRes.rows as Array<Record<string, any>>) {
    const nid = String(row.notif_id || '').trim()
    if (nid && esAntiguoDias(row.fecha_registro, diasNotif, ahoraMs)) {
      notifIds.push(nid)
    }
  }

  return { ticketIds, asignacionIds, cambioTicketIds, cambioFlotaIds, notifIds }
}

async function obtenerColumnasComunes(tablaOrigen: string, tablaDestino: string): Promise<string[]> {
  const [rOrig, rDest] = await Promise.all([
    db.execute(`PRAGMA table_info(${tablaOrigen})`),
    db.execute(`PRAGMA table_info(${tablaDestino})`)
  ])
  const origSet = new Set((rOrig.rows as Array<Record<string, any>>).map(r => String(r.name)))
  return (rDest.rows as Array<Record<string, any>>)
    .map(r => String(r.name))
    .filter(name => origSet.has(name))
}

async function moverFilasHistorico(
  exec: SqlExecutor,
  tablaOrigen: string,
  tablaDestino: string,
  pkCol: string,
  ids: string[],
  colsComunes: string[]
): Promise<void> {
  if (!ids.length || !colsComunes.length) return
  const colsSql = colsComunes.join(', ')
  for (let i = 0; i < ids.length; i += BATCH_SQL_IDS) {
    const batch = ids.slice(i, i + BATCH_SQL_IDS)
    const ph = batch.map(() => '?').join(', ')
    await exec.execute({
      sql: `INSERT OR IGNORE INTO ${tablaDestino} (${colsSql}) SELECT ${colsSql} FROM ${tablaOrigen} WHERE ${pkCol} IN (${ph})`,
      args: batch
    })
    await exec.execute({
      sql: `DELETE FROM ${tablaOrigen} WHERE ${pkCol} IN (${ph})`,
      args: batch
    })
  }
}

async function borrarPorIds(exec: SqlExecutor, tabla: string, pkCol: string, ids: string[]): Promise<void> {
  if (!ids.length) return
  for (let i = 0; i < ids.length; i += BATCH_SQL_IDS) {
    const batch = ids.slice(i, i + BATCH_SQL_IDS)
    const ph = batch.map(() => '?').join(', ')
    await exec.execute({
      sql: `DELETE FROM ${tabla} WHERE ${pkCol} IN (${ph})`,
      args: batch
    })
  }
}

export interface TicketCierre7PmItem {
  ticket_id: string
  numero_ticket: string
  estado_anterior: string
  fecha_programada: string
  tecnico_id: string
  tecnico_nombre: string
}

export async function ejecutarCierre7PM(opts: {
  dryRun?: boolean
  soloAnteriores?: boolean
  usuarioEmail: string
}): Promise<{
  ok: true
  dryRun: boolean
  hoyBogota: string
  elegibles: number
  procesados: number
  tickets: TicketCierre7PmItem[]
}> {
  const dryRun = Boolean(opts.dryRun)
  const soloAnteriores = Boolean(opts.soloAnteriores)
  const hoyBogota = hoyBogotaYmd()

  const tkRes = await db.execute(
    `SELECT ticket_id, numero_ticket, estado, fecha_programada, tecnico_id, tecnico_nombre
     FROM tickets
     WHERE UPPER(TRIM(COALESCE(estado, ''))) = 'PROGRAMADO'`
  )
  const candidatos = tkRes.rows as Array<Record<string, any>>
  const ultimaFechaPorTicket = new Map<string, string>()

  if (candidatos.length > 0) {
    const ids = candidatos.map(t => String(t.ticket_id || '')).filter(Boolean)
    for (let i = 0; i < ids.length; i += BATCH_SQL_IDS) {
      const batch = ids.slice(i, i + BATCH_SQL_IDS)
      const ph = batch.map(() => '?').join(', ')
      const asigRes = await db.execute({
        sql: `SELECT ticket_id, fecha_programada
              FROM asignaciones
              WHERE ticket_id IN (${ph})
              ORDER BY fecha_registro DESC, rowid DESC`,
        args: batch
      })
      for (const a of asigRes.rows as Array<Record<string, any>>) {
        const tkId = String(a.ticket_id || '')
        if (!tkId || ultimaFechaPorTicket.has(tkId)) continue
        const ymd = normalizarFechaYmd(a.fecha_programada)
        if (ymd) ultimaFechaPorTicket.set(tkId, ymd)
      }
    }
  }

  const lista: TicketCierre7PmItem[] = []
  for (const tk of candidatos) {
    const tkId = String(tk.ticket_id || '')
    const fProg = ultimaFechaPorTicket.get(tkId) || normalizarFechaYmd(tk.fecha_programada)
    if (!fProg) continue
    const cumple = soloAnteriores ? fProg < hoyBogota : fProg <= hoyBogota
    if (!cumple) continue
    lista.push({
      ticket_id: tkId,
      numero_ticket: String(tk.numero_ticket || tkId),
      estado_anterior: String(tk.estado || 'Programado'),
      fecha_programada: fProg,
      tecnico_id: String(tk.tecnico_id || ''),
      tecnico_nombre: String(tk.tecnico_nombre || '')
    })
  }

  if (dryRun) {
    return {
      ok: true,
      dryRun: true,
      hoyBogota,
      elegibles: lista.length,
      procesados: 0,
      tickets: lista
    }
  }

  if (lista.length > 0) {
    const ahora = ahoraBogotaIso()
    const batchTs = Date.now()
    const tx = await db.transaction('write')
    try {
      for (let i = 0; i < lista.length; i++) {
        const item = lista[i]
        const suffix = `${batchTs}-${i}-${crypto.randomBytes(3).toString('hex')}`
        await tx.execute({
          sql: `UPDATE tickets
                SET estado = 'PENDIENTE_REPROGRAMACION',
                    actualizado_por = ?,
                    fecha_actualizacion = ?
                WHERE ticket_id = ?`,
          args: [opts.usuarioEmail, ahora, item.ticket_id]
        })
        await tx.execute({
          sql: `INSERT INTO asignaciones (
                  asignacion_id, ticket_id, evento, fecha_programada, hora_programada,
                  tecnico_id, tecnico_nombre, estado_visita, observacion, puntos_otorgados,
                  evidencias_url, creado_por, fecha_registro
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            `ASG-${suffix}`,
            item.ticket_id,
            'CIERRE_JORNADA_7PM',
            item.fecha_programada,
            '19:00',
            item.tecnico_id,
            item.tecnico_nombre,
            'PENDIENTE_REPROGRAMACION',
            `Cierre automático jornada 7PM (${hoyBogota})`,
            0,
            '',
            opts.usuarioEmail,
            ahora
          ]
        })
        await tx.execute({
          sql: `INSERT INTO registro_cambios (
                  cambio_id, fecha, usuario_email, entidad, entidad_id, accion,
                  campo, valor_anterior, valor_nuevo, detalle
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
          args: [
            `AUD-${suffix}`,
            ahora,
            opts.usuarioEmail,
            'Tickets',
            item.ticket_id,
            'CIERRE_JORNADA_7PM',
            'estado',
            'Programado',
            'PENDIENTE_REPROGRAMACION',
            `FechaProgramada=${item.fecha_programada}; HoyBogota=${hoyBogota}`
          ]
        })
      }
      await tx.commit()
    } catch (err) {
      await tx.rollback()
      throw err
    }
  }

  return {
    ok: true,
    dryRun: false,
    hoyBogota,
    elegibles: lista.length,
    procesados: lista.length,
    tickets: lista
  }
}

// =========================================================================
// 1. GET /api/admin/salud-bd
// =========================================================================
mantenimientoRouter.get(
  '/api/admin/salud-bd',
  requireAuth,
  requireRole(['ADMIN']),
  async (_req: AuthenticatedRequest, res) => {
    try {
      const tablas: Array<{ tabla: string; filas: number; historica: boolean }> = []
      for (const tabla of TABLAS_BD) {
        const r = await db.execute(`SELECT COUNT(*) AS cnt FROM ${tabla}`)
        tablas.push({
          tabla,
          filas: Number((r.rows[0] as any)?.cnt ?? 0),
          historica: tabla.endsWith('_historico')
        })
      }

      const qcRes = await db.execute('PRAGMA quick_check')
      const qcVals = (qcRes.rows || [])
        .map(row => String(Object.values(row as Record<string, any>)[0] ?? '').trim())
        .filter(Boolean)
      const quickCheck = qcVals.length ? qcVals.join('; ') : 'ok'

      const sizes = getDbSizes()
      const uploads = contarArchivosDir(getUploadsDir())
      const elegibles = await calcularElegiblesArchivado(90, 60)

      return res.json({
        ok: true,
        fecha: ahoraBogotaIso(),
        dbPath: sizes.dbPath,
        dbBytes: sizes.dbBytes,
        walBytes: sizes.walBytes,
        shmBytes: sizes.shmBytes,
        totalDbBytes: sizes.totalDbBytes,
        quickCheck,
        uploadsCount: uploads.count,
        uploadsBytes: uploads.bytes,
        tablas,
        elegiblesArchivado: {
          tickets: elegibles.ticketIds.length,
          asignaciones: elegibles.asignacionIds.length,
          cambios: elegibles.cambioTicketIds.length + elegibles.cambioFlotaIds.length,
          notificacionesPurgar: elegibles.notifIds.length
        }
      })
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// =========================================================================
// 2. POST /api/admin/cierre-7pm
// =========================================================================
mantenimientoRouter.post(
  '/api/admin/cierre-7pm',
  requireAuth,
  requireRole(['ADMIN']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const dryRun = Boolean(req.body?.dryRun ?? false)
      const soloAnteriores = Boolean(req.body?.soloAnteriores ?? false)
      const resultado = await ejecutarCierre7PM({
        dryRun,
        soloAnteriores,
        usuarioEmail: req.user!.email
      })
      return res.json(resultado)
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// =========================================================================
// 3. POST /api/admin/archivar
// =========================================================================
mantenimientoRouter.post(
  '/api/admin/archivar',
  requireAuth,
  requireRole(['ADMIN']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const dryRun = Boolean(req.body?.dryRun ?? false)
      const diasLimite = Number(req.body?.diasLimite ?? 90)
      const diasNotif = Number(req.body?.diasNotif ?? 60)

      if (
        !Number.isInteger(diasLimite) ||
        diasLimite < 1 ||
        !Number.isInteger(diasNotif) ||
        diasNotif < 1
      ) {
        return res.status(400).json({
          ok: false,
          error: 'diasLimite y diasNotif deben ser enteros positivos (>= 1).'
        })
      }

      const elegibles = await calcularElegiblesArchivado(diasLimite, diasNotif)

      if (!dryRun) {
        const [colsTk, colsAsig, colsCambios] = await Promise.all([
          obtenerColumnasComunes('tickets', 'tickets_historico'),
          obtenerColumnasComunes('asignaciones', 'asignaciones_historico'),
          obtenerColumnasComunes('registro_cambios', 'registro_cambios_historico')
        ])
        const allCambioIds = [...elegibles.cambioTicketIds, ...elegibles.cambioFlotaIds]

        const tx = await db.transaction('write')
        try {
          await moverFilasHistorico(tx, 'asignaciones', 'asignaciones_historico', 'asignacion_id', elegibles.asignacionIds, colsAsig)
          await moverFilasHistorico(tx, 'registro_cambios', 'registro_cambios_historico', 'cambio_id', allCambioIds, colsCambios)
          await moverFilasHistorico(tx, 'tickets', 'tickets_historico', 'ticket_id', elegibles.ticketIds, colsTk)
          await borrarPorIds(tx, 'notificaciones_log', 'notif_id', elegibles.notifIds)

          await registrarCambioAudit(tx, {
            usuarioEmail: req.user!.email,
            entidad: 'Mantenimiento',
            entidadId: 'HISTORICO',
            accion: 'ARCHIVAR_HISTORICO',
            campo: 'archivar',
            valorAnterior: `diasLimite=${diasLimite}; diasNotif=${diasNotif}`,
            valorNuevo: JSON.stringify({
              tickets: elegibles.ticketIds.length,
              asignaciones: elegibles.asignacionIds.length,
              cambios: elegibles.cambioTicketIds.length,
              cambiosFlota: elegibles.cambioFlotaIds.length,
              notificacionesPurgadas: elegibles.notifIds.length
            }),
            detalle: `Archivado automático >= ${diasLimite}d y purga notificaciones >= ${diasNotif}d`
          })
          await tx.commit()
        } catch (err) {
          await tx.rollback()
          throw err
        }
      }

      return res.json({
        ok: true,
        dryRun,
        diasLimite,
        diasNotif,
        tickets: elegibles.ticketIds.length,
        asignaciones: elegibles.asignacionIds.length,
        cambios: elegibles.cambioTicketIds.length,
        cambiosFlota: elegibles.cambioFlotaIds.length,
        notificacionesPurgadas: elegibles.notifIds.length
      })
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// =========================================================================
// 4. POST /api/admin/compactar-bd
// =========================================================================
mantenimientoRouter.post(
  '/api/admin/compactar-bd',
  requireAuth,
  requireRole(['ADMIN']),
  async (req: AuthenticatedRequest, res) => {
    if (compactandoEnCurso) {
      return res.status(409).json({
        ok: false,
        error: 'Ya existe una compactación de base de datos en ejecución.'
      })
    }

    compactandoEnCurso = true
    const inicioMs = Date.now()
    try {
      const bytesAntes = getDbSizes().totalDbBytes
      try {
        await db.execute('PRAGMA wal_checkpoint(TRUNCATE)')
      } catch {
        // Puede fallar si la base no opera en modo WAL
      }
      await db.execute('VACUUM')
      await db.execute('ANALYZE')

      const bytesDespues = getDbSizes().totalDbBytes
      const bytesLiberados = Math.max(0, bytesAntes - bytesDespues)
      const duracionMs = Date.now() - inicioMs

      await registrarCambioAudit(db, {
        usuarioEmail: req.user!.email,
        entidad: 'Mantenimiento',
        entidadId: 'BD',
        accion: 'COMPACTAR_BD',
        campo: 'tamano_bytes',
        valorAnterior: String(bytesAntes),
        valorNuevo: String(bytesDespues),
        detalle: `Liberados=${bytesLiberados} bytes en ${duracionMs} ms`
      })

      return res.json({
        ok: true,
        bytesAntes,
        bytesDespues,
        bytesLiberados,
        duracionMs
      })
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message })
    } finally {
      compactandoEnCurso = false
    }
  }
)

// =========================================================================
// 5. SCHEDULER CIERRE 7:00 PM (America/Bogota)
// =========================================================================
export function iniciarSchedulerCierre7PM(): void {
  if (process.env.ENABLE_AUTO_CRON_7PM !== '1') return
  if (schedulerTimer) return

  const tick = async () => {
    const ahora = ahoraBogotaIso()
    const hoy = ahora.slice(0, 10)
    const hhmm = ahora.slice(11, 16)
    if (hhmm >= '19:00' && hhmm < '19:05' && ultimaEjecucionBogotaYmd !== hoy) {
      ultimaEjecucionBogotaYmd = hoy
      try {
        const res = await ejecutarCierre7PM({
          dryRun: false,
          soloAnteriores: false,
          usuarioEmail: 'cron-7pm@system.local'
        })
        console.log(`⏰ Scheduler 7PM Bogota (${hoy}): procesados=${res.procesados}`)
      } catch (err) {
        ultimaEjecucionBogotaYmd = ''
        console.error('❌ Error en scheduler cierre 7PM:', err)
      }
    }
  }

  schedulerTimer = setInterval(() => {
    void tick()
  }, 30_000)
  schedulerTimer.unref()
}
