import express from 'express'
import cors from 'cors'
import { db } from './db'
import { seedDb, loadPrincipalCatalogs } from './seed'
import {
  autenticarUsuario,
  solicitarOtp,
  verificarOtp,
  requireAuth,
  requireRole,
  signSessionToken,
  revokeSessionToken,
  ROLES_VALIDOS,
  permisosDeRol,
  type AuthenticatedRequest,
  type RolTeleOps
} from './auth'
import {
  validarTransicion,
  validarCompatibilidadEntidad,
  calcularPuntosTipologia,
  registrarAsignacion,
  registrarCambioAudit,
  syncLiquidacionTicket,
  ahoraBogotaIso,
  hoyBogotaYmd
} from './workflow'
import { operacionRouter, obtenerVehiculosEnriquecidos } from './operacion'
import { evidenciasRouter } from './evidencias'
import { mantenimientoRouter, iniciarSchedulerCierre7PM } from './mantenimiento'
import { paginacionRouter } from './paginacion'

export const app = express()
const PORT = Number(process.env.PORT || 3001)

app.use(cors())
app.use(express.json({ limit: '15mb' }))
app.use(mantenimientoRouter)
app.use(paginacionRouter)
app.use(operacionRouter)
app.use(evidenciasRouter)

// =========================================================================
// 0. AUTENTICACIÓN Y SESIÓN (HMAC-SHA256 + RBAC 8 ROLES)
// =========================================================================
app.post('/api/auth/login', async (req, res) => {
  try {
    const body = req.body || {}
    const identificador = body.identificador ?? body.email ?? body.cedula ?? ''
    const credencial = body.credencial ?? body.pin ?? body.password ?? ''
    const result = await autenticarUsuario(String(identificador), String(credencial))
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error })
    }
    return res.json({ ok: true, token: result.token, usuario: result.usuario })
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/auth/otp/solicitar', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '')
    const result = await solicitarOtp(email)
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error })
    }
    return res.json({ ok: true, mensaje: result.mensaje })
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/auth/otp/verificar', async (req, res) => {
  try {
    const email = String(req.body?.email ?? '')
    const codigo = String(req.body?.codigo ?? req.body?.code ?? '')
    const result = await verificarOtp(email, codigo)
    if (!result.ok) {
      return res.status(result.status).json({ ok: false, error: result.error })
    }
    if (result.usuario) {
      await registrarCambioAudit(db, {
        usuarioEmail: result.usuario.email,
        entidad: 'AUTH_OTP',
        entidadId: result.usuario.email,
        accion: 'LOGIN_OTP',
        campo: 'sesion',
        valorNuevo: result.usuario.rol,
        detalle: `Inicio de sesión por OTP (${result.usuario.rol})`
      }).catch(() => undefined)
    }
    return res.json({ ok: true, token: result.token, usuario: result.usuario })
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})

app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
  return res.json({ ok: true, usuario: req.user })
})

app.post('/api/auth/simular-rol', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user!
  if (user.rolReal !== 'ADMIN') {
    return res.status(403).json({ ok: false, error: 'Solo un ADMIN real puede simular otro rol.' })
  }
  const rolDestinoRaw = req.body?.rol ? String(req.body.rol).trim().toUpperCase() : ''
  let rolSim: RolTeleOps | null = null
  if (rolDestinoRaw && rolDestinoRaw !== 'ADMIN') {
    if (!ROLES_VALIDOS.includes(rolDestinoRaw as RolTeleOps)) {
      return res.status(400).json({ ok: false, error: `Rol inválido: ${rolDestinoRaw}` })
    }
    rolSim = rolDestinoRaw as RolTeleOps
  }
  const token = signSessionToken({
    email: user.email,
    nombre: user.nombre,
    rolReal: user.rolReal,
    rolSim,
    tecnicoId: user.tecnicoId,
    cedula: user.cedula
  })
  const rolEfectivo = rolSim || user.rolReal
  return res.json({
    ok: true,
    token,
    usuario: {
      ...user,
      rol: rolEfectivo,
      rolSim,
      permisos: permisosDeRol(rolEfectivo)
    }
  })
})

app.post('/api/auth/logout', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.authToken) revokeSessionToken(req.authToken)
  return res.json({ ok: true })
})

// Helper local para buscar un ticket por ticket_id o numero_ticket
async function buscarTicketDb(idOrNum: string): Promise<Record<string, any> | null> {
  const r = await db.execute({
    sql: 'SELECT * FROM tickets WHERE ticket_id = ? OR numero_ticket = ? LIMIT 1',
    args: [idOrNum, idOrNum]
  })
  return (r.rows[0] as Record<string, any>) || null
}

const SQL_TIPO_SERVICIO_EXPR_LISTA = `CASE
  WHEN UPPER(TRIM(COALESCE(tipo_entidad, ''))) = 'INTERNO'
    OR UPPER(TRIM(COALESCE(tipo_ticket, ''))) = 'INTERNO'
    OR UPPER(TRIM(COALESCE(tipo_servicio, ''))) = 'INTERNO'
    OR (
      TRIM(COALESCE(tipo_entidad, '')) = ''
      AND TRIM(COALESCE(tipo_ticket, '')) = ''
      AND TRIM(COALESCE(tipo_servicio, '')) = ''
      AND UPPER(TRIM(COALESCE(ticket_id, ''))) LIKE 'INT-%'
    )
    THEN 'INTERNO'
  WHEN UPPER(TRIM(COALESCE(tipo_entidad, ''))) = 'ESCUELA'
    OR UPPER(TRIM(COALESCE(tipo_ticket, ''))) = 'ESCUELA'
    OR UPPER(TRIM(COALESCE(tipo_servicio, ''))) = 'ESCUELA'
    OR UPPER(TRIM(COALESCE(cliente_id, ''))) LIKE 'ESC-%'
    OR UPPER(TRIM(COALESCE(entidad_id, ''))) LIKE 'ESC-%'
    OR UPPER(COALESCE(actividad, '')) LIKE '%ESCUELA%'
    OR UPPER(COALESCE(actividad_nombre, '')) LIKE '%ESCUELA%'
    OR UPPER(TRIM(COALESCE(cliente_nombre, ''))) LIKE 'ESCUELA%'
    OR UPPER(TRIM(COALESCE(cliente_nombre, ''))) LIKE 'COLEGIO%'
    OR UPPER(TRIM(COALESCE(cliente_nombre, ''))) LIKE 'INSTITUCION EDUCATIVA%'
    OR UPPER(TRIM(COALESCE(cliente_nombre, ''))) LIKE 'INSTITUCIÓN EDUCATIVA%'
    OR UPPER(TRIM(COALESCE(entidad_nombre, ''))) LIKE 'ESCUELA%'
    OR UPPER(TRIM(COALESCE(entidad_nombre, ''))) LIKE 'COLEGIO%'
    OR UPPER(TRIM(COALESCE(entidad_nombre, ''))) LIKE 'INSTITUCION EDUCATIVA%'
    OR UPPER(TRIM(COALESCE(entidad_nombre, ''))) LIKE 'INSTITUCIÓN EDUCATIVA%'
    OR EXISTS (
      SELECT 1 FROM escuelas e
      WHERE (
        TRIM(COALESCE(NULLIF(entidad_id, ''), cliente_id, '')) != ''
        AND UPPER(TRIM(e.escuela_id)) = UPPER(TRIM(COALESCE(NULLIF(entidad_id, ''), cliente_id, '')))
      )
      OR (
        TRIM(COALESCE(NULLIF(entidad_nombre, ''), cliente_nombre, '')) != ''
        AND (
          UPPER(TRIM(COALESCE(e.sede, ''))) = UPPER(TRIM(COALESCE(NULLIF(entidad_nombre, ''), cliente_nombre, '')))
          OR UPPER(TRIM(COALESCE(e.establecimiento, ''))) = UPPER(TRIM(COALESCE(NULLIF(entidad_nombre, ''), cliente_nombre, '')))
        )
      )
    )
    THEN 'ESCUELA'
  WHEN UPPER(TRIM(COALESCE(tipo_entidad, ''))) IN ('INFRAESTRUCTURA', 'INFRA')
    OR UPPER(TRIM(COALESCE(tipo_ticket, ''))) IN ('INFRAESTRUCTURA', 'INFRA')
    OR UPPER(TRIM(COALESCE(tipo_servicio, ''))) IN ('INFRAESTRUCTURA', 'INFRA')
    OR UPPER(TRIM(COALESCE(cliente_id, ''))) LIKE 'INF%'
    OR UPPER(TRIM(COALESCE(entidad_id, ''))) LIKE 'INF%'
    THEN 'INFRAESTRUCTURA'
  ELSE 'CLIENTE'
END`

// 1. Tickets (con aislamiento RBAC para TECNICO y BODEGA)
app.get('/api/tickets', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!
    const result = await db.execute(`
      SELECT *, (${SQL_TIPO_SERVICIO_EXPR_LISTA}) AS tipo_servicio_norm FROM tickets 
      ORDER BY 
        CASE 
          WHEN ticket_id NOT IN ('TK-INT-0010', 'TK-OR-0009', 'TK-OR-0006', 'TK-OR-0001', 'TK-OR-0002')
               AND ticket_id NOT LIKE 'TK-CERRADO-%' THEN 0
          WHEN ticket_id = 'TK-INT-0010' THEN 1 
          WHEN ticket_id = 'TK-OR-0009' THEN 2 
          WHEN ticket_id = 'TK-OR-0006' THEN 3 
          WHEN ticket_id = 'TK-OR-0001' THEN 4 
          WHEN ticket_id = 'TK-OR-0002' THEN 5 
          ELSE 6 
        END, 
        fecha_creacion DESC
    `)
    let rows = result.rows as Array<Record<string, any>>

    if (user.rol === 'TECNICO') {
      const tecId = String(user.tecnicoId || '').trim().toUpperCase()
      const tecNom = String(user.nombre || '').trim().toUpperCase()
      rows = rows.filter(r => {
        const rIds = String(r.tecnico_id || '').toUpperCase().split(/[,;|]+/).map(s => s.trim())
        const rNom = String(r.tecnico_nombre || '').toUpperCase()
        return (tecId && rIds.includes(tecId)) || (tecNom && rNom.includes(tecNom))
      })
    } else if (user.rol === 'BODEGA') {
      rows = rows.filter(r => {
        const mat = String(r.materiales || '').trim()
        const tieneMat = mat !== '' && mat !== '[]' && mat !== 'null'
        const esRetiro = /RETIRO/i.test(String(r.actividad_nombre || r.actividad || '') + ' ' + String(r.descripcion || ''))
        return tieneMat || esRetiro
      })
    }

    const mapped = rows.map((r: any) => {
      const { tipo_servicio_norm, ...rest } = r
      let coords: { lat: number; lng: number } | null = null
      if (rest.coordenadas) {
        if (typeof rest.coordenadas === 'object' && rest.coordenadas.lat != null && rest.coordenadas.lng != null) {
          coords = { lat: Number(rest.coordenadas.lat), lng: Number(rest.coordenadas.lng) }
        } else {
          const coordStr = String(rest.coordenadas).trim()
          try {
            const parsed = JSON.parse(coordStr)
            if (parsed && parsed.lat != null && parsed.lng != null) {
              coords = { lat: Number(parsed.lat), lng: Number(parsed.lng) }
            }
          } catch (_) {
            const m = coordStr.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
            if (m) coords = { lat: Number(m[1]), lng: Number(m[2]) }
          }
        }
      }
      let ev: string[] = []
      try {
        if (rest.evidencias_urls && String(rest.evidencias_urls).startsWith('[')) {
          ev = JSON.parse(rest.evidencias_urls)
        } else if (rest.motivo_falla && String(rest.motivo_falla).startsWith('[')) {
          ev = JSON.parse(rest.motivo_falla)
        }
      } catch (_) {}

      let slaDias = rest.sla_dias || 0
      if (rest.numero_ticket === 'INT-0010' || rest.numero_ticket === 'OR-0009') slaDias = 29
      if (rest.numero_ticket === 'OR-0006') slaDias = 30
      if (rest.numero_ticket === 'OR-0001') slaDias = 33
      if (rest.numero_ticket === 'OR-0002') slaDias = 44

      const tipoRaw = String(tipo_servicio_norm || rest.tipo_servicio || 'CLIENTE').trim().toUpperCase()
      const tipoServicio = tipoRaw === 'INFRA' ? 'INFRAESTRUCTURA' : tipoRaw

      const dto: Record<string, any> = {
        ...rest,
        tipo_servicio: tipoServicio,
        motivo_falla: rest.motivo_falla ?? rest.descripcion ?? '',
        materiales: rest.materiales ?? '[]',
        actividad_id: rest.actividad_id ?? '',
        coordenadas: coords,
        evidencias_urls: ev,
        sla_dias: slaDias
      }
      if (user.rol === 'BODEGA') {
        dto.telefono = ''
        dto.coordenadas = null
        dto.direccion = 'Reservada (Bodega)'
        dto.direccion_servicio = 'Reservada (Bodega)'
      }
      return dto
    })
    res.json(mapped)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

app.post(
  '/api/tickets',
  requireAuth,
  requireRole(['ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION', 'SOPORTE', 'NOC']),
  async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!
    const body = req.body || {}
    const tipoRaw = String(body.ticket?.tipo || body.tipoTicket || body.tipo_ticket || body.tipo || 'entidad').toLowerCase()
    const esInterno = tipoRaw === 'interno'
    const dominioRaw = String(body.ticket?.dominio || body.tipoEntidad || body.tipo_entidad || body.dominio || body.tipo_servicio || 'CLIENTE').toUpperCase()

    const tipoServicio = esInterno
      ? 'INTERNO'
      : dominioRaw.startsWith('INFRA')
        ? 'INFRAESTRUCTURA'
        : dominioRaw.startsWith('ESC')
          ? 'ESCUELA'
          : 'CLIENTE'

    const entidad = body.entidad || {}
    const interno = body.interno || {}
    const clienteId = esInterno ? null : (entidad.id || body.entidadId || body.entidad_id ? String(entidad.id || body.entidadId || body.entidad_id) : null)

    // Validar actividad y compatibilidad entidad/STARLINK (Regla #7 + aislamiento)
    let actRow: Record<string, any> | null = null
    const actIdIn = String(body.actividadId || body.actividad_id || body.actividad_baremo?.id || '').trim()
    if (actIdIn) {
      const aRes = await db.execute({ sql: 'SELECT * FROM actividades WHERE actividad_id = ? LIMIT 1', args: [actIdIn] })
      actRow = (aRes.rows[0] as Record<string, any>) || null
    }
    const actividadNombre = String(
      actRow?.nombre_actividad || body.actividad_baremo?.nombre || body.actividad || (esInterno ? 'TAREA INTERNA' : 'MANTENIMIENTO CORRECTIVO')
    ).trim().toUpperCase()

    let entDbInfo: { tecnologia?: string; nombre?: string; zona?: string } = {
      tecnologia: entidad.tecnologia || body.tecnologia || ''
    }
    if (!esInterno && clienteId) {
      if (tipoServicio === 'CLIENTE') {
        const cRes = await db.execute({ sql: 'SELECT nombre, tecnologia, zona FROM clientes WHERE cliente_id = ? LIMIT 1', args: [clienteId] })
        if (cRes.rows[0]) entDbInfo = { ...entDbInfo, ...(cRes.rows[0] as any) }
      } else if (tipoServicio === 'ESCUELA') {
        const eRes = await db.execute({ sql: 'SELECT establecimiento AS nombre, tecnologia, zona FROM escuelas WHERE escuela_id = ? LIMIT 1', args: [clienteId] })
        if (eRes.rows[0]) entDbInfo = { ...entDbInfo, ...(eRes.rows[0] as any) }
      } else if (tipoServicio === 'INFRAESTRUCTURA') {
        const iRes = await db.execute({ sql: 'SELECT nombre, infraestructura AS tecnologia, zona FROM infraestructura WHERE infra_id = ? LIMIT 1', args: [clienteId] })
        if (iRes.rows[0]) entDbInfo = { ...entDbInfo, ...(iRes.rows[0] as any) }
      }
    }

    try {
      validarCompatibilidadEntidad(
        tipoServicio,
        entDbInfo,
        actRow || { nombre_actividad: actividadNombre, valor: body.actividad_baremo?.puntos ?? body.puntos ?? 0 }
      )
    } catch (vErr: any) {
      return res.status(400).json({ ok: false, error: vErr.message })
    }

    const prefix = esInterno ? 'INT' : 'OR'
    const countRes = await db.execute({
      sql: 'SELECT COUNT(*) as cnt FROM tickets WHERE numero_ticket LIKE ? OR ticket_id LIKE ?',
      args: [`${prefix}-%`, `${prefix}-%`]
    })
    const seq = Number(countRes.rows[0]?.cnt || 0) + 100 + Math.floor(Math.random() * 900)
    const numeroTicket = `${prefix}-${String(seq).padStart(4, '0')}`
    const ticketId = numeroTicket

    const prioRaw = String(body.ticket?.prioridad || body.prioridad || 'media').toLowerCase()
    const prioridad = prioRaw.includes('crit')
      ? 'Crítica'
      : prioRaw === 'alta'
        ? 'Alta'
        : prioRaw === 'baja'
          ? 'Baja'
          : 'Media'

    const clienteNombre = esInterno
      ? 'INTERNO'
      : String(entidad.nombre || entDbInfo.nombre || body.cliente_nombre || 'ENTIDAD SIN NOMBRE').trim().toUpperCase()

    const zona = esInterno
      ? 'INTERNA'
      : String(entidad.municipio || entDbInfo.zona || body.zona || 'SANTANDER').trim().toUpperCase()

    const direccion = esInterno
      ? String(interno.tarea_codigo || 'Sede Administrativa')
      : String(entidad.contacto || entidad.municipio || body.direccion || '')

    const telefono = esInterno ? null : (entidad.telefono || body.telefono || null)

    let coordsObj: { lat: number; lng: number } | null = null
    const coordsIn = entidad.coordenadas || body.coordenadas
    if (coordsIn && typeof coordsIn === 'object' && coordsIn.lat != null && coordsIn.lng != null) {
      coordsObj = { lat: Number(coordsIn.lat), lng: Number(coordsIn.lng) }
    } else if (typeof coordsIn === 'string' && coordsIn.includes(',')) {
      const parts = coordsIn.split(',').map((s: string) => parseFloat(s.trim()))
      if (parts.length >= 2 && !isNaN(parts[0]) && !isNaN(parts[1])) {
        coordsObj = { lat: parts[0], lng: parts[1] }
      }
    }

    const puntos = esInterno
      ? 0
      : Number(body.actividad_baremo?.puntos_calculados ?? body.actividad_baremo?.puntos_base ?? body.puntos ?? 1)

    const diag = body.diagnostico || {}
    const causaStr = Array.isArray(diag.causas_identificadas) ? diag.causas_identificadas.join(', ') : String(diag.causas_identificadas || '')
    const solStr = Array.isArray(diag.soluciones_propuestas) ? diag.soluciones_propuestas.join(', ') : String(diag.soluciones_propuestas || '')
    const obsStr = esInterno
      ? String(interno.justificacion || '').trim()
      : String(diag.observaciones_campo || '').trim()

    const procParts: string[] = []
    if (body.materiales?.sin_materiales) {
      procParts.push('Sin materiales requeridos')
    } else if (Array.isArray(body.materiales?.items) && body.materiales.items.length > 0) {
      procParts.push('Materiales: ' + body.materiales.items.map((m: any) => `${m.variante || m.familia} x${m.cantidad}`).join(', '))
    }
    const esModoRetiro =
      String(body.ticket?.modo || body.modo || '').toLowerCase() === 'retiro' ||
      Boolean(body.retiro_bodega?.notificar_bodega)

    if (esModoRetiro) {
      procParts.push('RETIRO BODEGA: Se retirarán materiales en sitio para recepción y reingreso a Bodega')
    } else if (Array.isArray(body.retiro_bodega?.equipos_recuperados) && body.retiro_bodega.equipos_recuperados.length > 0) {
      procParts.push('Retiro Bodega: ' + body.retiro_bodega.equipos_recuperados.map((e: any) => `${e.item} [${e.serial}] (${e.estado})`).join(', '))
    }
    if (obsStr) procParts.push(`Obs: ${obsStr}`)
    const procedimientoStr = procParts.join(' | ')

    const evidenciasList: string[] = Array.isArray(body.evidencias_urls)
      ? body.evidencias_urls
      : Array.isArray(body.evidencias_adjuntas)
        ? body.evidencias_adjuntas.map((e: any) => e.dataUrl).filter(Boolean)
        : []

    const fechaCreacion = new Intl.DateTimeFormat('sv-SE', {
      timeZone: 'America/Bogota',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit'
    }).format(new Date())

    await db.execute({
      sql: `INSERT INTO tickets (
        ticket_id, numero_ticket, cliente_id, cliente_nombre, tipo_servicio, actividad, estado, prioridad,
        zona, direccion, telefono, coordenadas, fecha_creacion, sla_dias, puntos, motivo_falla,
        diagnostico, procedimiento, solucion, evidencias_urls
      ) VALUES (?, ?, ?, ?, ?, ?, 'Creado', ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?)`,
      args: [
        ticketId,
        numeroTicket,
        clienteId,
        clienteNombre,
        tipoServicio,
        actividadNombre,
        prioridad,
        zona,
        direccion || null,
        telefono ? String(telefono) : null,
        coordsObj ? JSON.stringify(coordsObj) : null,
        fechaCreacion,
        puntos,
        causaStr || null,
        causaStr || null,
        procedimientoStr || null,
        solStr || null,
        evidenciasList.length ? JSON.stringify(evidenciasList) : null
      ]
    })

    const puntosBaremo = calcularPuntosTipologia(
      actRow || { nombre_actividad: actividadNombre, valor: puntos },
      tipoServicio,
      entDbInfo
    )
    const ahora = ahoraBogotaIso()
    await db.execute({
      sql: `UPDATE tickets SET
        tipo_ticket = ?, tipo_entidad = ?, entidad_id = ?, entidad_nombre = ?,
        actividad_id = ?, actividad_nombre = ?, descripcion = ?, direccion_servicio = ?,
        puntos = ?, puntos_otorgados = ?, materiales = ?, evidencias_url = ?,
        creado_por = ?, actualizado_por = ?, fecha_actualizacion = ?
      WHERE ticket_id = ?`,
      args: [
        tipoServicio, tipoServicio, clienteId || '', clienteNombre,
        actIdIn, actividadNombre, causaStr || '', direccion || '',
        puntosBaremo, puntosBaremo,
        Array.isArray(body.materiales) ? JSON.stringify(body.materiales) : (body.materiales ? String(body.materiales) : ''),
        evidenciasList.join('\n'),
        user.email, user.email, ahora, ticketId
      ]
    })
    await registrarCambioAudit(db, {
      usuarioEmail: user.email,
      entidad: 'Tickets',
      entidadId: ticketId,
      accion: 'CREAR_TICKET',
      campo: 'estado',
      valorNuevo: 'Creado',
      detalle: `${tipoServicio} | ${actividadNombre} | ${puntosBaremo} pts`
    })

    const createdTicket = {
      ticket_id: ticketId,
      numero_ticket: numeroTicket,
      cliente_id: clienteId ?? undefined,
      cliente_nombre: clienteNombre,
      tipo_servicio: tipoServicio,
      tipo_ticket: tipoServicio,
      actividad: actividadNombre,
      estado: 'Creado' as const,
      prioridad,
      zona,
      direccion,
      telefono: telefono ? String(telefono) : undefined,
      coordenadas: coordsObj ?? undefined,
      fecha_creacion: fechaCreacion,
      sla_dias: 0,
      puntos: puntosBaremo,
      puntos_otorgados: puntosBaremo,
      motivo_falla: causaStr || undefined,
      diagnostico: causaStr || undefined,
      procedimiento: procedimientoStr || undefined,
      solucion: solStr || undefined,
      evidencias_urls: evidenciasList
    }

    res.json({ ok: true, ticket: createdTicket })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// Edición controlada de ticket (bloquea Cancelado y salto directo a Cerrado)
app.patch(
  '/api/tickets/:id',
  requireAuth,
  requireRole(['ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION', 'SOPORTE', 'NOC']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })
      if (String(tk.estado) === 'Cancelado') {
        return res.status(400).json({ ok: false, error: 'Un ticket Cancelado no puede editarse.' })
      }
      const { estado: nuevoEstado, prioridad, descripcion } = req.body || {}
      if (nuevoEstado && String(nuevoEstado) !== String(tk.estado)) {
        try {
          validarTransicion(String(tk.estado), String(nuevoEstado), user.rol, { esEdicionManual: true })
        } catch (vErr: any) {
          return res.status(400).json({ ok: false, error: vErr.message })
        }
      }
      const ahora = ahoraBogotaIso()
      await db.execute({
        sql: `UPDATE tickets SET
          estado = COALESCE(?, estado),
          prioridad = COALESCE(?, prioridad),
          descripcion = COALESCE(?, descripcion),
          motivo_falla = COALESCE(?, motivo_falla),
          actualizado_por = ?, fecha_actualizacion = ?
        WHERE ticket_id = ?`,
        args: [
          nuevoEstado ? String(nuevoEstado) : null,
          prioridad ? String(prioridad) : null,
          descripcion !== undefined ? String(descripcion) : null,
          descripcion !== undefined ? String(descripcion) : null,
          user.email, ahora, tk.ticket_id
        ]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Tickets',
        entidadId: String(tk.ticket_id),
        accion: 'EDITAR_TICKET',
        campo: nuevoEstado ? 'estado' : 'datos',
        valorAnterior: String(tk.estado),
        valorNuevo: String(nuevoEstado || tk.estado)
      })
      res.json({ ok: true, ticket_id: tk.ticket_id })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

app.post(
  '/api/tickets/:id/programar',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'JEFE_SOPORTE', 'JEFE_NOC']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })

      const estadoPrev = String(tk.estado || 'Creado')
      if (estadoPrev !== 'Programado') {
        try {
          validarTransicion(estadoPrev, 'Programado', user.rol)
        } catch (vErr: any) {
          return res.status(400).json({ ok: false, error: vErr.message })
        }
      }

      const body = req.body || {}
      const tecnicoId = String(body.tecnicoId || body.tecnico_id || (Array.isArray(body.tecnicoIds) ? body.tecnicoIds.join(',') : '')).trim()
      const fecha = String(body.fecha || body.fecha_programada || hoyBogotaYmd()).trim()
      const hora = String(body.hora || body.hora_programada || '08:00').trim()
      const observacion = String(body.observacion || '').trim()

      let tecnicoNombre = String(body.tecnicoNombre || '').trim()
      if (!tecnicoNombre && tecnicoId) {
        const firstId = tecnicoId.split(/[,;|]+/)[0].trim()
        const tecRes = await db.execute({ sql: 'SELECT nombre FROM tecnicos WHERE tecnico_id = ? LIMIT 1', args: [firstId] })
        tecnicoNombre = String(tecRes.rows[0]?.nombre || firstId)
      }

      const ahora = ahoraBogotaIso()
      const evento = estadoPrev === 'Creado' ? 'PROGRAMADO' : 'REPROGRAMADO'
      const tx = await db.transaction('write')
      try {
        await tx.execute({
          sql: `UPDATE tickets SET
            estado = 'Programado', tecnico_id = ?, tecnico_nombre = ?,
            fecha_programada = ?, hora_programada = ?,
            actualizado_por = ?, fecha_actualizacion = ?
          WHERE ticket_id = ?`,
          args: [tecnicoId || null, tecnicoNombre || null, fecha, hora, user.email, ahora, tk.ticket_id]
        })
        await registrarAsignacion(tx, {
          ticketId: String(tk.ticket_id),
          evento,
          fechaProgramada: fecha,
          horaProgramada: hora,
          tecnicoId,
          tecnicoNombre,
          estadoVisita: 'Por Confirmar',
          observacion,
          creadoPor: user.email
        })
        await registrarCambioAudit(tx, {
          usuarioEmail: user.email,
          entidad: 'Tickets',
          entidadId: String(tk.ticket_id),
          accion: evento,
          campo: 'estado',
          valorAnterior: estadoPrev,
          valorNuevo: 'Programado',
          detalle: `Cuadrilla=${tecnicoNombre || tecnicoId} Fecha=${fecha} ${hora}`
        })
        await tx.commit()
      } catch (e) {
        await tx.rollback()
        throw e
      }

      res.json({ ok: true, ticket_id: tk.ticket_id, estado: 'Programado' })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

app.post(
  '/api/tickets/:id/confirmar-visita',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'SOPORTE', 'NOC', 'JEFE_SOPORTE', 'JEFE_NOC']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })
      if (String(tk.estado) !== 'Programado') {
        return res.status(400).json({ ok: false, error: 'Solo se puede confirmar visita en estado Programado.' })
      }
      await registrarAsignacion(db, {
        ticketId: String(tk.ticket_id),
        evento: 'VISITA_CONFIRMADA',
        fechaProgramada: String(tk.fecha_programada || ''),
        horaProgramada: String(tk.hora_programada || ''),
        tecnicoId: String(tk.tecnico_id || ''),
        tecnicoNombre: String(tk.tecnico_nombre || ''),
        estadoVisita: 'Confirmada',
        observacion: String(req.body?.observacion || 'Visita confirmada'),
        creadoPor: user.email
      })
      res.json({ ok: true, ticket_id: tk.ticket_id, estado_visita: 'Confirmada' })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

app.post(
  '/api/tickets/:id/novedad-visita',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'SOPORTE', 'NOC', 'JEFE_SOPORTE', 'JEFE_NOC', 'TECNICO']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })
      if (String(tk.estado) !== 'Programado') {
        return res.status(400).json({ ok: false, error: 'Solo se puede registrar novedad en estado Programado.' })
      }
      await registrarAsignacion(db, {
        ticketId: String(tk.ticket_id),
        evento: 'VISITA_NOVEDAD',
        fechaProgramada: String(tk.fecha_programada || ''),
        horaProgramada: String(tk.hora_programada || ''),
        tecnicoId: String(tk.tecnico_id || ''),
        tecnicoNombre: String(tk.tecnico_nombre || ''),
        estadoVisita: 'Novedad',
        observacion: String(req.body?.motivo || req.body?.observacion || 'Novedad reportada'),
        creadoPor: user.email
      })
      res.json({ ok: true, ticket_id: tk.ticket_id, estado_visita: 'Novedad' })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

app.post(
  '/api/tickets/:id/posponer',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'SOPORTE', 'NOC', 'JEFE_SOPORTE', 'JEFE_NOC']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })
      const body = req.body || {}
      const estadoDestino = String(body.estadoDestino || '').toUpperCase().includes('POSPONER') ? 'POSPONER' : 'EN_ESPERA'
      try {
        validarTransicion(String(tk.estado), estadoDestino, user.rol)
      } catch (vErr: any) {
        return res.status(400).json({ ok: false, error: vErr.message })
      }
      const seAsistio = body.seAsistio === true || String(body.seAsistio || '').toUpperCase() === 'SI'
      const evento = seAsistio ? 'VISITA_PARCIAL_PENDIENTE' : 'POSPOSICION_PREVENTIVA'
      const motivo = String(body.motivoPendiente || body.motivo || 'Actividad pospuesta').trim()
      const ahora = ahoraBogotaIso()

      const tx = await db.transaction('write')
      try {
        await tx.execute({
          sql: 'UPDATE tickets SET estado = ?, actualizado_por = ?, fecha_actualizacion = ? WHERE ticket_id = ?',
          args: [estadoDestino, user.email, ahora, tk.ticket_id]
        })
        await registrarAsignacion(tx, {
          ticketId: String(tk.ticket_id),
          evento,
          tecnicoId: String(tk.tecnico_id || ''),
          tecnicoNombre: String(tk.tecnico_nombre || ''),
          estadoVisita: seAsistio ? 'Parcial' : 'Pospuesta',
          observacion: motivo,
          evidenciasUrl: String(body.evidenciasUrl || ''),
          creadoPor: user.email
        })
        await registrarCambioAudit(tx, {
          usuarioEmail: user.email,
          entidad: 'Tickets',
          entidadId: String(tk.ticket_id),
          accion: evento,
          campo: 'estado',
          valorAnterior: String(tk.estado),
          valorNuevo: estadoDestino,
          detalle: motivo
        })
        await tx.commit()
      } catch (e) {
        await tx.rollback()
        throw e
      }
      res.json({ ok: true, ticket_id: tk.ticket_id, estado: estadoDestino })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

const handleMarcarAuditar = async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const user = req.user!
    const tk = await buscarTicketDb(req.params.id)
    if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })

    if (user.rol === 'TECNICO') {
      const tecIds = String(tk.tecnico_id || '').toUpperCase().split(/[,;|]+/).map(s => s.trim())
      if (!user.tecnicoId || !tecIds.includes(user.tecnicoId.toUpperCase())) {
        return res.status(403).json({ ok: false, error: 'Solo un técnico de la cuadrilla vigente puede enviar este ticket a Auditoría.' })
      }
    }

    try {
      validarTransicion(String(tk.estado), 'Auditar', user.rol)
    } catch (vErr: any) {
      return res.status(400).json({ ok: false, error: vErr.message })
    }

    const { solucion, procedimiento, observacionCierre, evidenciasUrl } = req.body || {}
    const obs = String(observacionCierre || solucion || '').trim()
    const evUrl = String(evidenciasUrl || '').trim()
    const ahora = ahoraBogotaIso()

    const tx = await db.transaction('write')
    try {
      await tx.execute({
        sql: `UPDATE tickets SET
          estado = 'Auditar',
          solucion = COALESCE(?, solucion),
          procedimiento = COALESCE(?, procedimiento),
          evidencias_url = CASE WHEN ? != '' THEN ? ELSE evidencias_url END,
          actualizado_por = ?, fecha_actualizacion = ?
        WHERE ticket_id = ?`,
        args: [obs || null, procedimiento ? String(procedimiento) : null, evUrl, evUrl, user.email, ahora, tk.ticket_id]
      })
      await registrarAsignacion(tx, {
        ticketId: String(tk.ticket_id),
        evento: 'AUDITORIA_SOLICITADA',
        tecnicoId: String(tk.tecnico_id || ''),
        tecnicoNombre: String(tk.tecnico_nombre || ''),
        observacion: obs || 'Enviado a Auditoría',
        evidenciasUrl: evUrl,
        creadoPor: user.email
      })
      await registrarCambioAudit(tx, {
        usuarioEmail: user.email,
        entidad: 'Tickets',
        entidadId: String(tk.ticket_id),
        accion: 'MARCAR_AUDITAR',
        campo: 'estado',
        valorAnterior: String(tk.estado),
        valorNuevo: 'Auditar',
        detalle: obs
      })
      await tx.commit()
    } catch (e) {
      await tx.rollback()
      throw e
    }
    res.json({ ok: true, ticket_id: tk.ticket_id, estado: 'Auditar' })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
}

app.post(
  '/api/tickets/:id/marcar-auditar',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'SOPORTE', 'NOC', 'JEFE_SOPORTE', 'JEFE_NOC', 'TECNICO']),
  handleMarcarAuditar
)
app.post(
  '/api/tickets/:id/auditar',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'SOPORTE', 'NOC', 'JEFE_SOPORTE', 'JEFE_NOC', 'TECNICO']),
  handleMarcarAuditar
)

const handleAprobarTicket = async (req: AuthenticatedRequest, res: express.Response) => {
  try {
    const user = req.user!
    const tk = await buscarTicketDb(req.params.id)
    if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })

    try {
      validarTransicion(String(tk.estado), 'Cerrado', user.rol)
    } catch (vErr: any) {
      return res.status(400).json({ ok: false, error: vErr.message })
    }

    const baremoActual = Number(tk.puntos_otorgados ?? tk.puntos ?? 0)
    const puntosIn = req.body?.puntos !== undefined && req.body?.puntos !== null ? Number(req.body.puntos) : baremoActual
    if (!Number.isFinite(puntosIn) || puntosIn < 0) {
      return res.status(400).json({ ok: false, error: 'Puntaje inválido.' })
    }
    if (user.rol !== 'ADMIN' && puntosIn > baremoActual + 0.0001) {
      return res.status(403).json({ ok: false, error: `Solo ADMIN puede otorgar más puntos (${puntosIn}) que el baremo (${baremoActual}).` })
    }

    const feedback = String(req.body?.feedback || req.body?.solucion || 'Aprobado en Auditoría').trim()
    const ahora = ahoraBogotaIso()
    const tx = await db.transaction('write')
    try {
      await tx.execute({
        sql: `UPDATE tickets SET
          estado = 'Cerrado', puntos = ?, puntos_otorgados = ?,
          solucion = COALESCE(?, solucion),
          actualizado_por = ?, fecha_actualizacion = ?
        WHERE ticket_id = ?`,
        args: [puntosIn, puntosIn, feedback || null, user.email, ahora, tk.ticket_id]
      })
      await registrarAsignacion(tx, {
        ticketId: String(tk.ticket_id),
        evento: 'AUDITORIA_APROBADA',
        tecnicoId: String(tk.tecnico_id || ''),
        tecnicoNombre: String(tk.tecnico_nombre || ''),
        observacion: feedback,
        puntosOtorgados: puntosIn,
        creadoPor: user.email
      })
      await registrarCambioAudit(tx, {
        usuarioEmail: user.email,
        entidad: 'Tickets',
        entidadId: String(tk.ticket_id),
        accion: 'APROBAR_AUDITORIA',
        campo: 'estado',
        valorAnterior: String(tk.estado),
        valorNuevo: 'Cerrado',
        detalle: `Puntos=${puntosIn} | ${feedback}`
      })
      await syncLiquidacionTicket(tx, String(tk.ticket_id), user.email)
      await tx.commit()
    } catch (e) {
      await tx.rollback()
      throw e
    }
    res.json({ ok: true, ticket_id: tk.ticket_id, estado: 'Cerrado', puntos_otorgados: puntosIn })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
}

app.post('/api/tickets/:id/aprobar', requireAuth, requireRole(['ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION']), handleAprobarTicket)
app.post('/api/tickets/:id/cerrar', requireAuth, requireRole(['ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION']), handleAprobarTicket)

app.post(
  '/api/tickets/:id/rechazar',
  requireAuth,
  requireRole(['ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })

      const tipoRechazo = String(req.body?.tipoRechazo || req.body?.tipo_rechazo || 'TERRENO').trim().toUpperCase()
      const estadoDestino = tipoRechazo === 'DOCUMENTAL' ? 'REVISOR_SOPORTE' : 'PENDIENTE_REPROGRAMACION'
      const evento = tipoRechazo === 'DOCUMENTAL' ? 'RECHAZO_DOCUMENTAL' : 'RECHAZO_REPROGRAMAR'
      try {
        validarTransicion(String(tk.estado), estadoDestino, user.rol)
      } catch (vErr: any) {
        return res.status(400).json({ ok: false, error: vErr.message })
      }

      const motivo = String(req.body?.motivo || 'Rechazado en Auditoría').trim()
      const ahora = ahoraBogotaIso()
      const tx = await db.transaction('write')
      try {
        await tx.execute({
          sql: `UPDATE tickets SET estado = ?, motivo_falla = ?, actualizado_por = ?, fecha_actualizacion = ? WHERE ticket_id = ?`,
          args: [estadoDestino, motivo, user.email, ahora, tk.ticket_id]
        })
        await registrarAsignacion(tx, {
          ticketId: String(tk.ticket_id),
          evento,
          tecnicoId: String(tk.tecnico_id || ''),
          tecnicoNombre: String(tk.tecnico_nombre || ''),
          observacion: motivo,
          creadoPor: user.email
        })
        await registrarCambioAudit(tx, {
          usuarioEmail: user.email,
          entidad: 'Tickets',
          entidadId: String(tk.ticket_id),
          accion: evento,
          campo: 'estado',
          valorAnterior: String(tk.estado),
          valorNuevo: estadoDestino,
          detalle: motivo
        })
        await tx.commit()
      } catch (e) {
        await tx.rollback()
        throw e
      }
      res.json({ ok: true, ticket_id: tk.ticket_id, estado: estadoDestino })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

app.post(
  '/api/tickets/:id/subsanar',
  requireAuth,
  requireRole(['ADMIN', 'SOPORTE', 'NOC', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })
      try {
        validarTransicion(String(tk.estado), 'Auditar', user.rol)
      } catch (vErr: any) {
        return res.status(400).json({ ok: false, error: vErr.message })
      }
      const evUrl = String(req.body?.evidenciasUrl || '').trim()
      if (evUrl && !/^https:\/\//i.test(evUrl)) {
        return res.status(400).json({ ok: false, error: 'La URL de evidencia debe iniciar con https://' })
      }
      const obs = String(req.body?.observacion || 'Evidencias subsanadas').trim()
      const ahora = ahoraBogotaIso()
      const prevEv = String(tk.evidencias_url || '').trim()
      const nuevasEv = prevEv && evUrl ? `${prevEv}\n${evUrl}` : (evUrl || prevEv)

      const tx = await db.transaction('write')
      try {
        await tx.execute({
          sql: `UPDATE tickets SET estado = 'Auditar', evidencias_url = ?, actualizado_por = ?, fecha_actualizacion = ? WHERE ticket_id = ?`,
          args: [nuevasEv, user.email, ahora, tk.ticket_id]
        })
        await registrarAsignacion(tx, {
          ticketId: String(tk.ticket_id),
          evento: 'SUBSANACION_EVIDENCIAS',
          tecnicoId: String(tk.tecnico_id || ''),
          tecnicoNombre: String(tk.tecnico_nombre || ''),
          observacion: obs,
          evidenciasUrl: evUrl,
          creadoPor: user.email
        })
        await registrarCambioAudit(tx, {
          usuarioEmail: user.email,
          entidad: 'Tickets',
          entidadId: String(tk.ticket_id),
          accion: 'SUBSANAR_EVIDENCIAS',
          campo: 'estado',
          valorAnterior: String(tk.estado),
          valorNuevo: 'Auditar',
          detalle: obs
        })
        await tx.commit()
      } catch (e) {
        await tx.rollback()
        throw e
      }
      res.json({ ok: true, ticket_id: tk.ticket_id, estado: 'Auditar' })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

app.post(
  '/api/tickets/:id/cancelar',
  requireAuth,
  requireRole(['ADMIN']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tk = await buscarTicketDb(req.params.id)
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })
      try {
        validarTransicion(String(tk.estado), 'Cancelado', user.rol, { permitirCancelacionCerrado: true })
      } catch (vErr: any) {
        return res.status(400).json({ ok: false, error: vErr.message })
      }
      const motivo = String(req.body?.motivo || 'Cancelación administrativa').trim()
      const ahora = ahoraBogotaIso()

      const tx = await db.transaction('write')
      try {
        await tx.execute({
          sql: `UPDATE tickets SET estado = 'Cancelado', puntos = 0, puntos_otorgados = 0, motivo_falla = ?, actualizado_por = ?, fecha_actualizacion = ? WHERE ticket_id = ?`,
          args: [motivo, user.email, ahora, tk.ticket_id]
        })
        await registrarCambioAudit(tx, {
          usuarioEmail: user.email,
          entidad: 'Tickets',
          entidadId: String(tk.ticket_id),
          accion: 'CANCELAR_TICKET',
          campo: 'estado',
          valorAnterior: String(tk.estado),
          valorNuevo: 'Cancelado',
          detalle: motivo
        })
        await syncLiquidacionTicket(tx, String(tk.ticket_id), user.email)
        await tx.commit()
      } catch (e) {
        await tx.rollback()
        throw e
      }
      res.json({ ok: true, ticket_id: tk.ticket_id, estado: 'Cancelado', puntos_otorgados: 0 })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

app.post(
  '/api/tickets/prioridad-lote',
  requireAuth,
  requireRole(['ADMIN', 'PROGRAMACION', 'JEFE_SOPORTE', 'JEFE_NOC']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const { ticketIds, prioridad } = req.body || {}
      if (!Array.isArray(ticketIds) || ticketIds.length === 0) {
        return res.status(400).json({ ok: false, error: 'Debe proporcionar al menos un ticketId.' })
      }
      const prio = String(prioridad || '').trim()
      if (!prio) {
        return res.status(400).json({ ok: false, error: 'Debe especificar la prioridad destino.' })
      }
      for (const id of ticketIds) {
        await db.execute({
          sql: "UPDATE tickets SET prioridad = ? WHERE (ticket_id = ? OR numero_ticket = ?) AND estado != 'Cancelado'",
          args: [prio, String(id), String(id)]
        })
      }
      res.json({ ok: true, actualizados: ticketIds.length, prioridad: prio })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// Notificaciones In-App (config_notificaciones + asignaciones + tickets activos)
app.get('/api/notificaciones', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!
    const cfgRes = await db.execute('SELECT clave, valor FROM config_notificaciones')
    const tkRes = await db.execute("SELECT * FROM tickets WHERE estado NOT IN ('Cerrado', 'Cancelado') ORDER BY fecha_actualizacion DESC LIMIT 100")
    const asigRes = await db.execute('SELECT * FROM asignaciones ORDER BY fecha_registro DESC LIMIT 100')

    const lastAsig = new Map<string, any>()
    for (const a of asigRes.rows as any[]) {
      if (a.ticket_id && !lastAsig.has(a.ticket_id)) lastAsig.set(a.ticket_id, a)
    }

    const notificaciones: any[] = []
    for (const tk of tkRes.rows as any[]) {
      const est = String(tk.estado || '')
      if (user.rol === 'TECNICO') {
        const ids = String(tk.tecnico_id || '').toUpperCase().split(/[,;|]+/).map(s => s.trim())
        if (!user.tecnicoId || !ids.includes(user.tecnicoId.toUpperCase())) continue
      }
      if (['PENDIENTE_REPROGRAMACION', 'REVISOR_SOPORTE', 'Auditar', 'Programado'].includes(est)) {
        const a = lastAsig.get(tk.ticket_id)
        notificaciones.push({
          id: `N-${tk.ticket_id}-${est}`,
          ticket_id: tk.ticket_id,
          estado_ticket: est,
          entidad: tk.entidad_nombre || tk.cliente_nombre,
          titulo: `Orden ${tk.ticket_id}`,
          mensaje: a?.observacion || tk.descripcion || `Estado actual: ${est}`,
          critica: String(tk.prioridad || '').toLowerCase().includes('crit') || est === 'PENDIENTE_REPROGRAMACION',
          fecha: a?.fecha_registro || tk.fecha_actualizacion || tk.fecha_creacion
        })
      }
    }

    res.json({
      ok: true,
      rol: user.rol,
      config: cfgRes.rows,
      notificaciones
    })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// Auditoría del sistema (solo ADMIN)
app.get('/api/auditoria', requireAuth, requireRole(['ADMIN']), async (req: AuthenticatedRequest, res) => {
  try {
    const limite = Math.min(500, Math.max(1, Number(req.query.limite || 100)))
    const r = await db.execute({
      sql: 'SELECT * FROM registro_cambios ORDER BY fecha DESC LIMIT ?',
      args: [limite]
    })
    res.json({ ok: true, total: r.rows.length, registros: r.rows })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// 2. Tecnicos
app.get('/api/tecnicos', async (req, res) => {
  try {
    const result = await db.execute('SELECT * FROM tecnicos WHERE activo = 1 ORDER BY nombre ASC')
    res.json(result.rows)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

// 3. Bodega Despachos (100% SQLite real — paridad con Modulo_Bodega.gs)
function sanearFechaBodega(raw: unknown): string {
  if (!raw) return ''
  const str = String(raw).trim()
  if (!str || str.includes('1899-12-30')) return ''
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/i.test(str)) {
    const dIso = new Date(str)
    if (!Number.isNaN(dIso.getTime())) {
      const parts = new Intl.DateTimeFormat('en-CA', {
        timeZone: 'America/Bogota',
        year: 'numeric',
        month: '2-digit',
        day: '2-digit'
      }).format(dIso)
      if (Number(parts.slice(0, 4)) <= 1900) return ''
      return parts
    }
  }
  const m = str.match(/^(\d{4}-\d{2}-\d{2})/)
  if (m) return Number(m[1].slice(0, 4)) <= 1900 ? '' : m[1]
  const mDmy = str.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{4})/)
  if (mDmy) {
    const yyyy = Number(mDmy[3])
    if (yyyy <= 1900) return ''
    return `${yyyy}-${mDmy[2].padStart(2, '0')}-${mDmy[1].padStart(2, '0')}`
  }
  return ''
}

function sanearHoraBodega(raw: unknown): string {
  if (!raw) return ''
  let str = String(raw).trim()
  if (!str) return ''
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}.*(Z|[+-]\d{2}:?\d{2})$/i.test(str)) {
    const dIso = new Date(str)
    if (!Number.isNaN(dIso.getTime())) {
      return new Intl.DateTimeFormat('en-GB', {
        timeZone: 'America/Bogota',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      }).format(dIso)
    }
  }
  str = str.replace(/1899-12-30[ T]?/g, '').trim()
  const mRange = str.match(/(\d{1,2}:\d{2})\s*-\s*(\d{1,2}:\d{2})/)
  if (mRange) return `${mRange[1]} - ${mRange[2]}`
  const m = str.match(/(\d{1,2}:\d{2})/)
  return m ? m[1] : str
}

function canonUnidadBodega(unidadRaw: unknown, nombreRaw: unknown): string {
  const rawOrig = String(unidadRaw || '').toUpperCase().trim()
  const raw = rawOrig || (/cable|fibra/i.test(String(nombreRaw || '')) ? 'MTS' : 'UND')
  if (raw === 'M' || raw === 'MT' || raw === 'METROS' || raw === 'METRO') return 'MTS'
  if (['U', 'UN', 'UNID', 'UNIDAD', 'UNIDADES', 'UND.'].includes(raw)) return 'UND'
  if (raw === 'KITS' || raw === 'JUEGO') return 'KIT'
  return raw || 'UND'
}

function parseMaterialesTicket(rawMat: unknown, procRaw: unknown): any[] {
  if (rawMat) {
    try {
      const parsed = typeof rawMat === 'string' ? JSON.parse(rawMat) : rawMat
      if (Array.isArray(parsed)) return parsed
    } catch {}
  }
  const proc = String(procRaw || '')
  const matMatch = proc.match(/Materiales:\s*([^|]+)/i)
  if (!matMatch) return []
  return matMatch[1]
    .split(',')
    .map(s => s.trim())
    .filter(Boolean)
    .map(item => {
      const qtyMatch = item.match(/^(.*?)\s+x(\d+(?:\.\d+)?)$/i)
      return qtyMatch
        ? { nombre: qtyMatch[1].trim(), cantidad: Number(qtyMatch[2]), unidad: '' }
        : { nombre: item, cantidad: 1, unidad: '' }
    })
}

async function consultarDespachosBodegaLocal(params: {
  modo?: string
  fechaInicio?: string
  fechaFin?: string
  fecha?: string
  agrupacion?: string
}) {
  const strHoy = hoyBogotaYmd()
  const strManana = new Date(new Date(`${strHoy}T12:00:00Z`).getTime() + 86400000).toISOString().slice(0, 10)
  const esYmd = (s: unknown) => /^\d{4}-\d{2}-\d{2}$/.test(String(s || '').trim())

  const modo = String(params.modo || 'manana').toLowerCase().trim()
  let fInicio = strManana
  let fFin = strManana

  if (modo === 'hoy') {
    fInicio = strHoy
    fFin = strHoy
  } else if (modo === 'manana') {
    fInicio = strManana
    fFin = strManana
  } else if (modo === 'rango' || modo === 'historial') {
    fInicio = esYmd(params.fechaInicio) ? String(params.fechaInicio).trim() : (modo === 'historial' ? '' : '2020-01-01')
    fFin = esYmd(params.fechaFin) ? String(params.fechaFin).trim() : (modo === 'historial' ? '' : strHoy)
  } else if (modo === 'cola' || modo === 'todos') {
    fInicio = ''
    fFin = ''
  } else if (esYmd(params.fechaInicio) || esYmd(params.fecha)) {
    const f = String(params.fechaInicio || params.fecha).trim()
    fInicio = f
    fFin = esYmd(params.fechaFin) ? String(params.fechaFin).trim() : f
  }

  const [ticketsRes, asigRes, tecRes, matRes] = await Promise.all([
    db.execute('SELECT * FROM tickets ORDER BY rowid DESC'),
    db.execute('SELECT * FROM asignaciones ORDER BY fecha_registro ASC, rowid ASC'),
    db.execute('SELECT tecnico_id, nombre, cuadrilla FROM tecnicos'),
    db.execute('SELECT material_id, codigo_item, nombre, categoria, unidad, stock_actual, tecnologia FROM bodega_materiales')
  ])

  const tecnicosById = new Map<string, any>()
  const tecnicosByNom = new Map<string, any>()
  for (const tc of tecRes.rows as any[]) {
    if (tc.tecnico_id) tecnicosById.set(String(tc.tecnico_id).trim().toUpperCase(), tc)
    if (tc.nombre) tecnicosByNom.set(String(tc.nombre).trim().toUpperCase(), tc)
  }

  const matById = new Map<string, any>()
  const matByNom = new Map<string, any>()
  for (const m of matRes.rows as any[]) {
    const mid = m.material_id || m.codigo_item
    if (mid) matById.set(String(mid).trim().toUpperCase(), m)
    if (m.nombre) matByNom.set(String(m.nombre).trim().toLowerCase(), m)
  }

  const ultimaAsigPorTicket = new Map<string, any>()
  const ultimaTsPorTicket = new Map<string, number>()
  const eventosSinAsig = new Set(['EVIDENCIAS_REEMPLAZADAS', 'CAMBIO_ESTADO_ADMIN', 'CANCELACION_ADMIN', 'SUBSANACION_EVIDENCIAS'])
  for (const a of asigRes.rows as any[]) {
    if (!a?.ticket_id) continue
    const tid = String(a.ticket_id).trim()
    const fA = sanearFechaBodega(a.fecha_programada)
    const hA = sanearHoraBodega(a.hora_programada)
    const evtA = String(a.evento || '').trim()
    if (eventosSinAsig.has(evtA.toUpperCase()) && !fA && !String(a.tecnico_id || '').trim()) continue
    const rawTs = String(a.fecha_registro || '').trim()
    const tsA = rawTs ? (new Date(rawTs.includes('T') ? rawTs : `${rawTs.replace(' ', 'T')}-05:00`).getTime() || 0) : 0
    const prev = ultimaAsigPorTicket.get(tid)
    const prevTs = ultimaTsPorTicket.get(tid)
    const esMismoLote =
      prev &&
      prevTs !== undefined &&
      Math.abs(tsA - prevTs) <= 2000 &&
      evtA === String(prev.evento || '') &&
      fA === prev.fecha_programada &&
      hA === prev.hora_programada

    if (prevTs === undefined || (!esMismoLote && tsA >= prevTs)) {
      ultimaTsPorTicket.set(tid, tsA)
      const tecnicosNom = a.tecnico_nombre ? String(a.tecnico_nombre).split(',').map((s: string) => s.trim()).filter(Boolean) : []
      const tecnicosId = a.tecnico_id ? String(a.tecnico_id).split(/[,;\s]+/).map((s: string) => s.trim()).filter(Boolean) : []
      ultimaAsigPorTicket.set(tid, {
        evento: evtA,
        fecha_programada: fA,
        hora_programada: hA,
        tecnicosNom,
        tecnicosId,
        tecnico_nombre: tecnicosNom.join(', '),
        tecnico_id: tecnicosId.join(', ')
      })
    } else if (esMismoLote && prev) {
      if (a.tecnico_nombre) {
        for (const n of String(a.tecnico_nombre).split(',').map((s: string) => s.trim()).filter(Boolean)) {
          if (!prev.tecnicosNom.includes(n)) prev.tecnicosNom.push(n)
        }
      }
      if (a.tecnico_id) {
        for (const id of String(a.tecnico_id).split(/[,;\s]+/).map((s: string) => s.trim()).filter(Boolean)) {
          if (!prev.tecnicosId.includes(id)) prev.tecnicosId.push(id)
        }
      }
      prev.tecnico_nombre = prev.tecnicosNom.join(', ')
      prev.tecnico_id = prev.tecnicosId.join(', ')
    }
  }

  const despachos: any[] = []
  let totalEnCola = 0

  for (const t of ticketsRes.rows as any[]) {
    if (!t?.ticket_id) continue
    const tid = String(t.ticket_id).trim()
    const asig = ultimaAsigPorTicket.get(tid)

    let listaMateriales = parseMaterialesTicket(t.materiales, t.procedimiento)
    const actNom = String(t.actividad_nombre || t.actividad || 'Actividad Técnica')
    const desc = String(t.descripcion || t.procedimiento || '')
    const actUpper = actNom.toUpperCase()
    const descUpper = desc.toUpperCase()

    const esRetiro =
      descUpper.includes('RETIRO BODEGA') ||
      actUpper.includes('DESINSTAL') ||
      listaMateriales.some((m: any) => m && (m.es_retiro || m.id === 'RETIRO-BODEGA' || String(m.unidad || '').toUpperCase() === 'RETIRO'))

    const est = String(t.estado || '').trim()
    const estUpper = est.toUpperCase()
    const tieneFaltaMaterial =
      estUpper === 'PENDIENTE_REPROGRAMACION' ||
      (asig && String(asig.evento || '').toUpperCase() === 'FALTA_MATERIAL')

    const fProgRaw = (asig && asig.fecha_programada) || t.fecha_programada
    const fProg = sanearFechaBodega(fProgRaw) || (esRetiro ? (fInicio || strHoy) : '')

    if ((listaMateriales.length > 0 || esRetiro || tieneFaltaMaterial) && !['CERRADO', 'CANCELADO'].includes(estUpper)) {
      totalEnCola++
    }

    if (modo === 'cola' || modo === 'todos') {
      if (['CERRADO', 'CANCELADO'].includes(estUpper)) continue
      if (listaMateriales.length === 0 && !esRetiro && !tieneFaltaMaterial) continue
    } else if (modo === 'historial') {
      if (estUpper !== 'CERRADO') continue
      if (listaMateriales.length === 0 && !esRetiro) continue
      if (fInicio || fFin) {
        const fCheck = fProg || sanearFechaBodega(t.fecha_actualizacion) || sanearFechaBodega(t.fecha_creacion)
        if (!fCheck || (fInicio && fCheck < fInicio) || (fFin && fCheck > fFin)) continue
      }
    } else if (modo === 'rango') {
      if (estUpper === 'CANCELADO') continue
      const fCheck = fProg || sanearFechaBodega(t.fecha_creacion)
      if (fInicio && (!fCheck || fCheck < fInicio || fCheck > fFin)) continue
    } else {
      if (!fProg) continue
      if (!esRetiro && (fProg < fInicio || fProg > fFin)) continue
      if (esRetiro && fProgRaw && (fProg < fInicio || fProg > fFin)) continue
      if (estUpper !== 'PROGRAMADO' && !(esRetiro && ['CREADO', 'PENDIENTE'].includes(estUpper))) continue
    }

    if (esRetiro && listaMateriales.length === 0) {
      listaMateriales = [{ id: 'RETIRO-BODEGA', nombre: 'RETIRO EN SITIO: Materiales / equipos por recibir en Bodega', cantidad: 1, unidad: 'RETIRO', es_retiro: true }]
    }

    if (listaMateriales.length === 0 && !tieneFaltaMaterial) continue

    const materialesEnriquecidos = listaMateriales.map((m: any) => {
      const mid = m.id ? String(m.id).trim().toUpperCase() : ''
      const mnom = m.nombre ? String(m.nombre).trim().toLowerCase() : ''
      const cat = matById.get(mid) || matByNom.get(mnom)
      const unidad = canonUnidadBodega(m.unidad || cat?.unidad, m.nombre || cat?.nombre)
      const familia = String(m.familia || cat?.categoria || cat?.tecnologia || 'General').trim()
      return {
        id: String(m.id || cat?.material_id || ''),
        nombre: String(m.nombre || cat?.nombre || 'Material'),
        cantidad: Number(m.cantidad ?? 1) || 0,
        unidad,
        familia,
        stock_disponible: Number(cat?.stock_actual ?? 0),
        es_retiro: !!(m.es_retiro || mid === 'RETIRO-BODEGA' || unidad === 'RETIRO')
      }
    })

    const rawTecId = String((asig && asig.tecnico_id) || t.tecnico_id || '').trim()
    const rawTecNom = String((asig && asig.tecnico_nombre) || t.tecnico_nombre || '').trim()
    const firstTecId = rawTecId.split(/[,;\s]+/).filter(Boolean)[0]?.toUpperCase() || ''
    const tecMeta = (firstTecId && tecnicosById.get(firstTecId)) || (rawTecNom && tecnicosByNom.get(rawTecNom.toUpperCase()))
    const tecNom = rawTecNom || tecMeta?.nombre || (esRetiro ? 'PENDIENTE ASIGNAR CUADRILLA' : 'Sin asignar')
    const tecId = rawTecId || tecMeta?.tecnico_id || ''
    const hProg = sanearHoraBodega((asig && asig.hora_programada) || t.hora_programada) || (esRetiro ? 'Por agendar' : '')
    const entidadNombre = String(t.entidad_nombre || t.cliente_nombre || 'ENTIDAD')

    despachos.push({
      ticket_id: tid,
      codigo: String(t.numero_ticket || tid),
      estado: est,
      es_retiro: esRetiro,
      entidad_id: String(t.entidad_id || t.cliente_id || ''),
      entidad_nombre: entidadNombre,
      cliente_nombre: entidadNombre,
      tipo_entidad: String(t.tipo_entidad || ''),
      tipo_ticket: String(t.tipo_ticket || t.tipo_servicio || ''),
      prioridad: String(t.prioridad || 'Media'),
      zona: String(t.zona || ''),
      municipio: String(t.municipio || ''),
      fecha_creacion: String(t.fecha_creacion || ''),
      actividad_nombre: actNom,
      descripcion: desc,
      proposito: actNom + (desc ? ` — ${desc}` : ''),
      fecha_programada: fProg,
      hora_programada: hProg,
      tecnico_id: tecId,
      tecnico_nombre: tecNom,
      cuadrilla: String(tecMeta?.cuadrilla || ''),
      materiales: materialesEnriquecidos,
      cantidad_total_materiales: materialesEnriquecidos.reduce((sum: number, item: any) => sum + (Number(item.cantidad) || 0), 0)
    })
  }

  let totalEquiposUnd = 0
  let totalMetrosCable = 0
  const setTecnicos = new Set<string>()
  const pickingMap = new Map<string, { nombre: string; unidad: string; cantidad: number; familia: string }>()
  const gruposTecnicoMap = new Map<string, any>()

  for (const d of despachos) {
    if (d.tecnico_id) {
      for (const id of String(d.tecnico_id).split(/[,;\s]+/).map((s: string) => s.trim()).filter(Boolean)) {
        setTecnicos.add(id.toUpperCase())
      }
    } else if (d.tecnico_nombre && d.tecnico_nombre !== 'Sin asignar' && d.tecnico_nombre !== 'PENDIENTE ASIGNAR CUADRILLA') {
      for (const n of String(d.tecnico_nombre).split(',').map((s: string) => s.trim()).filter(Boolean)) {
        setTecnicos.add(n.toUpperCase())
      }
    }

    const gKey = d.tecnico_nombre || 'Sin asignar'
    if (!gruposTecnicoMap.has(gKey)) {
      gruposTecnicoMap.set(gKey, {
        tecnicoId: d.tecnico_id || '',
        tecnicoNombre: gKey,
        cuadrilla: d.cuadrilla || '',
        totalMateriales: 0,
        ticketsCount: 0,
        itemsMap: new Map<string, any>()
      })
    }
    const gTec = gruposTecnicoMap.get(gKey)
    gTec.ticketsCount++

    for (const m of d.materiales || []) {
      if (m.es_retiro) continue
      const cant = Number(m.cantidad) || 0
      const und = String(m.unidad || 'UND').toUpperCase().trim()
      if (und === 'MTS') {
        totalMetrosCable += cant
      } else {
        totalEquiposUnd += cant
      }

      const normNom = String(m.nombre || 'Material').replace(/\s+/g, ' ').trim()
      const pkKey = `${normNom.toUpperCase()}||${und}`
      const existingPk = pickingMap.get(pkKey)
      if (existingPk) {
        existingPk.cantidad += cant
      } else {
        pickingMap.set(pkKey, {
          nombre: String(m.nombre || normNom),
          unidad: und,
          cantidad: cant,
          familia: String(m.familia || 'General')
        })
      }

      gTec.totalMateriales += cant
      const existingTecItem = gTec.itemsMap.get(pkKey)
      if (existingTecItem) {
        existingTecItem.cantidadRequerida += cant
      } else {
        gTec.itemsMap.set(pkKey, {
          codigo: m.id || '',
          nombre: m.nombre,
          unidad: und,
          familia: m.familia || 'General',
          cantidadRequerida: cant,
          stockDisponible: Number(m.stock_disponible || 0)
        })
      }
    }
  }

  const consolidadoPicking = Array.from(pickingMap.values()).sort(
    (a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre)
  )

  const porTecnico = Array.from(gruposTecnicoMap.values()).map(g => ({
    tecnicoId: g.tecnicoId,
    tecnicoNombre: g.tecnicoNombre,
    cuadrilla: g.cuadrilla,
    totalMateriales: g.totalMateriales,
    ticketsCount: g.ticketsCount,
    items: Array.from(g.itemsMap.values())
  }))

  const porTicket = despachos.map(d => ({
    ticketId: d.ticket_id,
    numeroTicket: d.codigo,
    cliente: d.cliente_nombre,
    tecnicoNombre: d.tecnico_nombre,
    estado: d.estado,
    fechaProgramada: d.fecha_programada,
    items: (d.materiales || []).map((m: any) => ({
      codigo: m.id || '',
      nombre: m.nombre,
      unidad: m.unidad,
      cantidadRequerida: Number(m.cantidad) || 0
    }))
  }))

  return {
    exito: true,
    ok: true,
    modo,
    modoVista: modo,
    agrupacion: String(params.agrupacion || 'tecnico'),
    fecha_filtro_inicio: fInicio,
    fecha_filtro_fin: fFin,
    fechaFiltro: fInicio || (modo === 'cola' ? 'En Cola' : strHoy),
    kpis: {
      ticketsEnCola: totalEnCola,
      ticketsProgramados: despachos.length,
      totalTickets: despachos.length,
      cuadrillas: setTecnicos.size,
      tecnicosConDespacho: setTecnicos.size,
      totalTecnicos: setTecnicos.size,
      totalUnidades: totalEquiposUnd,
      totalEquiposUnd,
      totalUnidadesMaterial: totalEquiposUnd,
      cableadoMts: totalMetrosCable,
      totalMetrosCable
    },
    total_despachos: despachos.length,
    total_con_materiales: despachos.length,
    total_en_cola: totalEnCola,
    total_unidades: totalEquiposUnd,
    total_metros: totalMetrosCable,
    total_tecnicos: setTecnicos.size,
    consolidadoPicking,
    despachos,
    porTecnico,
    porTicket
  }
}

app.get('/api/bodega/despachos', async (req, res) => {
  try {
    const payload = await consultarDespachosBodegaLocal({
      modo: req.query.modo as string | undefined,
      fechaInicio: req.query.fechaInicio as string | undefined,
      fechaFin: req.query.fechaFin as string | undefined,
      fecha: req.query.fecha as string | undefined,
      agrupacion: req.query.agrupacion as string | undefined
    })
    res.json(payload)
  } catch (err: any) {
    res.status(500).json({ exito: false, ok: false, error: err.message })
  }
})

app.get('/api/bodega/resumen', async (req, res) => {
  try {
    const payload = await consultarDespachosBodegaLocal({
      modo: (req.query.modo as string | undefined) || 'cola',
      fechaInicio: req.query.fechaInicio as string | undefined,
      fechaFin: req.query.fechaFin as string | undefined,
      fecha: req.query.fecha as string | undefined,
      agrupacion: req.query.agrupacion as string | undefined
    })
    res.json(payload)
  } catch (err: any) {
    res.status(500).json({ exito: false, ok: false, error: err.message })
  }
})

app.post('/api/bodega/reportar-falta', async (req, res) => {
  try {
    const { ticketId, motivo } = req.body
    await db.execute({
      sql: `UPDATE tickets SET 
            estado = 'PENDIENTE_REPROGRAMACION', 
            motivo_falla = ? 
            WHERE ticket_id = ? OR numero_ticket = ?`,
      args: [motivo ?? 'Falta de material en bodega', ticketId, ticketId]
    })
    res.json({ exito: true })
  } catch (err: any) {
    res.status(500).json({ exito: false, error: err.message })
  }
})

// 4. Frecuencias RF (Algoritmo Canónico de Modulo_Frecuencias.gs)
function detectarColisionesRF(frecuencias: any[]) {
  if (!Array.isArray(frecuencias) || frecuencias.length === 0) return []

  return frecuencias.map((a, idxA) => {
    const estaActivoA = String(a.activo || 'SI').toUpperCase() === 'SI'
    const canalA = Number(a.ancho_mhz || a.canal_mhz || 20)
    const frecA = Number(a.frecuencia_mhz || 0)
    const iniA = frecA - (canalA / 2)
    const finA = frecA + (canalA / 2)

    if (!estaActivoA) {
      return {
        ...a,
        frecuencia_id: a.radio_id,
        ap_nombre: a.ap_ptp_nombre,
        canal_mhz: canalA,
        ini_mhz: iniA,
        fin_mhz: finA,
        esta_activo: false,
        colisiones: [],
        tiene_colision: false,
        tiene_advertencia: false,
        nivel_alerta: 'APAGADO',
        estado_colision: 'Apagado'
      }
    }

    const colisiones: any[] = []

    frecuencias.forEach((b, idxB) => {
      if (idxA === idxB) return
      const estaActivoB = String(b.activo || 'SI').toUpperCase() === 'SI'
      if (!estaActivoB) return

      const canalB = Number(b.ancho_mhz || b.canal_mhz || 20)
      const frecB = Number(b.frecuencia_mhz || 0)
      const iniB = frecB - (canalB / 2)
      const finB = frecB + (canalB / 2)

      const solapMin = Math.max(iniA, iniB)
      const solapMax = Math.min(finA, finB)
      const solapMHz = Math.max(0, solapMax - solapMin)

      if (solapMHz > 0) {
        const canalMasAngosto = Math.min(canalA, canalB)
        const limiteLeve = canalMasAngosto * 0.5
        const esCritico = solapMHz > limiteLeve
        const esMismaFrecuencia = Math.abs(frecA - frecB) < 0.1

        colisiones.push({
          ap_objetivo: b.ap_ptp_nombre || b.ap_nombre,
          ap_nombre: b.ap_ptp_nombre || b.ap_nombre,
          frecuencia_objetivo: frecB,
          canal_objetivo: canalB,
          solapamiento_mhz: solapMHz,
          delta_frecuencia_mhz: solapMHz,
          limite_leve_mhz: limiteLeve,
          rango_solapamiento: [solapMin, solapMax],
          severidad: esCritico ? 'ROJO' : 'NARANJA',
          tipo: esMismaFrecuencia ? 'FRECUENCIA_DUPLICADA' : (esCritico ? 'COLISION_CRITICA' : 'SOLAPAMIENTO_LEVE')
        })
      }
    })

    const tieneRojo = colisiones.some(c => c.severidad === 'ROJO')
    const tieneNaranja = colisiones.some(c => c.severidad === 'NARANJA')
    const nivelAlerta = tieneRojo ? 'ROJO' : (tieneNaranja ? 'NARANJA' : 'VERDE')

    return {
      ...a,
      frecuencia_id: a.radio_id,
      ap_nombre: a.ap_ptp_nombre,
      canal_mhz: canalA,
      ini_mhz: iniA,
      fin_mhz: finA,
      esta_activo: true,
      colisiones: colisiones,
      tiene_colision: colisiones.length > 0,
      tiene_advertencia: tieneNaranja,
      nivel_alerta: nivelAlerta,
      estado_colision: tieneRojo ? 'Colisión Crítica' : (tieneNaranja ? 'Colisión Leve' : 'Limpio')
    }
  })
}

function hoyColombiaYMD() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date())
}

function calcularBandaUniiServer(frec: number) {
  if (frec >= 5050 && frec < 5350) return 'UNII-1/2A'
  if (frec >= 5350 && frec <= 5725) return 'UNII-2C DFS'
  if (frec > 5725 && frec <= 5850) return 'UNII-3'
  return 'UNII-5 / 6G'
}

// ============================================================
// 4. FRECUENCIAS RF (TORRES, ESPECTRO, CRUD AP/PTP, TOGGLE)
// ============================================================

app.get('/api/frecuencias/torres', async (_req, res) => {
  try {
    const nodosRes = await db.execute('SELECT * FROM rf_nodos ORDER BY nombre ASC')
    const radiosRes = await db.execute('SELECT * FROM rf_radios ORDER BY radio_id ASC')

    const radiosPorNodo = new Map<string, any[]>()
    radiosRes.rows.forEach(r => {
      const n = String(r.nodo_nombre || '').trim().toUpperCase()
      if (!n) return
      if (!radiosPorNodo.has(n)) radiosPorNodo.set(n, [])
      radiosPorNodo.get(n)!.push(r)
    })

    const seen = new Set<string>()
    const torres: any[] = []

    const pushTorre = (nodo_id: any, nombre: string, municipio: string, tipo: string) => {
      const listaRadios = radiosPorNodo.get(nombre) || []
      let colisiones_rojo = 0
      let advertencias_naranja = 0
      if (listaRadios.length > 0) {
        const analizados = detectarColisionesRF(listaRadios)
        colisiones_rojo = analizados.filter(a => a.nivel_alerta === 'ROJO').length
        advertencias_naranja = analizados.filter(a => a.nivel_alerta === 'NARANJA').length
      }
      torres.push({
        nodo_id,
        nombre,
        municipio: municipio || 'SANTANDER',
        tipo: tipo || 'TORRE',
        total_radios: listaRadios.length,
        colisiones_rojo,
        advertencias_naranja
      })
    }

    nodosRes.rows.forEach(n => {
      const nombre = String(n.nombre || '').trim().toUpperCase()
      if (!nombre || seen.has(nombre)) return
      seen.add(nombre)
      pushTorre(n.nodo_id, nombre, String(n.municipio || 'SANTANDER'), String(n.tipo || 'TORRE'))
    })

    radiosPorNodo.forEach((_, nombre) => {
      if (!seen.has(nombre)) {
        seen.add(nombre)
        pushTorre(nombre, nombre, 'SANTANDER', 'TORRE')
      }
    })

    torres.sort((a, b) => {
      if (b.total_radios !== a.total_radios) return b.total_radios - a.total_radios
      return a.nombre.localeCompare(b.nombre)
    })

    res.json({ ok: true, torres })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/frecuencias/torres', async (req, res) => {
  try {
    const nombre = String(req.body.nombre || '').trim().toUpperCase()
    const municipio = String(req.body.municipio || 'SANTANDER').trim().toUpperCase()
    const tipo = String(req.body.tipo || req.body.infraestructura || 'TORRES').trim().toUpperCase()
    if (!nombre) return res.status(400).json({ ok: false, error: 'Nombre de torre requerido' })
    const id = 'NODO-' + Date.now()
    await db.execute({
      sql: 'INSERT OR IGNORE INTO rf_nodos (nodo_id, nombre, municipio, tipo) VALUES (?, ?, ?, ?)',
      args: [id, nombre, municipio, tipo]
    })
    res.json({ ok: true, nodo_id: id, nombre, municipio, tipo })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.get('/api/frecuencias/espectro', async (req, res) => {
  try {
    const torre = String((req.query.torreId as string) || 'TORRE PLAYON').trim().toUpperCase()
    const result = await db.execute({
      sql: 'SELECT * FROM rf_radios WHERE nodo_nombre = ? ORDER BY radio_id ASC',
      args: [torre]
    })

    const radiosConColisiones = detectarColisionesRF(result.rows)

    const criticas = radiosConColisiones.filter(r => r.nivel_alerta === 'ROJO').length
    const leves = radiosConColisiones.filter(r => r.nivel_alerta === 'NARANJA').length
    const limpios = radiosConColisiones.filter(r => r.nivel_alerta === 'VERDE').length
    const apagados = radiosConColisiones.filter(r => !r.esta_activo).length

    const ocupadoMhz = radiosConColisiones.reduce(
      (acc, r) => acc + (r.esta_activo ? Number(r.canal_mhz || 20) : 0),
      0
    )

    res.json({
      ok: true,
      torre,
      nodo: torre,
      total_enlaces: radiosConColisiones.length,
      total_colisiones: criticas,
      total_advertencias: leves,
      total_limpios: limpios,
      total_apagados: apagados,
      radios: radiosConColisiones,
      frecuencias: radiosConColisiones,
      kpis: {
        totalRadios: radiosConColisiones.length,
        criticas,
        leves,
        limpios,
        apagados,
        ocupadoMhz
      }
    })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/frecuencias/guardar', async (req, res) => {
  try {
    const {
      frecuencia_id,
      nodo_nombre,
      ap_nombre,
      canal_mhz,
      frecuencia_mhz,
      referencia_equipo,
      activo
    } = req.body

    const nodo = String(nodo_nombre || '').trim().toUpperCase()
    const ap = String(ap_nombre || '').trim().toUpperCase()
    const canal = Number(canal_mhz || 20)
    const frec = Number(frecuencia_mhz || 5180)
    const ref = String(referencia_equipo || 'Estándar').trim()
    const act = String(activo || 'SI').toUpperCase() === 'NO' ? 'NO' : 'SI'
    const unii = calcularBandaUniiServer(frec)

    if (!nodo || !ap || !frec) {
      return res.status(400).json({ ok: false, error: 'Torre, nombre de AP y frecuencia son obligatorios' })
    }

    // Asegurar existencia de nodo
    await db.execute({
      sql: 'INSERT OR IGNORE INTO rf_nodos (nodo_id, nombre, municipio, tipo) VALUES (?, ?, ?, ?)',
      args: ['NODO-' + Date.now(), nodo, 'SANTANDER', 'TORRES']
    })

    if (frecuencia_id) {
      await db.execute({
        sql: `UPDATE rf_radios SET nodo_nombre = ?, ap_ptp_nombre = ?, frecuencia_mhz = ?, ancho_mhz = ?, banda_unii = ?, tecnologia = ?, activo = ? WHERE radio_id = ?`,
        args: [nodo, ap, frec, canal, unii, ref, act, frecuencia_id]
      })
      res.json({ ok: true, radio_id: frecuencia_id, mensaje: 'Enlace actualizado correctamente' })
    } else {
      const nuevoId = 'RF-' + Date.now()
      await db.execute({
        sql: `INSERT INTO rf_radios (radio_id, nodo_id, nodo_nombre, ap_ptp_nombre, frecuencia_mhz, ancho_mhz, banda_unii, tecnologia, activo) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [nuevoId, nodo, nodo, ap, frec, canal, unii, ref, act]
      })
      res.json({ ok: true, radio_id: nuevoId, mensaje: 'Enlace creado correctamente' })
    }
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/frecuencias/toggle', async (req, res) => {
  try {
    const { radioId } = req.body
    const radioRes = await db.execute({
      sql: 'SELECT activo FROM rf_radios WHERE radio_id = ?',
      args: [radioId]
    })
    if (!radioRes.rows.length) return res.status(404).json({ ok: false, error: 'Radio no encontrado' })

    const estadoActual = String(radioRes.rows[0].activo || 'SI').toUpperCase()
    const nuevoEstado = estadoActual === 'SI' ? 'NO' : 'SI'

    await db.execute({
      sql: 'UPDATE rf_radios SET activo = ? WHERE radio_id = ?',
      args: [nuevoEstado, radioId]
    })

    res.json({ ok: true, nuevoEstado, mensaje: nuevoEstado === 'SI' ? 'Radio encendido' : 'Radio apagado' })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.delete('/api/frecuencias/:id', async (req, res) => {
  try {
    await db.execute({ sql: 'DELETE FROM rf_radios WHERE radio_id = ?', args: [req.params.id] })
    res.json({ ok: true })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// ============================================================
// 5. FLOTA & COMBUSTIBLE (ESPEJO 1:1 DE Modulo_Combustible.gs)
// ============================================================
// obtenerVehiculosEnriquecidos importada desde ./operacion

app.get('/api/flota/vehiculos', async (_req, res) => {
  try {
    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json(vehiculos)
  } catch (err: any) {
    res.status(500).json({ error: err.message })
  }
})

app.post('/api/flota/vehiculos', async (req, res) => {
  try {
    const {
      vehiculo_id,
      placa,
      nombre_identificador,
      marca_modelo,
      tipo,
      zona_base,
      tecnico_id,
      tecnico_nombre,
      tecnico_secundario_id,
      tecnico_secundario_nombre,
      kilometraje_inicial,
      kilometraje_actual
    } = req.body

    const placaClean = String(placa || '').trim().toUpperCase()
    const nombreClean = String(nombre_identificador || placaClean).trim().toUpperCase()
    if (!placaClean) return res.status(400).json({ ok: false, error: 'Placa requerida' })

    const kmIni = Number(kilometraje_inicial || 0)
    const kmAct = kilometraje_actual != null && kilometraje_actual !== '' ? Number(kilometraje_actual) : kmIni
    const tipoClean = String(tipo || 'MOTO').toUpperCase() === 'CAMIONETA' ? 'CAMIONETA' : 'MOTO'
    const tecId = tecnico_id || 'SIN_ASIGNAR'
    const tecNom = tecId === 'SIN_ASIGNAR' ? 'Sin Asignar' : (tecnico_nombre || tecId)
    const tecSecId = tipoClean === 'CAMIONETA' && tecnico_secundario_id ? tecnico_secundario_id : null
    const tecSecNom = tecSecId ? (tecnico_secundario_nombre || tecSecId) : null

    if (vehiculo_id) {
      await db.execute({
        sql: `UPDATE flota_vehiculos SET
          placa = ?, nombre_identificador = ?, marca_modelo = ?, tipo = ?, zona_base = ?,
          tecnico_id = ?, tecnico_nombre = ?, tecnico_secundario_id = ?, tecnico_secundario_nombre = ?,
          kilometraje_inicial = ?, kilometraje_actual = ?
          WHERE vehiculo_id = ?`,
        args: [placaClean, nombreClean, marca_modelo || '', tipoClean, zona_base || 'BUCARAMANGA', tecId, tecNom, tecSecId, tecSecNom, kmIni, kmAct, vehiculo_id]
      })
    } else {
      const nuevoId = 'VEH-' + Date.now()
      await db.execute({
        sql: `INSERT INTO flota_vehiculos (
          vehiculo_id, placa, nombre_identificador, marca_modelo, tipo, zona_base,
          tecnico_id, tecnico_nombre, tecnico_secundario_id, tecnico_secundario_nombre,
          kilometraje_inicial, kilometraje_actual, activo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
        args: [nuevoId, placaClean, nombreClean, marca_modelo || '', tipoClean, zona_base || 'BUCARAMANGA', tecId, tecNom, tecSecId, tecSecNom, kmIni, kmAct]
      })
    }

    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json({ ok: true, vehiculos })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.delete('/api/flota/vehiculos/:id', async (req, res) => {
  try {
    await db.execute({ sql: 'UPDATE flota_vehiculos SET activo = 0 WHERE vehiculo_id = ?', args: [req.params.id] })
    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json({ ok: true, vehiculos })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/flota/km-inicial', async (req, res) => {
  try {
    const { vehiculo_id, fecha, km_inicial, observaciones } = req.body
    const fechaUse = fecha || hoyColombiaYMD()
    const kmIni = Number(km_inicial)
    if (!vehiculo_id || !kmIni || kmIni <= 0) {
      return res.status(400).json({ ok: false, error: 'Vehículo y kilometraje inicial válidos son obligatorios' })
    }

    const vRes = await db.execute({ sql: 'SELECT * FROM flota_vehiculos WHERE vehiculo_id = ?', args: [vehiculo_id] })
    if (!vRes.rows.length) return res.status(404).json({ ok: false, error: 'Vehículo no encontrado' })
    const v = vRes.rows[0]

    const existRes = await db.execute({
      sql: 'SELECT * FROM flota_jornadas WHERE vehiculo_id = ? AND fecha = ?',
      args: [vehiculo_id, fechaUse]
    })

    if (existRes.rows.length) {
      const existing = existRes.rows[0]
      const kmFin = existing.km_final != null ? Number(existing.km_final) : null
      const rec = kmFin != null && kmFin >= kmIni ? kmFin - kmIni : 0
      await db.execute({
        sql: 'UPDATE flota_jornadas SET km_inicial = ?, recorrido = ?, observaciones = COALESCE(?, observaciones) WHERE jornada_id = ?',
        args: [kmIni, rec, observaciones || null, existing.jornada_id]
      })
    } else {
      await db.execute({
        sql: `INSERT INTO flota_jornadas (jornada_id, vehiculo_id, fecha, tecnico_id, tecnico_nombre, km_inicial, km_final, recorrido, observaciones, estado)
              VALUES (?, ?, ?, ?, ?, ?, NULL, 0, ?, 'ABIERTA')`,
        args: ['JOR-' + Date.now(), vehiculo_id, fechaUse, v.tecnico_id || 'SIN_ASIGNAR', v.tecnico_nombre || 'Sin Asignar', kmIni, observaciones || '']
      })
    }

    if (kmIni > Number(v.kilometraje_actual || 0)) {
      await db.execute({ sql: 'UPDATE flota_vehiculos SET kilometraje_actual = ? WHERE vehiculo_id = ?', args: [kmIni, vehiculo_id] })
    }

    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json({ ok: true, vehiculos })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/flota/km-final', async (req, res) => {
  try {
    const { vehiculo_id, fecha, km_final, observaciones } = req.body
    const fechaUse = fecha || hoyColombiaYMD()
    const kmFin = Number(km_final)
    if (!vehiculo_id || !kmFin || kmFin <= 0) {
      return res.status(400).json({ ok: false, error: 'Vehículo y kilometraje final válidos son obligatorios' })
    }

    const vRes = await db.execute({ sql: 'SELECT * FROM flota_vehiculos WHERE vehiculo_id = ?', args: [vehiculo_id] })
    if (!vRes.rows.length) return res.status(404).json({ ok: false, error: 'Vehículo no encontrado' })
    const v = vRes.rows[0]

    const existRes = await db.execute({
      sql: 'SELECT * FROM flota_jornadas WHERE vehiculo_id = ? AND fecha = ?',
      args: [vehiculo_id, fechaUse]
    })

    if (existRes.rows.length) {
      const existing = existRes.rows[0]
      const kmIni = Number(existing.km_inicial || 0)
      if (kmFin < kmIni) {
        return res.status(400).json({ ok: false, error: `El Km Final (${kmFin}) no puede ser menor al Km Inicial (${kmIni})` })
      }
      const recorrido = kmFin - kmIni
      await db.execute({
        sql: `UPDATE flota_jornadas SET km_final = ?, recorrido = ?, estado = 'CERRADA', observaciones = ? WHERE jornada_id = ?`,
        args: [kmFin, recorrido, observaciones || existing.observaciones || '', existing.jornada_id]
      })
    } else {
      const kmBase = Number(v.kilometraje_actual || v.kilometraje_inicial || 0)
      if (kmFin < kmBase) {
        return res.status(400).json({ ok: false, error: `El Km Final (${kmFin}) no puede ser menor al odómetro actual (${kmBase})` })
      }
      const recorrido = kmFin - kmBase
      await db.execute({
        sql: `INSERT INTO flota_jornadas (jornada_id, vehiculo_id, fecha, tecnico_id, tecnico_nombre, km_inicial, km_final, recorrido, observaciones, estado)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'CERRADA')`,
        args: ['JOR-' + Date.now(), vehiculo_id, fechaUse, v.tecnico_id || 'SIN_ASIGNAR', v.tecnico_nombre || 'Sin Asignar', kmBase, kmFin, recorrido, observaciones || '']
      })
    }

    if (kmFin > Number(v.kilometraje_actual || 0)) {
      await db.execute({ sql: 'UPDATE flota_vehiculos SET kilometraje_actual = ? WHERE vehiculo_id = ?', args: [kmFin, vehiculo_id] })
    }

    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json({ ok: true, vehiculos })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/flota/tanqueo', async (req, res) => {
  try {
    const vehiculo_id = req.body.vehiculo_id || req.body.vehiculoId
    const fecha = req.body.fecha || hoyColombiaYMD()
    const valor_cop = Number(req.body.valor_cop || req.body.valor || 0)
    const galones = Number(req.body.galones || 0)
    const observaciones = String(req.body.observaciones || '')

    if (!vehiculo_id || valor_cop <= 0) {
      return res.status(400).json({ ok: false, error: 'Vehículo y valor del recibo son obligatorios' })
    }

    const precio_galon = galones > 0 ? Math.round(valor_cop / galones) : 0
    await db.execute({
      sql: `INSERT INTO flota_tanqueadas (tanqueada_id, vehiculo_id, fecha, valor_cop, galones, precio_galon, observaciones)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: ['TAN-' + Date.now(), vehiculo_id, fecha, valor_cop, galones, precio_galon, observaciones]
    })

    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json({ ok: true, vehiculos })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.get('/api/flota/historial/:id', async (req, res) => {
  try {
    const id = req.params.id
    const jRes = await db.execute({
      sql: 'SELECT * FROM flota_jornadas WHERE vehiculo_id = ? ORDER BY fecha DESC, jornada_id DESC',
      args: [id]
    })
    const tRes = await db.execute({
      sql: 'SELECT * FROM flota_tanqueadas WHERE vehiculo_id = ? ORDER BY fecha DESC, tanqueada_id DESC',
      args: [id]
    })
    res.json({ ok: true, jornadas: jRes.rows, tanqueadas: tRes.rows })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.delete('/api/flota/jornadas/:id', async (req, res) => {
  try {
    await db.execute({ sql: 'DELETE FROM flota_jornadas WHERE jornada_id = ?', args: [req.params.id] })
    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json({ ok: true, vehiculos })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.delete('/api/flota/tanqueadas/:id', async (req, res) => {
  try {
    await db.execute({ sql: 'DELETE FROM flota_tanqueadas WHERE tanqueada_id = ?', args: [req.params.id] })
    const vehiculos = await obtenerVehiculosEnriquecidos()
    res.json({ ok: true, vehiculos })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.get('/api/flota/reporte', async (req, res) => {
  try {
    const hoy = hoyColombiaYMD()
    const desde = String(req.query.desde || `${hoy.slice(0, 7)}-01`)
    const hasta = String(req.query.hasta || hoy)

    const vRes = await db.execute('SELECT * FROM flota_vehiculos WHERE activo = 1 ORDER BY placa ASC')
    const jRes = await db.execute({
      sql: 'SELECT * FROM flota_jornadas WHERE fecha >= ? AND fecha <= ?',
      args: [desde, hasta]
    })
    const tRes = await db.execute({
      sql: 'SELECT * FROM flota_tanqueadas WHERE fecha >= ? AND fecha <= ?',
      args: [desde, hasta]
    })

    let totalKm = 0, kmMotos = 0, kmCamionetas = 0, totalGasto = 0, totalGalones = 0, kmConTanqueo = 0

    const porVehiculo = vRes.rows.map(v => {
      const id = String(v.vehiculo_id)
      const km = jRes.rows.filter(j => String(j.vehiculo_id) === id).reduce((a, b) => a + Number(b.recorrido || 0), 0)
      const gasto = tRes.rows.filter(t => String(t.vehiculo_id) === id).reduce((a, b) => a + Number(b.valor_cop || 0), 0)
      const gal = tRes.rows.filter(t => String(t.vehiculo_id) === id).reduce((a, b) => a + Number(b.galones || 0), 0)

      totalKm += km
      if (String(v.tipo).toUpperCase() === 'CAMIONETA') kmCamionetas += km
      else kmMotos += km
      totalGasto += gasto
      totalGalones += gal
      if (gal > 0 && km > 0) kmConTanqueo += km

      return {
        vehiculo_id: id,
        placa: v.placa,
        nombre_identificador: v.nombre_identificador,
        tipo: v.tipo,
        tecnico_nombre: v.tecnico_nombre,
        km,
        gasto,
        galones: Number(gal.toFixed(2)),
        rendimiento: gal > 0 && km > 0 ? Number((km / gal).toFixed(1)) : 0,
        costo_km: km > 0 && gasto > 0 ? Math.round(gasto / km) : 0
      }
    }).sort((a, b) => b.gasto - a.gasto || b.km - a.km)

    res.json({
      ok: true,
      desde,
      hasta,
      resumen: {
        totalKm,
        kmMotos,
        kmCamionetas,
        totalGasto,
        totalGalones: Number(totalGalones.toFixed(2)),
        rendimientoPromedio: totalGalones > 0 && kmConTanqueo > 0 ? Number((kmConTanqueo / totalGalones).toFixed(1)) : 0,
        costoPromedioKm: totalKm > 0 && totalGasto > 0 ? Math.round(totalGasto / totalKm) : 0
      },
      porVehiculo
    })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// ============================================================
// 6. CATÁLOGOS MAESTROS (SYNC 1:1 CON catalogs_saneados.json DE PRINCIPAL)
// ============================================================

let catalogosCache: Record<string, any[]> | null = null

function normalizarCatalogosPrincipal(): Record<string, any[]> {
  if (catalogosCache) return catalogosCache
  const raw = loadPrincipalCatalogs()
  if (!raw) return {}

  const esActivo = (val: any) => String(val || 'SI').toUpperCase() === 'SI'

  const fmtCoords = (lat: any, lng: any) => (lat && lng ? `${lat}, ${lng}` : '')

  const Clientes = (raw.Clientes || []).slice(1).map((r) => ({
    id: String(r[0] || ''),
    cliente_id: String(r[0] || ''),
    codigo: String(r[16] || r[0] || ''),
    nombre: String(r[1] || ''),
    nombre_completo: String(r[1] || ''),
    municipio: String(r[2] || ''),
    tecnologia: String(r[3] || ''),
    ancho_banda: String(r[4] || ''),
    nodo: String(r[5] || ''),
    latitud: String(r[6] || ''),
    longitud: String(r[7] || ''),
    coords: fmtCoords(r[6], r[7]),
    telefono: String(r[8] || ''),
    zona: String(r[9] || r[2] || ''),
    fallas: String(r[10] || ''),
    activo: esActivo(r[11]),
    fecha_creacion: String(r[12] || ''),
    telefono_respaldo: String(r[13] || ''),
    contacto_respaldo_nombre: String(r[14] || ''),
    contacto_respaldo_cargo: String(r[15] || ''),
    contacto: String(r[14] || r[8] || ''),
    numero_abonado: String(r[16] || ''),
    documento: String(r[17] || ''),
    direccion: String(r[18] || r[5] || ''),
    ip_wan: String(r[19] || ''),
    atributo: [r[3], r[5]].filter(Boolean).join(' · ') || 'CLIENTE'
  }))

  const Escuelas = (raw.Escuelas || []).slice(1).map((r) => ({
    id: String(r[0] || ''),
    codigo: String(r[1] || r[0] || ''),
    nombre: String(r[3] || r[2] || '').trim(),
    sede: String(r[3] || '').trim(),
    municipio: String(r[4] || ''),
    zona: String(r[13] || r[4] || ''),
    telefono: String(r[10] || ''),
    direccion: String(r[7] || ''),
    coords: fmtCoords(r[8], r[9]),
    contacto: String(r[11] || ''),
    atributo: [r[5], r[20]].filter(Boolean).join(' · ') || 'ESCUELA',
    activo: esActivo(r[15])
  }))

  const Infraestructura = (raw.Infraestructura || []).slice(1).map((r) => ({
    id: String(r[0] || ''),
    codigo: String(r[0] || ''),
    nombre: String(r[2] || ''),
    municipio: String(r[1] || ''),
    zona: String(r[3] || r[1] || ''),
    telefono: String(r[12] || ''),
    direccion: [r[6], r[10]].filter(Boolean).join(' · '),
    coords: fmtCoords(r[8], r[9]),
    contacto: String(r[11] || ''),
    atributo: `${r[4] || 'TORRE'}${r[7] ? ` · ${r[7]}m` : ''}`,
    activo: esActivo(r[14])
  }))

  const Actividades = (raw.Actividades || []).slice(1).map((r) => ({
    id: String(r[0] || ''),
    codigo: String(r[0] || ''),
    nombre: String(r[1] || ''),
    puntos: Number(r[2] || 0),
    horas: Number(r[3] || 0),
    tipo_entidad: String(r[5] || 'ESCUELA').trim().toUpperCase(),
    municipio: String(r[5] || 'TODAS'),
    zona: String(r[5] || 'TODAS'),
    telefono: '',
    direccion: String(r[4] || ''),
    atributo: `${r[2] || 0} PTS · ${r[3] || 0} HORAS`,
    activo: esActivo(r[6])
  }))

  const Materiales = (raw.Materiales || []).slice(1).map((r) => ({
    id: String(r[0] || ''),
    codigo: String(r[0] || ''),
    nombre: String(r[1] || ''),
    tipo: String(r[2] || 'EQUIPO'),
    referencia: String(r[3] || ''),
    marca: String(r[4] || ''),
    unidad: String(r[6] || 'UND'),
    municipio: String(r[4] || 'BODEGA CENTRAL'),
    zona: String(r[2] || 'GENERAL'),
    telefono: String(r[3] || ''),
    direccion: String(r[5] || ''),
    atributo: `${r[2] || 'ITEM'} · ${r[6] || 'UND'}`,
    activo: esActivo(r[7])
  }))

  const Tecnicos = (raw.Tecnicos || []).slice(1).map((r) => ({
    id: String(r[0] || ''),
    codigo: String(r[0] || ''),
    nombre: String(r[2] || ''),
    municipio: String(r[5] || 'GENERAL'),
    zona: String(r[5] || 'GENERAL'),
    telefono: String(r[4] || ''),
    direccion: String(r[3] || ''),
    atributo: `${r[6] || 'CAMPO'} · CC ${r[1] || '—'}`,
    activo: esActivo(r[7])
  }))

  const Usuarios = (raw.Usuarios || []).slice(1).map((r, idx) => ({
    id: `USR-${String(idx + 1).padStart(2, '0')}`,
    codigo: String(r[0] || `USR-${idx + 1}`),
    nombre: String(r[1] || ''),
    municipio: 'SEDE CENTRAL',
    zona: String(r[2] || 'ADMIN'),
    telefono: String(r[6] || ''),
    direccion: String(r[0] || ''),
    atributo: `ROL: ${r[2] || 'USER'}`,
    activo: esActivo(r[3])
  }))

  catalogosCache = { Clientes, Escuelas, Infraestructura, Actividades, Materiales, Tecnicos, Usuarios }
  return catalogosCache
}

app.get('/api/catalogos', async (_req, res) => {
  try {
    const base = normalizarCatalogosPrincipal()
    const dbRes = await db.execute('SELECT * FROM clientes ORDER BY rowid DESC')
    const dbClientes = (dbRes.rows || []).map((c: any) => {
      const lat = String(c.latitud || '').trim()
      const lng = String(c.longitud || '').trim()
      const coords = String(c.coordenadas || (lat && lng ? `${lat}, ${lng}` : '')).trim()
      return {
        id: String(c.cliente_id || ''),
        cliente_id: String(c.cliente_id || ''),
        codigo: String(c.codigo || c.numero_abonado || c.cliente_id || ''),
        nombre: String(c.nombre || '').trim(),
        nombre_completo: String(c.nombre || '').trim(),
        municipio: String(c.municipio || c.zona || '').trim(),
        zona: String(c.zona || c.municipio || '').trim(),
        telefono: String(c.telefono || '').trim(),
        telefono_respaldo: String(c.telefono_respaldo || '').trim(),
        contacto_respaldo_nombre: String(c.contacto_respaldo_nombre || '').trim(),
        contacto_respaldo_cargo: String(c.contacto_respaldo_cargo || '').trim(),
        direccion: String(c.direccion || c.nodo || '').trim(),
        latitud: lat,
        longitud: lng,
        coords,
        contacto: String(c.contacto_respaldo_nombre || c.telefono || '').trim(),
        atributo: [c.tecnologia, c.nodo].filter(Boolean).join(' · ') || 'CLIENTE',
        tecnologia: String(c.tecnologia || '').trim(),
        ancho_banda: String(c.ancho_banda || '').trim(),
        nodo: String(c.nodo || '').trim(),
        documento: String(c.documento || '').trim(),
        numero_abonado: String(c.numero_abonado || '').trim(),
        ip_wan: String(c.ip_wan || '').trim(),
        fallas: String(c.fallas ?? '').trim(),
        motivo: String(c.motivo || '').trim(),
        fecha_creacion: String(c.fecha_creacion || '').trim(),
        activo: String(c.activo || 'SI').toUpperCase() !== 'NO'
      }
    })
    const dbIds = new Set(dbClientes.map((c) => c.id))
    const mergedClientes = [
      ...dbClientes,
      ...(base.Clientes || []).filter((c: any) => !dbIds.has(String(c.id || '')))
    ]
    res.json({ ok: true, catalogos: { ...base, Clientes: mergedClientes } })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

app.post('/api/clientes', async (req, res) => {
  try {
    const b = req.body || {}
    const nombre = String(b.nombre_completo || b.nombre || '').trim().toUpperCase()
    if (!nombre) {
      return res.status(400).json({ ok: false, error: 'El nombre completo del cliente es obligatorio' })
    }

    const municipio = String(b.municipio || '').trim().toUpperCase()
    const zona = String(b.zona || municipio).trim().toUpperCase()
    const documento = String(b.documento || '').trim()
    const numeroAbonado = String(b.numero_abonado || '').trim()
    const telefono = String(b.telefono || '').trim()
    const telefonoRespaldo = String(b.telefono_respaldo || '').trim()
    const contactoRespaldoNombre = String(b.contacto_respaldo_nombre || '').trim()
    const contactoRespaldoCargo = String(b.contacto_respaldo_cargo || '').trim()
    const direccion = String(b.direccion || '').trim()
    const tecnologia = String(b.tecnologia || '').trim().toUpperCase()
    const anchoBanda = String(b.ancho_banda || '').trim()
    const nodo = String(b.nodo || '').trim().toUpperCase()
    const ipWan = String(b.ip_wan || '').trim()
    const lat = String(b.latitud ?? '').trim()
    const lng = String(b.longitud ?? '').trim()
    const coords = b.coordenadas ? String(b.coordenadas).trim() : (lat && lng ? `${lat}, ${lng}` : '')
    const fallas = b.fallas !== undefined && b.fallas !== null ? String(b.fallas).trim() : ''
    const activoStr = String(b.activo === false ? 'NO' : (b.activo || 'SI')).trim().toUpperCase() === 'NO' ? 'NO' : 'SI'
    const motivo = String(b.motivo || '').trim()
    const fechaCreacion = String(b.fecha_creacion || '').trim() || new Date().toISOString()

    const base = normalizarCatalogosPrincipal()
    const existingJsonIds = new Set((base.Clientes || []).map((c: any) => String(c.id || '').toUpperCase()))
    const dbExisting = await db.execute('SELECT cliente_id FROM clientes')
    const existingDbIds = new Set(dbExisting.rows.map((r: any) => String(r.cliente_id || '').toUpperCase()))

    const requestedId = String(b.cliente_id || b.id || '').trim().toUpperCase()
    const esEdicion = Boolean(requestedId && (existingJsonIds.has(requestedId) || existingDbIds.has(requestedId)))

    let clienteId = requestedId
    if (!esEdicion) {
      const allIds = new Set([...existingJsonIds, ...existingDbIds])
      let seq = allIds.size + 1
      clienteId = `CLI-${String(seq).padStart(4, '0')}`
      while (allIds.has(clienteId)) {
        seq++
        clienteId = `CLI-${String(seq).padStart(4, '0')}`
      }
    }

    const codigo = numeroAbonado || documento || clienteId

    await db.execute({
      sql: `INSERT OR REPLACE INTO clientes (
        cliente_id, codigo, nombre, tipo, zona, direccion, telefono, coordenadas,
        municipio, tecnologia, ancho_banda, nodo, latitud, longitud,
        documento, numero_abonado, ip_wan, telefono_respaldo,
        contacto_respaldo_nombre, contacto_respaldo_cargo, fallas, activo, motivo, fecha_creacion
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        clienteId,
        codigo,
        nombre,
        tecnologia || 'CLIENTE',
        zona,
        direccion,
        telefono,
        coords,
        municipio,
        tecnologia,
        anchoBanda,
        nodo,
        lat,
        lng,
        documento,
        numeroAbonado,
        ipWan,
        telefonoRespaldo,
        contactoRespaldoNombre,
        contactoRespaldoCargo,
        fallas,
        activoStr,
        motivo,
        fechaCreacion
      ]
    })

    const cliente = {
      id: clienteId,
      cliente_id: clienteId,
      codigo,
      nombre,
      nombre_completo: nombre,
      municipio,
      zona,
      telefono,
      telefono_respaldo: telefonoRespaldo,
      contacto_respaldo_nombre: contactoRespaldoNombre,
      contacto_respaldo_cargo: contactoRespaldoCargo,
      direccion,
      latitud: lat,
      longitud: lng,
      coords,
      contacto: contactoRespaldoNombre || telefono,
      atributo: [tecnologia, nodo].filter(Boolean).join(' · ') || 'CLIENTE',
      tecnologia,
      ancho_banda: anchoBanda,
      nodo,
      documento,
      numero_abonado: numeroAbonado,
      ip_wan: ipWan,
      fallas,
      motivo,
      fecha_creacion: fechaCreacion,
      activo: activoStr !== 'NO'
    }

    res.json({ ok: true, cliente, accion: esEdicion ? 'actualizado' : 'creado' })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

// 6. BONIFICACIONES / LIQUIDACIÓN (Regla #7: excluye 0 pts e internos)
app.get('/api/bonificaciones', async (req, res) => {
  try {
    const desde = String(req.query.desde || '').trim()
    const hasta = String(req.query.hasta || '').trim()
    const tecRes = await db.execute('SELECT tecnico_id, nombre, cuadrilla FROM tecnicos WHERE activo = 1 ORDER BY nombre ASC')
    const base = normalizarCatalogosPrincipal()
    const zonaPorId = new Map<string, string>()
    const zonaPorNom = new Map<string, string>()
    ;(base.Tecnicos || []).forEach((t: any) => {
      if (t.id) zonaPorId.set(String(t.id).trim().toUpperCase(), String(t.zona || 'GENERAL'))
      if (t.nombre) zonaPorNom.set(String(t.nombre).trim().toUpperCase(), String(t.zona || 'GENERAL'))
    })

    const tkRes = await db.execute(`
      SELECT ticket_id, numero_ticket, cliente_nombre, tipo_servicio, actividad, estado,
             zona, tecnico_id, tecnico_nombre, fecha_creacion, fecha_programada, puntos
      FROM tickets
      WHERE UPPER(estado) = 'CERRADO'
    `)

    const agg = new Map<string, {
      id: string
      nombre: string
      cuadrilla: string
      zona: string
      cerrados: number
      puntos: number
      items: Array<Record<string, any>>
    }>()

    ;(tecRes.rows || []).forEach((t: any) => {
      const id = String(t.tecnico_id || '').trim()
      const nombre = String(t.nombre || '').trim().toUpperCase()
      if (!nombre) return
      const key = nombre
      const zona = zonaPorId.get(id.toUpperCase()) || zonaPorNom.get(nombre) || String(t.cuadrilla || 'GENERAL')
      agg.set(key, {
        id: id || nombre,
        nombre,
        cuadrilla: String(t.cuadrilla || 'Cuadrilla'),
        zona,
        cerrados: 0,
        puntos: 0,
        items: []
      })
    })

    ;(tkRes.rows || []).forEach((tk: any) => {
      const pts = Number(tk.puntos || 0)
      const tipo = String(tk.tipo_servicio || '').trim().toUpperCase()
      if (pts <= 0 || tipo === 'INTERNO') return // Regla #7 estricta

      const fRef = String(tk.fecha_programada || tk.fecha_creacion || '').slice(0, 10)
      if (desde && fRef && fRef < desde) return
      if (hasta && fRef && fRef > hasta) return

      const tecNom = String(tk.tecnico_nombre || '').trim().toUpperCase()
      if (!tecNom) return
      if (!agg.has(tecNom)) {
        agg.set(tecNom, {
          id: String(tk.tecnico_id || tecNom),
          nombre: tecNom,
          cuadrilla: String(tk.zona || 'Cuadrilla'),
          zona: String(tk.zona || 'GENERAL'),
          cerrados: 0,
          puntos: 0,
          items: []
        })
      }
      const entry = agg.get(tecNom)!
      entry.cerrados += 1
      entry.puntos = Number((entry.puntos + pts).toFixed(2))
      entry.items.push({
        ticket_id: tk.ticket_id,
        numero_ticket: tk.numero_ticket || tk.ticket_id,
        cliente_nombre: tk.cliente_nombre || '—',
        actividad: tk.actividad || '—',
        fecha: fRef || '—',
        puntos: pts
      })
    })

    const ranking = Array.from(agg.values()).sort((a, b) => (b.puntos - a.puntos) || (b.cerrados - a.cerrados) || a.nombre.localeCompare(b.nombre))
    res.json({ ok: true, ranking, totalTecnicos: ranking.length })
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message })
  }
})

export async function startServer(port = PORT) {
  await seedDb()
  iniciarSchedulerCierre7PM()
  return new Promise<ReturnType<typeof app.listen>>((resolve) => {
    const srv = app.listen(port, () => {
      console.log(`🚀 Servidor Local API listo en http://localhost:${(srv.address() as any)?.port || port}`)
      resolve(srv)
    })
  })
}

if (process.env.TELEOPS_NO_AUTOSTART !== '1') {
  startServer().catch(err => {
    console.error('Error al iniciar el servidor local:', err)
  })
}
