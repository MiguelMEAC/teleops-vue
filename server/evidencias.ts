import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
import { Router } from 'express'
import { db } from './db'
import { requireAuth, requireRole, type AuthenticatedRequest } from './auth'
import { registrarCambioAudit, ahoraBogotaIso } from './workflow'

export const evidenciasRouter = Router()

const ALLOWED_MIMES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'application/pdf': '.pdf',
}

const EXT_TO_MIME: Record<string, string> = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.pdf': 'application/pdf',
}

const MAX_FILE_BYTES = 5 * 1024 * 1024 // 5 MB

function sanearFechaYmd(raw?: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s || s.startsWith('1899-') || s.startsWith('1900-01-00')) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) {
    if (s.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(s)) {
      const d = new Date(s)
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
      }
    }
    return s.slice(0, 10)
  }
  return s
}

function sanearHoraHm(raw?: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  if (s.startsWith('1899-') || s.startsWith('1900-') || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
    const d = new Date(s)
    if (isNaN(d.getTime())) return ''
    return d
      .toLocaleTimeString('en-GB', {
        timeZone: 'America/Bogota',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
      .replace(/^24:/, '00:')
  }
  if (s.includes('1899-')) return ''
  const m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`
  return s
}

function sanearFechaHoraDisplay(raw?: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  if (s.startsWith('1899-')) return sanearHoraHm(s)
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) && (s.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(s))) {
    const d = new Date(s)
    if (!isNaN(d.getTime())) {
      const ymd = d.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
      const hm = d
        .toLocaleTimeString('en-GB', {
          timeZone: 'America/Bogota',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
        .replace(/^24:/, '00:')
      return `${ymd} ${hm}`
    }
  }
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) {
    return s.replace('T', ' ').slice(0, 16)
  }
  return s
}

function parsearCoordenadasDto(raw: unknown): { lat: number; lng: number } | null {
  if (!raw) return null
  if (typeof raw === 'object' && (raw as any).lat != null && (raw as any).lng != null) {
    return { lat: Number((raw as any).lat), lng: Number((raw as any).lng) }
  }
  const s = String(raw).trim()
  if (!s) return null
  try {
    const parsed = JSON.parse(s)
    if (parsed && parsed.lat != null && parsed.lng != null) {
      return { lat: Number(parsed.lat), lng: Number(parsed.lng) }
    }
  } catch {}
  const m = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
  return m ? { lat: Number(m[1]), lng: Number(m[2]) } : null
}

function normalizarTipoServicioDto(tk: Record<string, any>): string {
  const campos = [tk.tipo_entidad, tk.tipo_ticket, tk.tipo_servicio].map(v => String(v || '').trim().toUpperCase())
  if (campos.includes('INTERNO') || (campos.every(v => !v) && String(tk.ticket_id || '').trim().toUpperCase().startsWith('INT-'))) {
    return 'INTERNO'
  }
  const idEnt = String(tk.entidad_id || tk.cliente_id || '').trim().toUpperCase()
  const nomEnt = String(tk.entidad_nombre || tk.cliente_nombre || '').trim().toUpperCase()
  const act = String(tk.actividad_nombre || tk.actividad || '').trim().toUpperCase()
  if (
    campos.includes('ESCUELA') ||
    idEnt.startsWith('ESC-') ||
    act.includes('ESCUELA') ||
    /^(ESCUELA|COLEGIO|INSTITUCION EDUCATIVA|INSTITUCIÓN EDUCATIVA)/.test(nomEnt)
  ) {
    return 'ESCUELA'
  }
  if (campos.includes('INFRAESTRUCTURA') || campos.includes('INFRA') || idEnt.startsWith('INF')) {
    return 'INFRAESTRUCTURA'
  }
  return 'CLIENTE'
}

export function getUploadsDir(): string {
  const dir = process.env.TELEOPS_UPLOADS_DIR
    ? path.resolve(process.env.TELEOPS_UPLOADS_DIR)
    : path.resolve(process.cwd(), 'data/uploads')
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true })
  }
  return dir
}

// =========================================================================
// 1. SERVIR ARCHIVOS /uploads/:filename CON X-Content-Type-Options: nosniff
// =========================================================================
evidenciasRouter.get('/uploads/:filename', (req, res) => {
  try {
    const safeName = path.basename(String(req.params.filename || ''))
    if (!safeName || safeName !== req.params.filename || safeName.includes('..')) {
      return res.status(400).json({ ok: false, error: 'Nombre de archivo inválido.' })
    }
    const ext = path.extname(safeName).toLowerCase()
    const mime = EXT_TO_MIME[ext]
    if (!mime) {
      return res.status(403).json({ ok: false, error: 'Tipo de archivo no permitido.' })
    }
    const baseDir = getUploadsDir()
    const fullPath = path.resolve(baseDir, safeName)
    if (!fullPath.startsWith(baseDir + path.sep) && fullPath !== baseDir) {
      return res.status(400).json({ ok: false, error: 'Ruta fuera del directorio permitido.' })
    }
    if (!fs.existsSync(fullPath)) {
      return res.status(404).json({ ok: false, error: 'Evidencia no encontrada.' })
    }
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Content-Type', mime)
    res.setHeader('Cache-Control', 'private, max-age=3600')
    return res.sendFile(fullPath)
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})

// =========================================================================
// 2. DETALLE COMPLETO DE TICKET (ticket + asignaciones + registro_cambios)
// =========================================================================
evidenciasRouter.get('/api/tickets/:id', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!
    const idParam = String(req.params.id || '').trim()
    const tkRes = await db.execute({
      sql: 'SELECT * FROM tickets WHERE ticket_id = ? OR numero_ticket = ? LIMIT 1',
      args: [idParam, idParam]
    })
    const tk = tkRes.rows[0] as Record<string, any> | undefined
    if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })

    const asigRes = await db.execute({
      sql: 'SELECT * FROM asignaciones WHERE ticket_id = ? ORDER BY fecha_registro ASC',
      args: [tk.ticket_id]
    })
    const asignaciones: Array<Record<string, any>> = (asigRes.rows as Array<Record<string, any>>).map(a => ({
      ...a,
      fecha_programada: sanearFechaYmd(a.fecha_programada),
      hora_programada: sanearHoraHm(a.hora_programada),
      fecha_registro: sanearFechaHoraDisplay(a.fecha_registro) || a.fecha_registro
    }))

    if (user.rol === 'TECNICO') {
      const tecIdU = String(user.tecnicoId || '').trim().toUpperCase()
      const idsTk = String(tk.tecnico_id || '').toUpperCase().split(/[,;|]+/).map(s => s.trim())
      const enAsig = asignaciones.some(a =>
        String(a.tecnico_id || '').toUpperCase().split(/[,;|]+/).map(s => s.trim()).includes(tecIdU)
      )
      if (!tecIdU || (!idsTk.includes(tecIdU) && !enAsig)) {
        return res.status(403).json({ ok: false, error: 'No tienes permiso para consultar este ticket.' })
      }
    } else if (user.rol === 'BODEGA') {
      const mat = String(tk.materiales || '').trim()
      const tieneMat = mat !== '' && mat !== '[]' && mat !== 'null'
      const esRetiro = /RETIRO/i.test(String(tk.actividad_nombre || tk.actividad || '') + ' ' + String(tk.descripcion || ''))
      if (!tieneMat && !esRetiro) {
        return res.status(403).json({ ok: false, error: 'Este ticket no corresponde a despacho ni retiro de Bodega.' })
      }
    }

    const cambRes = await db.execute({
      sql: 'SELECT * FROM registro_cambios WHERE entidad_id = ? ORDER BY fecha DESC LIMIT 200',
      args: [tk.ticket_id]
    })
    const cambios = (cambRes.rows as Array<Record<string, any>>).map(c => ({
      ...c,
      fecha: sanearFechaHoraDisplay(c.fecha) || c.fecha
    }))

    const dto: Record<string, any> = {
      ...tk,
      tipo_servicio: normalizarTipoServicioDto(tk),
      motivo_falla: tk.motivo_falla ?? tk.descripcion ?? '',
      materiales: tk.materiales ?? '[]',
      actividad_id: tk.actividad_id ?? '',
      coordenadas: parsearCoordenadasDto(tk.coordenadas),
      fecha_creacion: sanearFechaHoraDisplay(tk.fecha_creacion) || tk.fecha_creacion,
      fecha_programada: sanearFechaYmd(tk.fecha_programada),
      hora_programada: sanearHoraHm(tk.hora_programada)
    }
    if (user.rol === 'BODEGA') {
      dto.telefono = ''
      dto.coordenadas = null
      dto.direccion = 'Reservada (Bodega)'
      dto.direccion_servicio = 'Reservada (Bodega)'
    }

    return res.json({
      ok: true,
      ticket: dto,
      asignaciones,
      cambios
    })
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})

// =========================================================================
// 3. BITÁCORA GLOBAL DE DESPACHO (asignaciones + datos básicos de ticket)
// =========================================================================
evidenciasRouter.get(
  '/api/programacion/bitacora',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'JEFE_SOPORTE', 'JEFE_NOC', 'SOPORTE', 'NOC']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const limite = Math.min(500, Math.max(1, Number(req.query.limite || 150)))
      const evento = String(req.query.evento || '').trim().toUpperCase()
      const desde = String(req.query.desde || '').trim().slice(0, 10)
      const hasta = String(req.query.hasta || '').trim().slice(0, 10)

      const sql = `
        SELECT
          a.*,
          t.entidad_nombre AS ticket_entidad_nombre,
          t.cliente_nombre AS ticket_cliente_nombre,
          t.tipo_ticket AS ticket_tipo,
          t.estado AS ticket_estado,
          t.zona AS ticket_zona
        FROM asignaciones a
        LEFT JOIN tickets t ON t.ticket_id = a.ticket_id
        ORDER BY a.fecha_registro DESC
      `
      const r = await db.execute(sql)
      let eventos: Array<Record<string, any>> = (r.rows as Array<Record<string, any>>).map(row => ({
        ...row,
        fecha_programada: sanearFechaYmd(row.fecha_programada),
        hora_programada: sanearHoraHm(row.hora_programada),
        fecha_registro: sanearFechaHoraDisplay(row.fecha_registro) || row.fecha_registro,
        entidad_nombre: row.ticket_entidad_nombre || row.ticket_cliente_nombre || '',
        tipo_ticket: row.ticket_tipo || '',
        estado: row.ticket_estado || '',
        zona: row.ticket_zona || ''
      }))

      if (evento) {
        eventos = eventos.filter(e => String(e.evento || '').trim().toUpperCase() === evento)
      }
      if (desde) {
        eventos = eventos.filter(e => {
          const f = String(e.fecha_programada || e.fecha_registro || '').slice(0, 10)
          return f && f >= desde
        })
      }
      if (hasta) {
        eventos = eventos.filter(e => {
          const f = String(e.fecha_programada || e.fecha_registro || '').slice(0, 10)
          return f && f <= hasta
        })
      }

      const slice = eventos.slice(0, limite)
      return res.json({ ok: true, total: slice.length, eventos: slice })
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// =========================================================================
// 4. SUBIDA REAL DE EVIDENCIAS (base64 -> data/uploads + registro_cambios)
// =========================================================================
evidenciasRouter.post(
  '/api/tickets/:id/evidencias',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'SOPORTE', 'NOC', 'JEFE_SOPORTE', 'JEFE_NOC', 'TECNICO']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const idParam = String(req.params.id || '').trim()
      const tkRes = await db.execute({
        sql: 'SELECT * FROM tickets WHERE ticket_id = ? OR numero_ticket = ? LIMIT 1',
        args: [idParam, idParam]
      })
      const tk = tkRes.rows[0] as Record<string, any> | undefined
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })

      if (user.rol === 'TECNICO') {
        const tecIdU = String(user.tecnicoId || '').trim().toUpperCase()
        const idsTk = String(tk.tecnico_id || '').toUpperCase().split(/[,;|]+/).map(s => s.trim())
        if (!tecIdU || !idsTk.includes(tecIdU)) {
          return res.status(403).json({ ok: false, error: 'Solo un técnico asignado a esta orden puede subir evidencias.' })
        }
      }

      const body = req.body || {}
      const mime = String(body.mime || '').trim().toLowerCase()
      const nombreIn = path.basename(String(body.nombre || 'evidencia').trim())
      const extPermitida = ALLOWED_MIMES[mime]
      if (!extPermitida) {
        return res.status(400).json({ ok: false, error: `Tipo MIME no permitido: ${mime || 'vacío'}. Permitidos: JPEG, PNG, WEBP, PDF.` })
      }
      const extOriginal = path.extname(nombreIn).toLowerCase()
      if (extOriginal && !EXT_TO_MIME[extOriginal]) {
        return res.status(400).json({ ok: false, error: `Extensión de archivo no permitida: ${extOriginal}` })
      }

      const b64Raw = String(body.base64 || '').trim()
      if (!b64Raw) return res.status(400).json({ ok: false, error: 'Contenido base64 requerido.' })
      const b64Clean = b64Raw.includes(',') ? b64Raw.slice(b64Raw.indexOf(',') + 1) : b64Raw
      const buf = Buffer.from(b64Clean, 'base64')
      if (!buf.length) return res.status(400).json({ ok: false, error: 'Archivo vacío o base64 inválido.' })
      if (buf.length > MAX_FILE_BYTES) {
        return res.status(400).json({ ok: false, error: `El archivo excede el límite máximo de 5 MB (${(buf.length / (1024 * 1024)).toFixed(2)} MB).` })
      }

      const ticketSan = String(tk.ticket_id).replace(/[^A-Za-z0-9_-]/g, '_')
      const fileName = path.basename(`${ticketSan}_${crypto.randomUUID()}${extPermitida}`)
      const baseDir = getUploadsDir()
      const destPath = path.resolve(baseDir, fileName)
      if (!destPath.startsWith(baseDir + path.sep)) {
        return res.status(400).json({ ok: false, error: 'Ruta de destino inválida.' })
      }

      fs.writeFileSync(destPath, buf)
      const urlRel = `/uploads/${fileName}`

      const prevUrlStr = String(tk.evidencias_url || '').trim()
      const nuevasUrlsStr = prevUrlStr ? `${prevUrlStr}\n${urlRel}` : urlRel

      let evArr: string[] = []
      try {
        if (tk.evidencias_urls && String(tk.evidencias_urls).startsWith('[')) {
          evArr = JSON.parse(String(tk.evidencias_urls))
        }
      } catch {}
      if (!evArr.includes(urlRel)) evArr.push(urlRel)

      const ahora = ahoraBogotaIso()
      await db.execute({
        sql: 'UPDATE tickets SET evidencias_url = ?, evidencias_urls = ?, actualizado_por = ?, fecha_actualizacion = ? WHERE ticket_id = ?',
        args: [nuevasUrlsStr, JSON.stringify(evArr), user.email, ahora, tk.ticket_id]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Tickets',
        entidadId: String(tk.ticket_id),
        accion: 'SUBIR_EVIDENCIA',
        campo: 'evidencias_url',
        valorNuevo: urlRel,
        detalle: `${nombreIn} (${mime}, ${buf.length} bytes)`
      })

      return res.json({
        ok: true,
        ticket_id: tk.ticket_id,
        url: urlRel,
        bytes: buf.length,
        mime,
        evidencias_url: nuevasUrlsStr
      })
    } catch (err: any) {
      return res.status(500).json({ ok: false, error: err.message })
    }
  }
)
