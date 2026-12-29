import { Router } from 'express'
import { db } from './db'
import {
  requireAuth,
  requireRole,
  hashPin,
  type AuthenticatedRequest
} from './auth'
import {
  validarTransicion,
  registrarAsignacion,
  registrarCambioAudit,
  ahoraBogotaIso,
  hoyBogotaYmd
} from './workflow'

export const operacionRouter = Router()

const ROLES_REPORTES = ['ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION', 'TECNICO'] as const
const ROLES_CATALOGOS_READ = ['ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC', 'PROGRAMACION', 'SOPORTE', 'NOC'] as const
const ROLES_FLOTA = ['ADMIN', 'SOPORTE', 'JEFE_SOPORTE', 'PROGRAMACION'] as const
const ROLES_FLOTA_EDICION = ['ADMIN', 'JEFE_SOPORTE'] as const
const ROLES_RF = ['ADMIN', 'JEFE_NOC', 'NOC', 'JEFE_SOPORTE', 'PROGRAMACION'] as const
const ROLES_BODEGA = ['ADMIN', 'BODEGA', 'PROGRAMACION', 'JEFE_SOPORTE', 'JEFE_NOC'] as const

export async function obtenerVehiculosEnriquecidos() {
  const hoy = hoyBogotaYmd()
  const mesPrefix = hoy.slice(0, 7)

  const vRes = await db.execute('SELECT * FROM flota_vehiculos WHERE activo = 1 ORDER BY placa ASC')
  const jRes = await db.execute('SELECT * FROM flota_jornadas ORDER BY fecha DESC, jornada_id DESC')
  const tRes = await db.execute('SELECT * FROM flota_tanqueadas ORDER BY fecha DESC, tanqueada_id DESC')

  return vRes.rows.map(v => {
    const id = String(v.vehiculo_id)
    const jVeh = jRes.rows.filter(j => String(j.vehiculo_id) === id)
    const tVeh = tRes.rows.filter(t => String(t.vehiculo_id) === id)

    const kmMes = jVeh
      .filter(j => String(j.fecha || '').startsWith(mesPrefix))
      .reduce((acc, j) => acc + Number(j.recorrido || 0), 0)

    const tMes = tVeh.filter(t => String(t.fecha || '').startsWith(mesPrefix))
    const gastoMes = tMes.reduce((acc, t) => acc + Number(t.valor_cop || 0), 0)
    const galonesMes = tMes.reduce((acc, t) => acc + Number(t.galones || 0), 0)
    const rendimientoKmGal = galonesMes > 0 && kmMes > 0 ? Number((kmMes / galonesMes).toFixed(1)) : 0

    const jHoy = jVeh.find(j => String(j.fecha) === hoy)
    let estadoJornadaHoy = 'SIN_INICIAR'
    let jornadaHoyInicial = 0
    let jornadaHoyFinal = 0

    if (jHoy) {
      jornadaHoyInicial = Number(jHoy.km_inicial || 0)
      if (jHoy.estado === 'CERRADA' || jHoy.km_final != null) {
        estadoJornadaHoy = 'CERRADA'
        jornadaHoyFinal = Number(jHoy.km_final || 0)
      } else {
        estadoJornadaHoy = 'EN_RUTA'
      }
    }

    const jAbiertaPrevia = jVeh.find(j => String(j.fecha) !== hoy && j.estado === 'ABIERTA')

    return {
      vehiculo_id: id,
      placa: String(v.placa || ''),
      nombre_identificador: String(v.nombre_identificador || v.placa || ''),
      marca_modelo: String(v.marca_modelo || ''),
      tipo: String(v.tipo || 'MOTO').toUpperCase(),
      zona_base: String(v.zona_base || 'BUCARAMANGA'),
      tecnico_id: String(v.tecnico_id || 'SIN_ASIGNAR'),
      tecnico_nombre: String(v.tecnico_nombre || 'Sin Asignar'),
      tecnico_secundario_id: v.tecnico_secundario_id ? String(v.tecnico_secundario_id) : '',
      tecnico_secundario_nombre: v.tecnico_secundario_nombre ? String(v.tecnico_secundario_nombre) : '',
      kilometraje_inicial: Number(v.kilometraje_inicial || 0),
      kilometraje_actual: Number(v.kilometraje_actual || 0),
      km_mes: kmMes,
      gasto_mes: gastoMes,
      galones_mes: Number(galonesMes.toFixed(2)),
      rendimiento_km_galon: rendimientoKmGal,
      estado_jornada_hoy: estadoJornadaHoy,
      jornada_hoy_inicial: jornadaHoyInicial,
      jornada_hoy_final: jornadaHoyFinal,
      jornada_abierta_previa: jAbiertaPrevia ? { fecha: jAbiertaPrevia.fecha, km_inicial: jAbiertaPrevia.km_inicial } : null
    }
  })
}

async function recalcularKilometrajeVehiculo(vehiculoId: string): Promise<void> {
  const vRes = await db.execute({
    sql: 'SELECT kilometraje_inicial FROM flota_vehiculos WHERE vehiculo_id = ? LIMIT 1',
    args: [vehiculoId]
  })
  const kmIniVeh = Number((vRes.rows[0] as any)?.kilometraje_inicial || 0)
  const jRes = await db.execute({
    sql: 'SELECT MAX(MAX(COALESCE(km_inicial, 0), COALESCE(km_final, 0))) AS max_km FROM flota_jornadas WHERE vehiculo_id = ?',
    args: [vehiculoId]
  })
  const maxJor = Number((jRes.rows[0] as any)?.max_km || 0)
  const kmActual = Math.max(kmIniVeh, maxJor)
  await db.execute({
    sql: 'UPDATE flota_vehiculos SET kilometraje_actual = ? WHERE vehiculo_id = ?',
    args: [kmActual, vehiculoId]
  })
}

async function resolverNombreTecnicoFlota(tecnicoId: string, nombreBody?: unknown): Promise<string> {
  if (!tecnicoId || tecnicoId === 'SIN_ASIGNAR') return 'Sin Asignar'
  const nom = String(nombreBody ?? '').trim()
  if (nom) return nom
  const tRes = await db.execute({
    sql: 'SELECT nombre FROM tecnicos WHERE tecnico_id = ? LIMIT 1',
    args: [tecnicoId]
  })
  return String((tRes.rows[0] as any)?.nombre || tecnicoId).trim()
}

/**
 * Resuelve un nombre de nodo/torre al nombre canónico exacto en tabla `infraestructura`,
 * probando coincidencia exacta, sin prefijo 'NODO ' y con prefijo 'NODO '.
 */
export async function normalizarNodoCanonico(rawNodo: unknown): Promise<string> {
  const txt = String(rawNodo ?? '').trim()
  if (!txt) return ''
  const sinPrefijo = txt.replace(/^NODO\s+/i, '').trim()
  const conPrefijo = `NODO ${sinPrefijo}`

  const res = await db.execute({
    sql: `SELECT nombre FROM infraestructura
          WHERE UPPER(TRIM(nombre)) IN (UPPER(?), UPPER(?), UPPER(?))
          ORDER BY CASE WHEN UPPER(TRIM(nombre)) = UPPER(?) THEN 0 ELSE 1 END
          LIMIT 1`,
    args: [txt, sinPrefijo, conPrefijo, sinPrefijo]
  })
  if (res.rows[0]?.nombre) {
    return String(res.rows[0].nombre).trim()
  }
  return sinPrefijo || txt
}

// =========================================================================
// 1. BONIFICACIONES / PUNTOS (sobre liquidacion_puntos)
// =========================================================================
operacionRouter.get(
  '/api/bonificaciones',
  requireAuth,
  requireRole([...ROLES_REPORTES]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const mesParam = String(req.query.mes || '').trim().slice(0, 7)
      const desdeStr = String(req.query.desde || '').trim().slice(0, 10)
      const hastaStr = String(req.query.hasta || '').trim().slice(0, 10)
      const mesObjetivo = mesParam || (desdeStr && hastaStr && desdeStr.slice(0, 7) === hastaStr.slice(0, 7) ? desdeStr.slice(0, 7) : '')

      const liqRes = await db.execute('SELECT * FROM liquidacion_puntos')
      const tecRes = await db.execute('SELECT tecnico_id, nombre, zona_cobertura, especialidad, activo FROM tecnicos')

      const agg = new Map<string, any>()
      for (const t of tecRes.rows as any[]) {
        const tid = String(t.tecnico_id || '').trim()
        if (!tid) continue
        if (user.rol === 'TECNICO' && tid.toUpperCase() !== user.tecnicoId.toUpperCase()) continue
        agg.set(tid.toUpperCase(), {
          tecnicoId: tid,
          tecnico: String(t.nombre || tid),
          zona: String(t.zona_cobertura || 'SANTANDER'),
          especialidad: String(t.especialidad || 'SOPORTE'),
          activo: Number(t.activo ?? 1) === 1,
          ticketsCerrados: 0,
          puntos: 0,
          items: []
        })
      }

      for (const row of liqRes.rows as any[]) {
        const pts = Number(row.puntos || 0)
        if (!Number.isFinite(pts) || pts <= 0) continue

        if (mesObjetivo && row.mes && String(row.mes).trim().slice(0, 7) !== mesObjetivo) continue
        const fDia = typeof row.fecha_cierre === 'string' && /^\d{4}-\d{2}-\d{2}/.test(row.fecha_cierre)
          ? row.fecha_cierre.slice(0, 10)
          : String(row.fecha_cierre || '').trim().slice(0, 10)
        if (desdeStr && fDia && fDia < desdeStr) continue
        if (hastaStr && fDia && fDia > hastaStr) continue

        const tid = String(row.tecnico_id || '').trim()
        const key = tid.toUpperCase() || String(row.tecnico_nombre || 'EXTRA').toUpperCase()
        if (user.rol === 'TECNICO' && key !== user.tecnicoId.toUpperCase()) continue

        if (!agg.has(key)) {
          agg.set(key, {
            tecnicoId: tid,
            tecnico: String(row.tecnico_nombre || tid || 'Técnico'),
            zona: String(row.zona || 'SANTANDER'),
            especialidad: 'SOPORTE',
            activo: true,
            ticketsCerrados: 0,
            puntos: 0,
            items: []
          })
        }
        const entry = agg.get(key)!
        entry.ticketsCerrados += 1
        entry.puntos = Number((entry.puntos + pts).toFixed(2))
        entry.items.push({
          liquidacion_id: row.liquidacion_id,
          ticket_id: row.ticket_id,
          fecha_cierre: row.fecha_cierre,
          mes: row.mes,
          puntos: pts,
          actividad_nombre: row.actividad_nombre,
          tipo_ticket: row.tipo_ticket,
          entidad_nombre: row.entidad_nombre,
          zona: row.zona
        })
      }

      const ranking = Array.from(agg.values()).sort(
        (a, b) => (b.puntos - a.puntos) || (b.ticketsCerrados - a.ticketsCerrados) || a.tecnico.localeCompare(b.tecnico)
      )
      res.json({
        ok: true,
        mes: mesObjetivo || null,
        desde: desdeStr || null,
        hasta: hastaStr || null,
        totalTecnicos: ranking.length,
        ranking
      })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.get(
  '/api/bonificaciones/:tecnicoId',
  requireAuth,
  requireRole([...ROLES_REPORTES]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tecId = String(req.params.tecnicoId || '').trim()
      if (user.rol === 'TECNICO' && tecId.toUpperCase() !== user.tecnicoId.toUpperCase()) {
        return res.status(403).json({ ok: false, error: 'Un técnico solo puede consultar su propio detalle de puntos.' })
      }
      const mesParam = String(req.query.mes || '').trim().slice(0, 7)
      const desdeStr = String(req.query.desde || '').trim().slice(0, 10)
      const hastaStr = String(req.query.hasta || '').trim().slice(0, 10)
      const mesObjetivo = mesParam || (desdeStr && hastaStr && desdeStr.slice(0, 7) === hastaStr.slice(0, 7) ? desdeStr.slice(0, 7) : '')

      const liqRes = await db.execute({
        sql: 'SELECT * FROM liquidacion_puntos WHERE UPPER(TRIM(tecnico_id)) = UPPER(?) ORDER BY fecha_cierre DESC',
        args: [tecId]
      })

      const items: any[] = []
      let totalPuntos = 0
      let tecnicoNombre = ''
      for (const row of liqRes.rows as any[]) {
        const pts = Number(row.puntos || 0)
        if (!Number.isFinite(pts) || pts <= 0) continue
        if (mesObjetivo && row.mes && String(row.mes).trim().slice(0, 7) !== mesObjetivo) continue
        const fDia = typeof row.fecha_cierre === 'string' && /^\d{4}-\d{2}-\d{2}/.test(row.fecha_cierre)
          ? row.fecha_cierre.slice(0, 10)
          : String(row.fecha_cierre || '').trim().slice(0, 10)
        if (desdeStr && fDia && fDia < desdeStr) continue
        if (hastaStr && fDia && fDia > hastaStr) continue
        if (!tecnicoNombre && row.tecnico_nombre) tecnicoNombre = String(row.tecnico_nombre)
        totalPuntos += pts
        items.push({
          liquidacion_id: row.liquidacion_id,
          ticket_id: row.ticket_id,
          fecha_cierre: row.fecha_cierre,
          mes: row.mes,
          puntos_otorgados: pts,
          actividad_nombre: row.actividad_nombre,
          tipo_ticket: row.tipo_ticket,
          entidad_nombre: row.entidad_nombre,
          zona: row.zona,
          operador: row.operador
        })
      }

      res.json({
        ok: true,
        tecnicoId: tecId,
        tecnicoNombre: tecnicoNombre || tecId,
        totalTickets: items.length,
        totalPuntos: Number(totalPuntos.toFixed(2)),
        items
      })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// =========================================================================
// 2. CATÁLOGOS V2 (escuelas, infraestructura, actividades, usuarios, clientes)
// =========================================================================
type EntidadCatalogo = 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes'

const CATALOGO_META: Record<EntidadCatalogo, { table: string; pk: string; searchCols: string[] }> = {
  escuelas: { table: 'escuelas', pk: 'escuela_id', searchCols: ['escuela_id', 'codigo_dane', 'establecimiento', 'sede', 'municipio', 'zona', 'nodo'] },
  infraestructura: { table: 'infraestructura', pk: 'infra_id', searchCols: ['infra_id', 'nombre', 'municipio', 'zona', 'depende_de'] },
  actividades: { table: 'actividades', pk: 'actividad_id', searchCols: ['actividad_id', 'nombre_actividad', 'tipo_entidad'] },
  usuarios: { table: 'usuarios', pk: 'email', searchCols: ['email', 'nombre', 'rol', 'cedula'] },
  clientes: { table: 'clientes', pk: 'cliente_id', searchCols: ['cliente_id', 'nombre', 'municipio', 'zona', 'nodo', 'numero_abonado', 'documento'] }
}

function parseEntidadCatalogo(raw: string): EntidadCatalogo | null {
  const k = String(raw || '').trim().toLowerCase() as EntidadCatalogo
  return k in CATALOGO_META ? k : null
}

operacionRouter.get(
  '/api/catalogos/:entidad',
  requireAuth,
  requireRole([...ROLES_CATALOGOS_READ]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const ent = parseEntidadCatalogo(req.params.entidad)
      if (!ent) return res.status(404).json({ ok: false, error: `Catálogo desconocido: ${req.params.entidad}` })
      if (ent === 'usuarios' && req.user!.rol !== 'ADMIN') {
        return res.status(403).json({ ok: false, error: 'Solo ADMIN puede consultar el catálogo de usuarios.' })
      }

      const meta = CATALOGO_META[ent]
      const cols = ent === 'usuarios'
        ? 'email, nombre, rol, activo, fecha_creacion, alerta_material_email, cedula'
        : '*'
      const r = await db.execute(`SELECT ${cols} FROM ${meta.table}`)
      let rows = r.rows as Array<Record<string, any>>

      const activoParam = String(req.query.activo || '').trim().toUpperCase()
      if (activoParam === 'SI' || activoParam === 'NO') {
        rows = rows.filter(x => String(x.activo || 'SI').trim().toUpperCase() === activoParam)
      }
      const q = String(req.query.q || '').trim().toLowerCase()
      if (q) {
        rows = rows.filter(x => meta.searchCols.some(c => String(x[c] || '').toLowerCase().includes(q)))
      }
      const limite = Math.min(2000, Math.max(1, Number(req.query.limite || 500)))
      res.json({ ok: true, entidad: ent, total: rows.length, items: rows.slice(0, limite) })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

async function upsertCatalogoV2(ent: EntidadCatalogo, body: Record<string, any>, idOverride: string | null, userEmail: string) {
  const ahora = ahoraBogotaIso()
  if (ent === 'escuelas') {
    const id = idOverride || String(body.escuela_id || `ESC-${Date.now()}`).trim()
    const nodoNorm = await normalizarNodoCanonico(body.nodo)
    await db.execute({
      sql: `INSERT OR REPLACE INTO escuelas (
              escuela_id, codigo_dane, establecimiento, sede, municipio, tecnologia, ancho_banda,
              nodo, latitud, longitud, telefono, contacto_docente, zona_sede, zona, fallas,
              activo, fecha_creacion, telefono_respaldo, contacto_respaldo_nombre,
              contacto_respaldo_cargo, proveedor_red
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id, String(body.codigo_dane || ''), String(body.establecimiento || ''), String(body.sede || ''),
        String(body.municipio || ''), String(body.tecnologia || ''), String(body.ancho_banda || ''),
        nodoNorm, String(body.latitud || ''), String(body.longitud || ''), String(body.telefono || ''),
        String(body.contacto_docente || ''), String(body.zona_sede || ''), String(body.zona || ''),
        String(body.fallas || ''), String(body.activo || 'SI'), String(body.fecha_creacion || ahora),
        String(body.telefono_respaldo || ''), String(body.contacto_respaldo_nombre || ''),
        String(body.contacto_respaldo_cargo || ''), String(body.proveedor_red || '')
      ]
    })
    await registrarCambioAudit(db, { usuarioEmail: userEmail, entidad: 'Escuelas', entidadId: id, accion: idOverride ? 'EDITAR' : 'CREAR', campo: 'nodo', valorNuevo: nodoNorm })
    return { id, nodo: nodoNorm }
  }

  if (ent === 'infraestructura') {
    const id = idOverride || String(body.infra_id || `INF-${Date.now()}`).trim()
    const depNorm = await normalizarNodoCanonico(body.depende_de)
    await db.execute({
      sql: `INSERT OR REPLACE INTO infraestructura (
              infra_id, nombre, municipio, infraestructura, contratista, altura,
              tipo_sistema_energia, latitud, longitud, depende_de, nombre_contacto,
              telefono_contacto, zona, fallas, activo, fecha_creacion,
              telefono_respaldo, contacto_respaldo_nombre, contacto_respaldo_cargo
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id, String(body.nombre || ''), String(body.municipio || ''), String(body.infraestructura || 'TORRE'),
        String(body.contratista || ''), String(body.altura || ''), String(body.tipo_sistema_energia || ''),
        String(body.latitud || ''), String(body.longitud || ''), depNorm, String(body.nombre_contacto || ''),
        String(body.telefono_contacto || ''), String(body.zona || ''), String(body.fallas || ''),
        String(body.activo || 'SI'), String(body.fecha_creacion || ahora),
        String(body.telefono_respaldo || ''), String(body.contacto_respaldo_nombre || ''),
        String(body.contacto_respaldo_cargo || '')
      ]
    })
    await registrarCambioAudit(db, { usuarioEmail: userEmail, entidad: 'Infraestructura', entidadId: id, accion: idOverride ? 'EDITAR' : 'CREAR', campo: 'depende_de', valorNuevo: depNorm })
    return { id, depende_de: depNorm }
  }

  if (ent === 'actividades') {
    const id = idOverride || String(body.actividad_id || `ACT-${Date.now()}`).trim()
    await db.execute({
      sql: `INSERT OR REPLACE INTO actividades (actividad_id, nombre_actividad, descripcion, valor, horas, tipo_entidad, activo)
            VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [
        id, String(body.nombre_actividad || ''), String(body.descripcion || ''),
        Number(body.valor ?? 0), Number(body.horas ?? 0),
        String(body.tipo_entidad || 'CLIENTE').toUpperCase(), String(body.activo || 'SI')
      ]
    })
    await registrarCambioAudit(db, { usuarioEmail: userEmail, entidad: 'Actividades', entidadId: id, accion: idOverride ? 'EDITAR' : 'CREAR' })
    return { id }
  }

  if (ent === 'usuarios') {
    const email = String(idOverride || body.email || '').trim().toLowerCase()
    if (!email || !email.includes('@')) throw new Error('Email válido requerido.')
    const prevRes = await db.execute({ sql: 'SELECT pin, fecha_creacion FROM usuarios WHERE LOWER(TRIM(email)) = ? LIMIT 1', args: [email] })
    const prevPin = String(prevRes.rows[0]?.pin || '')
    const newPin = body.pin && String(body.pin).trim() ? hashPin(String(body.pin).trim()) : prevPin
    await db.execute({
      sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, alerta_material_email, cedula, pin)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        email, String(body.nombre || email), String(body.rol || 'SOPORTE').toUpperCase(),
        String(body.activo || 'SI'), String(prevRes.rows[0]?.fecha_creacion || ahora),
        String(body.alerta_material_email || ''), String(body.cedula || ''), newPin
      ]
    })
    await registrarCambioAudit(db, { usuarioEmail: userEmail, entidad: 'Usuarios', entidadId: email, accion: idOverride ? 'EDITAR' : 'CREAR' })
    return { id: email }
  }

  // clientes
  const id = idOverride || String(body.cliente_id || `CLI-${Date.now()}`).trim()
  const nodoNorm = await normalizarNodoCanonico(body.nodo)
  const lat = String(body.latitud || ''), lng = String(body.longitud || '')
  await db.execute({
    sql: `INSERT OR REPLACE INTO clientes (
            cliente_id, codigo, nombre, tipo, zona, direccion, telefono, coordenadas,
            municipio, tecnologia, ancho_banda, nodo, latitud, longitud, documento,
            numero_abonado, ip_wan, telefono_respaldo, contacto_respaldo_nombre,
            contacto_respaldo_cargo, fallas, activo, fecha_creacion
          ) VALUES (?, ?, ?, 'CLIENTE', ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      id, id, String(body.nombre_completo || body.nombre || 'SIN NOMBRE'),
      String(body.zona || body.municipio || ''), String(body.direccion || ''), String(body.telefono || ''),
      lat && lng ? `${lat}, ${lng}` : '',
      String(body.municipio || ''), String(body.tecnologia || ''), String(body.ancho_banda || ''),
      nodoNorm, lat, lng, String(body.documento || ''), String(body.numero_abonado || ''),
      String(body.ip_wan || ''), String(body.telefono_respaldo || ''),
      String(body.contacto_respaldo_nombre || ''), String(body.contacto_respaldo_cargo || ''),
      String(body.fallas || ''), String(body.activo || 'SI'), String(body.fecha_creacion || ahora)
    ]
  })
  await registrarCambioAudit(db, { usuarioEmail: userEmail, entidad: 'Clientes', entidadId: id, accion: idOverride ? 'EDITAR' : 'CREAR', campo: 'nodo', valorNuevo: nodoNorm })
  return { id, nodo: nodoNorm }
}

operacionRouter.post(
  '/api/catalogos/:entidad',
  requireAuth,
  requireRole(['ADMIN']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const ent = parseEntidadCatalogo(req.params.entidad)
      if (!ent) return res.status(404).json({ ok: false, error: `Catálogo desconocido: ${req.params.entidad}` })
      const out = await upsertCatalogoV2(ent, req.body || {}, null, req.user!.email)
      res.json({ ok: true, entidad: ent, ...out })
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.put(
  '/api/catalogos/:entidad/:id',
  requireAuth,
  requireRole(['ADMIN']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const ent = parseEntidadCatalogo(req.params.entidad)
      if (!ent) return res.status(404).json({ ok: false, error: `Catálogo desconocido: ${req.params.entidad}` })
      const out = await upsertCatalogoV2(ent, req.body || {}, decodeURIComponent(req.params.id), req.user!.email)
      res.json({ ok: true, entidad: ent, ...out })
    } catch (err: any) {
      res.status(400).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.delete(
  '/api/catalogos/:entidad/:id',
  requireAuth,
  requireRole(['ADMIN']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const ent = parseEntidadCatalogo(req.params.entidad)
      if (!ent) return res.status(404).json({ ok: false, error: `Catálogo desconocido: ${req.params.entidad}` })
      const meta = CATALOGO_META[ent]
      const id = decodeURIComponent(req.params.id)
      await db.execute({ sql: `UPDATE ${meta.table} SET activo = 'NO' WHERE ${meta.pk} = ?`, args: [id] })
      await registrarCambioAudit(db, { usuarioEmail: req.user!.email, entidad: ent, entidadId: id, accion: 'DESACTIVAR', campo: 'activo', valorNuevo: 'NO' })
      res.json({ ok: true, entidad: ent, id, activo: 'NO' })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// =========================================================================
// 3. BODEGA: FALTA DE MATERIAL + CONFIG_NOTIFICACIONES
// =========================================================================
operacionRouter.post(
  '/api/bodega/reportar-falta',
  requireAuth,
  requireRole([...ROLES_BODEGA]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const ticketId = String(req.body?.ticketId || req.body?.ticket_id || '').trim()
      const motivo = String(req.body?.motivo || 'Falta de material reportada por Bodega').trim()
      if (!ticketId) return res.status(400).json({ ok: false, error: 'ticketId es obligatorio.' })

      const tkRes = await db.execute({
        sql: 'SELECT * FROM tickets WHERE ticket_id = ? OR numero_ticket = ? LIMIT 1',
        args: [ticketId, ticketId]
      })
      const tk = tkRes.rows[0] as Record<string, any> | undefined
      if (!tk) return res.status(404).json({ ok: false, error: 'Ticket no encontrado.' })

      try {
        validarTransicion(String(tk.estado), 'PENDIENTE_REPROGRAMACION', user.rol)
      } catch (vErr: any) {
        return res.status(400).json({ ok: false, error: vErr.message })
      }

      const cfgRes = await db.execute('SELECT clave, valor FROM config_notificaciones')
      const cfgMap = new Map<string, string>()
      for (const c of cfgRes.rows as any[]) {
        cfgMap.set(String(c.clave || '').trim().toLowerCase(), String(c.valor || '').trim())
      }
      const activaVal = (cfgMap.get('notif_falta_material_activa') ?? 'SI').toUpperCase()
      const alertaActiva = !(activaVal === 'NO' || activaVal === '0' || activaVal === 'FALSE')
      const rolesDestino = cfgMap.get('notif_falta_material_roles') || 'ADMIN,PROGRAMACION,JEFE_SOPORTE'

      const ahora = ahoraBogotaIso()
      let notificacionRegistrada = false

      const tx = await db.transaction('write')
      try {
        await tx.execute({
          sql: `UPDATE tickets SET estado = 'PENDIENTE_REPROGRAMACION', motivo_falla = ?, actualizado_por = ?, fecha_actualizacion = ? WHERE ticket_id = ?`,
          args: [motivo, user.email, ahora, tk.ticket_id]
        })
        await registrarAsignacion(tx, {
          ticketId: String(tk.ticket_id),
          evento: 'FALTA_MATERIAL',
          tecnicoId: String(tk.tecnico_id || ''),
          tecnicoNombre: String(tk.tecnico_nombre || ''),
          observacion: motivo,
          creadoPor: user.email
        })
        await registrarCambioAudit(tx, {
          usuarioEmail: user.email,
          entidad: 'Tickets',
          entidadId: String(tk.ticket_id),
          accion: 'FALTA_MATERIAL',
          campo: 'estado',
          valorAnterior: String(tk.estado),
          valorNuevo: 'PENDIENTE_REPROGRAMACION',
          detalle: motivo
        })
        if (alertaActiva) {
          const notifId = `NTF-${Date.now()}-${Math.floor(Math.random() * 1000)}`
          await tx.execute({
            sql: `INSERT INTO notificaciones_log (notif_id, tipo, clave, ticket_id, destinatarios, estado, detalle, fecha_registro)
                  VALUES (?, 'FALTA_MATERIAL', 'notif_falta_material_activa', ?, ?, 'REGISTRADA', ?, ?)`,
            args: [notifId, String(tk.ticket_id), rolesDestino, motivo, ahora]
          })
          notificacionRegistrada = true
        }
        await tx.commit()
      } catch (e) {
        await tx.rollback()
        throw e
      }

      res.json({
        ok: true,
        exito: true,
        ticket_id: tk.ticket_id,
        estado: 'PENDIENTE_REPROGRAMACION',
        notificacionRegistrada
      })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.get(
  '/api/bodega/config-alertas',
  requireAuth,
  requireRole([...ROLES_BODEGA]),
  async (_req, res) => {
    try {
      const cfgRes = await db.execute('SELECT clave, valor, fecha_actualizacion, actualizado_por FROM config_notificaciones')
      const map: Record<string, string> = {}
      for (const r of cfgRes.rows as any[]) map[String(r.clave)] = String(r.valor ?? '')
      const activa = String(map.notif_falta_material_activa ?? 'SI').toUpperCase() !== 'NO'
      res.json({
        ok: true,
        alertasActivas: activa,
        rolesDestino: map.notif_falta_material_roles || 'ADMIN,PROGRAMACION,JEFE_SOPORTE',
        destinatariosAlerta: map.destinatarios_alerta || '',
        config: map
      })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.post(
  '/api/bodega/config-alertas',
  requireAuth,
  requireRole(['ADMIN', 'BODEGA', 'PROGRAMACION']),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const body = req.body || {}
      const ahora = ahoraBogotaIso()
      const activaStr = body.alertasActivas === false || String(body.notif_falta_material_activa || '').toUpperCase() === 'NO' ? 'NO' : 'SI'
      const rolesStr = String(body.rolesDestino || body.notif_falta_material_roles || 'ADMIN,PROGRAMACION,JEFE_SOPORTE').trim()
      const destStr = String(body.destinatariosAlerta || '').trim()

      await db.execute({
        sql: `INSERT OR REPLACE INTO config_notificaciones (clave, valor, fecha_actualizacion, actualizado_por) VALUES ('notif_falta_material_activa', ?, ?, ?)`,
        args: [activaStr, ahora, user.email]
      })
      await db.execute({
        sql: `INSERT OR REPLACE INTO config_notificaciones (clave, valor, fecha_actualizacion, actualizado_por) VALUES ('notif_falta_material_roles', ?, ?, ?)`,
        args: [rolesStr, ahora, user.email]
      })
      await db.execute({
        sql: `INSERT OR REPLACE INTO config_bodega (id, destinatarios_alerta, alertas_activas) VALUES ('default', ?, ?)`,
        args: [destStr, activaStr === 'SI' ? 1 : 0]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Config_Notificaciones',
        entidadId: 'notif_falta_material_activa',
        accion: 'CONFIG_ALERTAS_BODEGA',
        valorNuevo: `${activaStr} | ${rolesStr}`
      })
      res.json({ ok: true, alertasActivas: activaStr === 'SI', rolesDestino: rolesStr })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

// =========================================================================
// 4. FLOTA (RBAC + tecnico_secundario_* + registro_cambios) Y RF (ip_antena)
// =========================================================================
operacionRouter.post(
  '/api/flota/vehiculos',
  requireAuth,
  requireRole([...ROLES_FLOTA]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const b = req.body || {}
      const placa = String(b.placa || '').trim().toUpperCase()
      if (!placa) return res.status(400).json({ ok: false, error: 'La placa es obligatoria.' })
      const vid = String(b.vehiculo_id || `VEH-${Date.now()}`).trim()
      const kmIni = Number(b.kilometraje_inicial ?? 0)
      const kmAct = Number(b.kilometraje_actual ?? kmIni)

      await db.execute({
        sql: `INSERT OR REPLACE INTO flota_vehiculos (
                vehiculo_id, placa, nombre_identificador, marca_modelo, tipo, zona_base,
                tecnico_id, tecnico_nombre, tecnico_secundario_id, tecnico_secundario_nombre,
                kilometraje_inicial, kilometraje_actual, activo, fecha_creacion
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          vid, placa, String(b.nombre_identificador || placa), String(b.marca_modelo || 'VEHICULO'),
          String(b.tipo || 'MOTO'), String(b.zona_base || 'BUCARAMANGA'),
          String(b.tecnico_id || 'SIN_ASIGNAR'), String(b.tecnico_nombre || 'Sin Asignar'),
          String(b.tecnico_secundario_id || ''), String(b.tecnico_secundario_nombre || ''),
          kmIni, kmAct, b.activo === 0 || String(b.activo).toUpperCase() === 'NO' ? 0 : 1,
          String(b.fecha_creacion || ahoraBogotaIso())
        ]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Vehiculos',
        entidadId: vid,
        accion: b.vehiculo_id ? 'EDITAR_VEHICULO' : 'CREAR_VEHICULO',
        detalle: `placa=${placa} sec=${b.tecnico_secundario_id || ''}`
      })
      const vRes = await db.execute('SELECT * FROM flota_vehiculos WHERE activo = 1')
      res.json({ ok: true, vehiculo_id: vid, vehiculos: vRes.rows })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.post(
  '/api/flota/km-inicial',
  requireAuth,
  requireRole([...ROLES_FLOTA]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const b = req.body || {}
      const vid = String(b.vehiculo_id || '').trim()
      const fecha = String(b.fecha || ahoraBogotaIso().slice(0, 10)).trim()
      const kmIni = Number(b.km_inicial)
      if (!vid || !Number.isFinite(kmIni)) return res.status(400).json({ ok: false, error: 'vehiculo_id y km_inicial son obligatorios.' })

      const vRes = await db.execute({ sql: 'SELECT * FROM flota_vehiculos WHERE vehiculo_id = ? LIMIT 1', args: [vid] })
      const veh = vRes.rows[0] as any
      if (!veh) return res.status(404).json({ ok: false, error: 'Vehículo no encontrado.' })

      const jid = `KM-${Date.now()}-${Math.floor(Math.random() * 1000)}`
      const ahora = ahoraBogotaIso()
      await db.execute({
        sql: `INSERT INTO flota_jornadas (
                jornada_id, vehiculo_id, fecha, tecnico_id, tecnico_nombre,
                km_inicial, km_final, recorrido, observaciones, estado,
                placa, tipo_vehiculo, registrado_por, fecha_registro
              ) VALUES (?, ?, ?, ?, ?, ?, NULL, 0, ?, 'ABIERTA', ?, ?, ?, ?)`,
        args: [
          jid, vid, fecha, String(b.tecnico_id || veh.tecnico_id || ''), String(b.tecnico_nombre || veh.tecnico_nombre || ''),
          kmIni, String(b.observaciones || ''), String(veh.placa || ''), String(veh.tipo || ''), user.email, ahora
        ]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Control_Kilometraje',
        entidadId: jid,
        accion: 'KM_INICIAL',
        campo: 'km_inicial',
        valorNuevo: String(kmIni),
        detalle: `${veh.placa} | ${fecha}`
      })
      res.json({ ok: true, jornada_id: jid })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.post(
  '/api/flota/km-final',
  requireAuth,
  requireRole([...ROLES_FLOTA]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const b = req.body || {}
      const vid = String(b.vehiculo_id || '').trim()
      const fecha = String(b.fecha || ahoraBogotaIso().slice(0, 10)).trim()
      const kmFin = Number(b.km_final)
      if (!vid || !Number.isFinite(kmFin)) return res.status(400).json({ ok: false, error: 'vehiculo_id y km_final son obligatorios.' })

      const jRes = await db.execute({
        sql: "SELECT * FROM flota_jornadas WHERE vehiculo_id = ? AND fecha = ? AND estado = 'ABIERTA' ORDER BY fecha_registro DESC LIMIT 1",
        args: [vid, fecha]
      })
      const jor = jRes.rows[0] as any
      if (!jor) return res.status(404).json({ ok: false, error: 'No hay jornada abierta para este vehículo en esa fecha.' })
      if (kmFin < Number(jor.km_inicial)) return res.status(400).json({ ok: false, error: 'km_final no puede ser menor a km_inicial.' })

      const rec = Number((kmFin - Number(jor.km_inicial)).toFixed(2))
      await db.execute({
        sql: `UPDATE flota_jornadas SET km_final = ?, recorrido = ?, observaciones = COALESCE(?, observaciones), estado = 'CERRADA' WHERE jornada_id = ?`,
        args: [kmFin, rec, b.observaciones ? String(b.observaciones) : null, jor.jornada_id]
      })
      await db.execute({
        sql: 'UPDATE flota_vehiculos SET kilometraje_actual = MAX(COALESCE(kilometraje_actual, 0), ?) WHERE vehiculo_id = ?',
        args: [kmFin, vid]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Control_Kilometraje',
        entidadId: String(jor.jornada_id),
        accion: 'KM_FINAL',
        campo: 'km_final',
        valorAnterior: String(jor.km_inicial),
        valorNuevo: String(kmFin),
        detalle: `recorrido=${rec}km`
      })
      res.json({ ok: true, jornada_id: jor.jornada_id, recorrido: rec })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.post(
  '/api/flota/tanqueo',
  requireAuth,
  requireRole([...ROLES_FLOTA]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const b = req.body || {}
      const vid = String(b.vehiculo_id || '').trim()
      const valorCop = Number(b.valor_cop ?? b.valor_total)
      if (!vid || !Number.isFinite(valorCop) || valorCop <= 0) {
        return res.status(400).json({ ok: false, error: 'vehiculo_id y valor_cop > 0 son obligatorios.' })
      }
      const vRes = await db.execute({ sql: 'SELECT * FROM flota_vehiculos WHERE vehiculo_id = ? LIMIT 1', args: [vid] })
      const veh = vRes.rows[0] as any
      if (!veh) return res.status(404).json({ ok: false, error: 'Vehículo no encontrado.' })

      const gal = Number(b.galones ?? 0)
      const pGal = gal > 0 ? Number((valorCop / gal).toFixed(2)) : Number(b.precio_galon ?? 0)
      const tid = `TNQ-${Date.now()}-${Math.floor(Math.random() * 1000)}`
      const fecha = String(b.fecha || ahoraBogotaIso().slice(0, 10)).trim()

      await db.execute({
        sql: `INSERT INTO flota_tanqueadas (
                tanqueada_id, vehiculo_id, fecha, valor_cop, galones, precio_galon, observaciones,
                placa, tipo_vehiculo, tecnico_id, tecnico_nombre, km_odometro,
                estacion_servicio, registrado_por, fecha_registro
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          tid, vid, fecha, valorCop, gal, pGal, String(b.observaciones || ''),
          String(veh.placa || ''), String(veh.tipo || ''), String(veh.tecnico_id || ''), String(veh.tecnico_nombre || ''),
          Number(b.km_odometro ?? veh.kilometraje_actual ?? 0), String(b.estacion_servicio || ''),
          user.email, ahoraBogotaIso()
        ]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Control_Combustible',
        entidadId: tid,
        accion: 'TANQUEO',
        campo: 'valor_cop',
        valorNuevo: String(valorCop),
        detalle: `${veh.placa} | ${gal} gal`
      })
      res.json({ ok: true, tanqueada_id: tid })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.put(
  '/api/flota/jornadas/:id',
  requireAuth,
  requireRole([...ROLES_FLOTA_EDICION]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const jid = String(req.params.id || '').trim()
      if (!jid) return res.status(400).json({ ok: false, error: 'ID de jornada obligatorio.' })

      const jRes = await db.execute({
        sql: 'SELECT * FROM flota_jornadas WHERE jornada_id = ? LIMIT 1',
        args: [jid]
      })
      const existing = jRes.rows[0] as any
      if (!existing) return res.status(404).json({ ok: false, error: 'Jornada no encontrada.' })

      const b = req.body || {}
      const fecha = b.fecha !== undefined && String(b.fecha).trim() !== ''
        ? String(b.fecha).trim().slice(0, 10)
        : String(existing.fecha)

      const kmIni = b.km_inicial !== undefined && b.km_inicial !== '' && b.km_inicial !== null
        ? Number(b.km_inicial)
        : Number(existing.km_inicial)

      if (!Number.isFinite(kmIni) || kmIni < 0) {
        return res.status(400).json({ ok: false, error: 'km_inicial debe ser un número finito mayor o igual a 0.' })
      }

      let kmFin: number | null = existing.km_final != null ? Number(existing.km_final) : null
      if (b.km_final !== undefined) {
        if (b.km_final === null || b.km_final === '') {
          kmFin = null
        } else {
          const parsedFin = Number(b.km_final)
          if (!Number.isFinite(parsedFin) || parsedFin < 0) {
            return res.status(400).json({ ok: false, error: 'km_final debe ser un número finito mayor o igual a 0.' })
          }
          kmFin = parsedFin
        }
      }

      let recorrido = 0
      let estado = 'ABIERTA'
      if (kmFin !== null) {
        const diff = Number((kmFin - kmIni).toFixed(2))
        if (!Number.isFinite(diff) || diff < 0) {
          return res.status(400).json({ ok: false, error: 'km_recorridos (km_final - km_inicial) no puede ser negativo.' })
        }
        recorrido = diff
        estado = 'CERRADA'
      }

      const observaciones = b.observaciones !== undefined
        ? String(b.observaciones)
        : String(existing.observaciones || '')

      await db.execute({
        sql: `UPDATE flota_jornadas
              SET fecha = ?, km_inicial = ?, km_final = ?, recorrido = ?, observaciones = ?, estado = ?
              WHERE jornada_id = ?`,
        args: [fecha, kmIni, kmFin, recorrido, observaciones, estado, jid]
      })

      await recalcularKilometrajeVehiculo(String(existing.vehiculo_id))

      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Control_Kilometraje',
        entidadId: jid,
        accion: 'EDITAR_JORNADA',
        campo: 'fecha,km_inicial,km_final,recorrido',
        valorAnterior: `${existing.fecha}|${existing.km_inicial}->${existing.km_final ?? 'ABIERTA'} (${existing.recorrido ?? 0}km)`,
        valorNuevo: `${fecha}|${kmIni}->${kmFin ?? 'ABIERTA'} (${recorrido}km)`,
        detalle: `vehiculo=${existing.vehiculo_id}`
      })

      const updRes = await db.execute({
        sql: 'SELECT * FROM flota_jornadas WHERE jornada_id = ? LIMIT 1',
        args: [jid]
      })
      const updated = updRes.rows[0] as any
      const vehiculos = await obtenerVehiculosEnriquecidos()
      res.json({
        ok: true,
        jornada: { ...updated, km_recorridos: Number(updated?.recorrido || 0) },
        vehiculos
      })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.put(
  '/api/flota/tanqueadas/:id',
  requireAuth,
  requireRole([...ROLES_FLOTA_EDICION]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const tid = String(req.params.id || '').trim()
      if (!tid) return res.status(400).json({ ok: false, error: 'ID de tanqueada obligatorio.' })

      const tRes = await db.execute({
        sql: 'SELECT * FROM flota_tanqueadas WHERE tanqueada_id = ? LIMIT 1',
        args: [tid]
      })
      const existing = tRes.rows[0] as any
      if (!existing) return res.status(404).json({ ok: false, error: 'Tanqueada no encontrada.' })

      const b = req.body || {}
      const fecha = b.fecha !== undefined && String(b.fecha).trim() !== ''
        ? String(b.fecha).trim().slice(0, 10)
        : String(existing.fecha)

      let kmOdometro: number | null = existing.km_odometro != null ? Number(existing.km_odometro) : null
      if (b.km_odometro !== undefined) {
        if (b.km_odometro === null || b.km_odometro === '') {
          kmOdometro = null
        } else {
          const parsedOdo = Number(b.km_odometro)
          if (!Number.isFinite(parsedOdo) || parsedOdo < 0) {
            return res.status(400).json({ ok: false, error: 'km_odometro debe ser un número finito mayor o igual a 0.' })
          }
          kmOdometro = parsedOdo
        }
      }

      const galones = b.galones !== undefined && b.galones !== '' && b.galones !== null
        ? Number(b.galones)
        : Number(existing.galones ?? 0)
      if (!Number.isFinite(galones) || galones < 0) {
        return res.status(400).json({ ok: false, error: 'galones debe ser un número finito mayor o igual a 0.' })
      }

      const rawValor = b.valor_total !== undefined ? b.valor_total : b.valor_cop
      const valorCop = rawValor !== undefined && rawValor !== '' && rawValor !== null
        ? Number(rawValor)
        : Number(existing.valor_cop ?? 0)
      if (!Number.isFinite(valorCop) || valorCop < 0) {
        return res.status(400).json({ ok: false, error: 'valor_total / valor_cop debe ser un número finito mayor o igual a 0.' })
      }

      const precioGalon = galones > 0 ? Number((valorCop / galones).toFixed(2)) : 0
      const estacionServicio = b.estacion_servicio !== undefined
        ? String(b.estacion_servicio).trim()
        : String(existing.estacion_servicio || '')
      const observaciones = b.observaciones !== undefined
        ? String(b.observaciones)
        : String(existing.observaciones || '')

      await db.execute({
        sql: `UPDATE flota_tanqueadas
              SET fecha = ?, km_odometro = ?, galones = ?, valor_cop = ?, precio_galon = ?, estacion_servicio = ?, observaciones = ?
              WHERE tanqueada_id = ?`,
        args: [fecha, kmOdometro, galones, valorCop, precioGalon, estacionServicio, observaciones, tid]
      })

      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Control_Combustible',
        entidadId: tid,
        accion: 'EDITAR_TANQUEO',
        campo: 'fecha,km_odometro,galones,valor_cop,precio_galon,estacion_servicio',
        valorAnterior: `${existing.fecha}|$${existing.valor_cop}|${existing.galones ?? 0}gal`,
        valorNuevo: `${fecha}|$${valorCop}|${galones}gal`,
        detalle: `vehiculo=${existing.vehiculo_id}`
      })

      const updRes = await db.execute({
        sql: 'SELECT * FROM flota_tanqueadas WHERE tanqueada_id = ? LIMIT 1',
        args: [tid]
      })
      const updated = updRes.rows[0] as any
      const vehiculos = await obtenerVehiculosEnriquecidos()
      res.json({
        ok: true,
        tanqueada: {
          ...updated,
          valor_total: Number(updated?.valor_cop || 0),
          valor_galon: Number(updated?.precio_galon || 0)
        },
        vehiculos
      })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.put(
  '/api/flota/vehiculos/:id/tecnico',
  requireAuth,
  requireRole([...ROLES_FLOTA_EDICION]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const vid = String(req.params.id || '').trim()
      if (!vid) return res.status(400).json({ ok: false, error: 'ID de vehículo obligatorio.' })

      const vRes = await db.execute({
        sql: 'SELECT * FROM flota_vehiculos WHERE vehiculo_id = ? LIMIT 1',
        args: [vid]
      })
      const existing = vRes.rows[0] as any
      if (!existing) return res.status(404).json({ ok: false, error: 'Vehículo no encontrado.' })

      const b = req.body || {}
      const rawPri = String(b.tecnico_id ?? '').trim()
      const tecId = !rawPri || rawPri.toUpperCase() === 'SIN_ASIGNAR' ? 'SIN_ASIGNAR' : rawPri
      const tecNom = tecId === 'SIN_ASIGNAR'
        ? 'Sin Asignar'
        : await resolverNombreTecnicoFlota(tecId, b.tecnico_nombre)

      const rawSec = String(b.tecnico_secundario_id ?? '').trim()
      const tecSecId = !rawSec || rawSec.toUpperCase() === 'SIN_ASIGNAR' || (tecId !== 'SIN_ASIGNAR' && rawSec === tecId)
        ? ''
        : rawSec
      const tecSecNom = tecSecId
        ? await resolverNombreTecnicoFlota(tecSecId, b.tecnico_secundario_nombre)
        : ''

      await db.execute({
        sql: `UPDATE flota_vehiculos
              SET tecnico_id = ?, tecnico_nombre = ?, tecnico_secundario_id = ?, tecnico_secundario_nombre = ?
              WHERE vehiculo_id = ?`,
        args: [tecId, tecNom, tecSecId, tecSecNom, vid]
      })

      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Vehiculos',
        entidadId: vid,
        accion: 'REASIGNAR_VEHICULO',
        campo: 'tecnico_id,tecnico_secundario_id',
        valorAnterior: `${existing.tecnico_id || 'SIN_ASIGNAR'}|${existing.tecnico_secundario_id || ''}`,
        valorNuevo: `${tecId}|${tecSecId}`,
        detalle: `placa=${existing.placa}`
      })

      const vehiculos = await obtenerVehiculosEnriquecidos()
      const vehiculo = vehiculos.find(v => v.vehiculo_id === vid) || {
        ...existing,
        tecnico_id: tecId,
        tecnico_nombre: tecNom,
        tecnico_secundario_id: tecSecId,
        tecnico_secundario_nombre: tecSecNom
      }
      res.json({ ok: true, vehiculo, vehiculos })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)

operacionRouter.post(
  '/api/frecuencias/guardar',
  requireAuth,
  requireRole([...ROLES_RF]),
  async (req: AuthenticatedRequest, res) => {
    try {
      const user = req.user!
      const b = req.body || {}
      const nodoNom = await normalizarNodoCanonico(b.nodo_nombre)
      const apNom = String(b.ap_nombre || b.ap_ptp_nombre || '').trim()
      const freq = Number(b.frecuencia_mhz)
      const canal = Number(b.canal_mhz ?? b.ancho_mhz ?? 20)
      if (!nodoNom || !apNom || !Number.isFinite(freq)) {
        return res.status(400).json({ ok: false, error: 'nodo_nombre, ap_nombre y frecuencia_mhz son obligatorios.' })
      }

      // Asegurar nodo en rf_nodos
      let nodoId = ''
      const nRes = await db.execute({ sql: 'SELECT nodo_id FROM rf_nodos WHERE UPPER(TRIM(nombre)) = UPPER(?) LIMIT 1', args: [nodoNom] })
      if (nRes.rows[0]?.nodo_id) {
        nodoId = String(nRes.rows[0].nodo_id)
      } else {
        nodoId = `NODO-${Date.now()}`
        await db.execute({
          sql: "INSERT INTO rf_nodos (nodo_id, nombre, municipio, tipo) VALUES (?, ?, 'SANTANDER', 'TORRES')",
          args: [nodoId, nodoNom]
        })
      }

      const radioId = String(b.frecuencia_id || b.radio_id || `FRQ-${Date.now()}`).trim()
      const banda = freq < 5250 ? 'UNII-1' : (freq < 5470 ? 'UNII-2A' : (freq < 5725 ? 'UNII-2C' : 'UNII-3'))
      const ipAntena = String(b.ip_antena || '').trim()
      const ahora = ahoraBogotaIso()

      await db.execute({
        sql: `INSERT OR REPLACE INTO rf_radios (
                radio_id, nodo_id, nodo_nombre, ap_ptp_nombre, frecuencia_mhz, ancho_mhz,
                banda_unii, tecnologia, azimuth, activo, min_mhz, max_mhz, referencia_equipo,
                estado, actualizado_por, fecha_actualizacion, ip_antena
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          radioId, nodoId, nodoNom, apNom, freq, canal, banda,
          String(b.referencia_equipo || ''), Number(b.azimuth ?? 0),
          String(b.activo || 'SI'), Number(b.min_mhz ?? 0), Number(b.max_mhz ?? 0),
          String(b.referencia_equipo || ''), String(b.estado || 'ACTIVO'),
          user.email, ahora, ipAntena
        ]
      })
      await registrarCambioAudit(db, {
        usuarioEmail: user.email,
        entidad: 'Frecuencias_Nodos',
        entidadId: radioId,
        accion: b.frecuencia_id || b.radio_id ? 'EDITAR_RF' : 'CREAR_RF',
        campo: 'ip_antena',
        valorNuevo: ipAntena,
        detalle: `${nodoNom} | ${apNom} | ${freq} MHz`
      })
      res.json({ ok: true, radio_id: radioId, ip_antena: ipAntena, nodo_nombre: nodoNom })
    } catch (err: any) {
      res.status(500).json({ ok: false, error: err.message })
    }
  }
)
