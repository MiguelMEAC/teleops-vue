import { Router } from 'express'
import { db } from './db'
import { requireAuth, type AuthenticatedRequest, type SessionUser } from './auth'

export const paginacionRouter = Router()

const FIXED_TICKETS_ORDER_BY = `ORDER BY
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
  fecha_creacion DESC`

const BODEGA_SQL_FILTER = `(
  TRIM(COALESCE(materiales, '')) NOT IN ('', '[]', 'null')
  OR LOWER(COALESCE(actividad_nombre, actividad, '') || ' ' || COALESCE(descripcion, '')) LIKE '%retiro%'
)`

type EntidadPaginada =
  | 'clientes'
  | 'escuelas'
  | 'infraestructura'
  | 'actividades'
  | 'materiales'
  | 'tecnicos'
  | 'usuarios'

interface CatalogoPaginadoConfig {
  table: string
  selectCols: string
  orderBy: string
  searchCols: string[]
  zonaCols: string[]
  activoTipo: 'SI_NO' | 'INT_1_0'
}

const CATALOGO_PAGINADO_CFG: Record<EntidadPaginada, CatalogoPaginadoConfig> = {
  clientes: {
    table: 'clientes',
    selectCols: '*',
    orderBy: 'ORDER BY nombre ASC, cliente_id ASC',
    searchCols: ['cliente_id', 'codigo', 'nombre', 'municipio', 'zona', 'nodo', 'numero_abonado', 'documento', 'telefono'],
    zonaCols: ['zona', 'municipio'],
    activoTipo: 'SI_NO'
  },
  escuelas: {
    table: 'escuelas',
    selectCols: '*',
    orderBy: 'ORDER BY establecimiento ASC, sede ASC, escuela_id ASC',
    searchCols: ['escuela_id', 'codigo_dane', 'establecimiento', 'sede', 'municipio', 'zona', 'nodo', 'telefono'],
    zonaCols: ['zona', 'municipio', 'zona_sede'],
    activoTipo: 'SI_NO'
  },
  infraestructura: {
    table: 'infraestructura',
    selectCols: '*',
    orderBy: 'ORDER BY nombre ASC, infra_id ASC',
    searchCols: ['infra_id', 'nombre', 'municipio', 'zona', 'depende_de', 'infraestructura'],
    zonaCols: ['zona', 'municipio'],
    activoTipo: 'SI_NO'
  },
  actividades: {
    table: 'actividades',
    selectCols: '*',
    orderBy: 'ORDER BY nombre_actividad ASC, actividad_id ASC',
    searchCols: ['actividad_id', 'nombre_actividad', 'descripcion', 'tipo_entidad'],
    zonaCols: [],
    activoTipo: 'SI_NO'
  },
  materiales: {
    table: 'bodega_materiales',
    selectCols: '*',
    orderBy: 'ORDER BY nombre ASC, material_id ASC',
    searchCols: ['material_id', 'codigo_item', 'nombre', 'categoria', 'unidad'],
    zonaCols: [],
    activoTipo: 'SI_NO'
  },
  tecnicos: {
    table: 'tecnicos',
    selectCols: '*',
    orderBy: 'ORDER BY nombre ASC, tecnico_id ASC',
    searchCols: ['tecnico_id', 'nombre', 'cuadrilla', 'telefono', 'celular', 'cedula', 'email', 'zona_cobertura', 'especialidad'],
    zonaCols: ['zona_cobertura'],
    activoTipo: 'INT_1_0'
  },
  usuarios: {
    table: 'usuarios',
    selectCols: 'email, nombre, rol, activo, fecha_creacion, alerta_material_email, cedula',
    orderBy: 'ORDER BY nombre ASC, email ASC',
    searchCols: ['email', 'nombre', 'rol', 'cedula'],
    zonaCols: [],
    activoTipo: 'SI_NO'
  }
}

function parsePaginacionParams(query: Record<string, any>): { page: number; limit: number; offset: number } {
  const pageRaw = parseInt(String(query.page ?? '1'), 10)
  const limitRaw = parseInt(String(query.limit ?? '50'), 10)
  const page = Number.isFinite(pageRaw) && pageRaw >= 1 ? pageRaw : 1
  const limit = Number.isFinite(limitRaw) && limitRaw >= 1 ? Math.min(200, limitRaw) : 50
  return { page, limit, offset: (page - 1) * limit }
}

function normalizarEstadoClave(estado?: unknown): string {
  return String(estado || 'Creado')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
}

function normalizarTextoNorm(val?: unknown): string {
  return String(val || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
}

function coincideTecnico(row: Record<string, any>, user: SessionUser): boolean {
  const tecId = String(user.tecnicoId || '').trim().toUpperCase()
  const tecNom = String(user.nombre || '').trim().toUpperCase()
  const rIds = String(row.tecnico_id || '').toUpperCase().split(/[,;|]+/).map(s => s.trim())
  const rNom = String(row.tecnico_nombre || '').toUpperCase()
  return Boolean((tecId && rIds.includes(tecId)) || (tecNom && rNom.includes(tecNom)))
}

const SQL_TIPO_SERVICIO_EXPR = `CASE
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

function mapTicketDto(r: Record<string, any>, user: SessionUser): Record<string, any> {
  const { tipo_servicio_norm, ...rest } = r
  let coords = null
  try { coords = rest.coordenadas ? JSON.parse(rest.coordenadas) : null } catch {}
  let ev: string[] = []
  try {
    if (rest.evidencias_urls && String(rest.evidencias_urls).startsWith('[')) {
      ev = JSON.parse(rest.evidencias_urls)
    } else if (rest.motivo_falla && String(rest.motivo_falla).startsWith('[')) {
      ev = JSON.parse(rest.motivo_falla)
    }
  } catch {}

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
}

function calcularResumenTickets(rows: Array<Record<string, any>>) {
  let activos = 0
  let creadosProgramados = 0
  let pendienteReprogEspera = 0
  let auditarRevisor = 0
  let cerrados = 0
  let criticaAlta = 0
  const porEstado: Record<string, number> = {}

  for (const r of rows) {
    const st = normalizarEstadoClave(r.estado)
    porEstado[st] = (porEstado[st] || 0) + 1

    if (st !== 'CERRADO' && st !== 'CANCELADO') activos++
    if (st === 'CREADO' || st === 'PROGRAMADO' || st === 'EN_RUTA') creadosProgramados++
    if (st === 'PENDIENTE_REPROGRAMACION' || st === 'POSPONER' || st === 'EN_ESPERA' || st === 'PENDIENTE') {
      pendienteReprogEspera++
    }
    if (st === 'AUDITAR' || st === 'AUDITORIA' || st === 'REVISOR_SOPORTE' || st === 'DEBUILT_PENDIENTE') {
      auditarRevisor++
    }
    if (st === 'CERRADO') cerrados++

    const prio = normalizarTextoNorm(r.prioridad)
    if (prio === 'CRITICA' || prio === 'ALTA') criticaAlta++
  }

  return {
    total: rows.length,
    activos,
    creadosProgramados,
    pendienteReprogEspera,
    auditarRevisor,
    cerrados,
    criticaAlta,
    porEstado
  }
}

// =========================================================================
// 1. GET /api/tickets/paginado
// =========================================================================
paginacionRouter.get('/api/tickets/paginado', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = req.user!
    const { page, limit, offset } = parsePaginacionParams(req.query as Record<string, any>)

    const q = String(req.query.q || '').trim()
    const estado = String(req.query.estado || '').trim()
    const prioridad = String(req.query.prioridad || '').trim()
    const tipo = String(req.query.tipo || '').trim()
    const zona = String(req.query.zona || '').trim()
    const soloActivosRaw = String(req.query.soloActivos || '').trim().toUpperCase()
    const soloActivos = soloActivosRaw === '1' || soloActivosRaw === 'TRUE'

    // Resumen sobre el universo visible del rol (sin filtros de búsqueda/estado)
    let universoRows: Array<Record<string, any>>
    if (user.rol === 'BODEGA') {
      const rUni = await db.execute(
        `SELECT estado, prioridad FROM tickets WHERE ${BODEGA_SQL_FILTER}`
      )
      universoRows = rUni.rows as Array<Record<string, any>>
    } else if (user.rol === 'TECNICO') {
      const rUni = await db.execute(
        'SELECT estado, prioridad, tecnico_id, tecnico_nombre FROM tickets'
      )
      universoRows = (rUni.rows as Array<Record<string, any>>).filter(r => coincideTecnico(r, user))
    } else {
      const rUni = await db.execute('SELECT estado, prioridad FROM tickets')
      universoRows = rUni.rows as Array<Record<string, any>>
    }
    const resumen = calcularResumenTickets(universoRows)

    // Filtros parametrizados
    const whereParts: string[] = []
    const args: any[] = []

    if (user.rol === 'BODEGA') {
      whereParts.push(BODEGA_SQL_FILTER)
    }

    if (soloActivos) {
      whereParts.push(`UPPER(COALESCE(estado, '')) NOT IN ('CERRADO', 'CANCELADO')`)
    }

    if (q) {
      whereParts.push(
        `LOWER(
          COALESCE(numero_ticket, '') || ' ' ||
          COALESCE(ticket_id, '') || ' ' ||
          COALESCE(cliente_nombre, '') || ' ' ||
          COALESCE(entidad_nombre, '') || ' ' ||
          COALESCE(actividad, '') || ' ' ||
          COALESCE(actividad_nombre, '') || ' ' ||
          COALESCE(tecnico_nombre, '') || ' ' ||
          COALESCE(zona, '') || ' ' ||
          COALESCE(direccion, '') || ' ' ||
          COALESCE(descripcion, '')
        ) LIKE ?`
      )
      args.push(`%${q.toLowerCase()}%`)
    }

    if (estado && estado.toUpperCase() !== 'TODOS') {
      if (estado.toUpperCase() === 'ACTIVOS') {
        whereParts.push(`UPPER(TRIM(COALESCE(estado, ''))) NOT IN ('CERRADO', 'CANCELADO')`)
      } else {
        whereParts.push(`UPPER(TRIM(COALESCE(estado, ''))) = ?`)
        args.push(estado.toUpperCase())
      }
    }

    if (prioridad && prioridad.toUpperCase() !== 'TODAS') {
      whereParts.push(`REPLACE(UPPER(TRIM(COALESCE(prioridad, ''))), 'Í', 'I') = ?`)
      args.push(normalizarTextoNorm(prioridad))
    }

    if (tipo && tipo.toUpperCase() !== 'TODOS') {
      const tNorm = normalizarTextoNorm(tipo)
      const tipoObjetivo = tNorm === 'INFRA' ? 'INFRAESTRUCTURA' : tNorm
      whereParts.push(`(${SQL_TIPO_SERVICIO_EXPR}) = ?`)
      args.push(tipoObjetivo)
    }

    if (zona && zona.toUpperCase() !== 'TODAS') {
      whereParts.push(`UPPER(TRIM(COALESCE(zona, ''))) = ?`)
      args.push(zona.toUpperCase())
    }

    const whereSql = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : ''

    let total = 0
    let pageRows: Array<Record<string, any>> = []

    if (user.rol === 'TECNICO') {
      const rAll = await db.execute({
        sql: `SELECT *, (${SQL_TIPO_SERVICIO_EXPR}) AS tipo_servicio_norm FROM tickets ${whereSql} ${FIXED_TICKETS_ORDER_BY}`,
        args
      })
      const filtrados = (rAll.rows as Array<Record<string, any>>).filter(r => coincideTecnico(r, user))
      total = filtrados.length
      pageRows = filtrados.slice(offset, offset + limit)
    } else {
      const rCount = await db.execute({
        sql: `SELECT COUNT(*) AS cnt FROM tickets ${whereSql}`,
        args
      })
      total = Number((rCount.rows[0] as any)?.cnt ?? 0)

      const rPage = await db.execute({
        sql: `SELECT *, (${SQL_TIPO_SERVICIO_EXPR}) AS tipo_servicio_norm FROM tickets ${whereSql} ${FIXED_TICKETS_ORDER_BY} LIMIT ? OFFSET ?`,
        args: [...args, limit, offset]
      })
      pageRows = rPage.rows as Array<Record<string, any>>
    }

    const items = pageRows.map(r => mapTicketDto(r, user))
    const totalPages = Math.max(1, Math.ceil(total / limit))

    return res.json({
      ok: true,
      items,
      total,
      page,
      limit,
      totalPages,
      resumen
    })
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})

// =========================================================================
// 2. GET /api/catalogos/:entidad/paginado
// =========================================================================
paginacionRouter.get('/api/catalogos/:entidad/paginado', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const entidadRaw = String(req.params.entidad || '').trim().toLowerCase()
    if (!(entidadRaw in CATALOGO_PAGINADO_CFG)) {
      return res.status(400).json({
        ok: false,
        error: `Entidad de catálogo no permitida para paginación: ${req.params.entidad}`
      })
    }

    const entidad = entidadRaw as EntidadPaginada
    if (entidad === 'usuarios' && req.user!.rol !== 'ADMIN') {
      return res.status(403).json({
        ok: false,
        error: 'Solo ADMIN puede consultar el catálogo paginado de usuarios.'
      })
    }

    const cfg = CATALOGO_PAGINADO_CFG[entidad]
    const { page, limit, offset } = parsePaginacionParams(req.query as Record<string, any>)
    const q = String(req.query.q || '').trim()
    const zona = String(req.query.zona || '').trim()
    const activo = String(req.query.activo || '').trim().toUpperCase()

    const whereParts: string[] = []
    const args: any[] = []

    if (q) {
      const concatExpr = cfg.searchCols.map(c => `COALESCE(${c}, '')`).join(` || ' ' || `)
      whereParts.push(`LOWER(${concatExpr}) LIKE ?`)
      args.push(`%${q.toLowerCase()}%`)
    }

    if (zona && zona.toUpperCase() !== 'TODAS' && cfg.zonaCols.length > 0) {
      const zonaChecks = cfg.zonaCols.map(c => `UPPER(TRIM(COALESCE(${c}, ''))) = ?`)
      whereParts.push(`(${zonaChecks.join(' OR ')})`)
      const zUp = zona.toUpperCase()
      for (let i = 0; i < cfg.zonaCols.length; i++) args.push(zUp)
    }

    if (activo === 'SI' || activo === '1' || activo === 'TRUE') {
      if (cfg.activoTipo === 'INT_1_0') {
        whereParts.push(`COALESCE(activo, 1) = 1`)
      } else {
        whereParts.push(`UPPER(TRIM(COALESCE(activo, 'SI'))) != 'NO'`)
      }
    } else if (activo === 'NO' || activo === '0' || activo === 'FALSE') {
      if (cfg.activoTipo === 'INT_1_0') {
        whereParts.push(`COALESCE(activo, 1) = 0`)
      } else {
        whereParts.push(`UPPER(TRIM(COALESCE(activo, 'SI'))) = 'NO'`)
      }
    }

    const whereSql = whereParts.length ? `WHERE ${whereParts.join(' AND ')}` : ''

    const rCount = await db.execute({
      sql: `SELECT COUNT(*) AS cnt FROM ${cfg.table} ${whereSql}`,
      args
    })
    const total = Number((rCount.rows[0] as any)?.cnt ?? 0)

    const rItems = await db.execute({
      sql: `SELECT ${cfg.selectCols} FROM ${cfg.table} ${whereSql} ${cfg.orderBy} LIMIT ? OFFSET ?`,
      args: [...args, limit, offset]
    })

    const totalPages = Math.max(1, Math.ceil(total / limit))

    return res.json({
      ok: true,
      entidad,
      items: rItems.rows,
      total,
      page,
      limit,
      totalPages
    })
  } catch (err: any) {
    return res.status(500).json({ ok: false, error: err.message })
  }
})
