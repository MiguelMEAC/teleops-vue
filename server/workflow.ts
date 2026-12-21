import type { RolTeleOps } from './auth'

export type EstadoTicket =
  | 'Creado'
  | 'Programado'
  | 'Pendiente'
  | 'POSPONER'
  | 'EN_ESPERA'
  | 'PENDIENTE_REPROGRAMACION'
  | 'Auditar'
  | 'REVISOR_SOPORTE'
  | 'DEBUILT_PENDIENTE'
  | 'Cerrado'
  | 'Cancelado'

export const ESTADOS_TICKET: EstadoTicket[] = [
  'Creado',
  'Programado',
  'Pendiente',
  'POSPONER',
  'EN_ESPERA',
  'PENDIENTE_REPROGRAMACION',
  'Auditar',
  'REVISOR_SOPORTE',
  'DEBUILT_PENDIENTE',
  'Cerrado',
  'Cancelado'
]

export const WORKFLOW: Record<EstadoTicket, EstadoTicket[]> = {
  Creado: ['Programado', 'Cancelado', 'PENDIENTE_REPROGRAMACION'],
  Programado: ['Pendiente', 'Auditar', 'Cancelado', 'POSPONER', 'EN_ESPERA', 'PENDIENTE_REPROGRAMACION'],
  Pendiente: ['Programado', 'Auditar', 'Cancelado', 'POSPONER', 'EN_ESPERA', 'PENDIENTE_REPROGRAMACION'],
  Auditar: ['Cerrado', 'PENDIENTE_REPROGRAMACION', 'REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'],
  PENDIENTE_REPROGRAMACION: ['Programado', 'Cancelado'],
  REVISOR_SOPORTE: ['Auditar', 'Cancelado'],
  DEBUILT_PENDIENTE: ['Auditar', 'Cancelado'],
  POSPONER: ['Programado', 'Pendiente', 'Auditar', 'PENDIENTE_REPROGRAMACION', 'Cancelado'],
  EN_ESPERA: ['Programado', 'Pendiente', 'Auditar', 'PENDIENTE_REPROGRAMACION', 'Cancelado'],
  Cerrado: [],
  Cancelado: []
}

export interface ValidarTransicionOpts {
  permitirCancelacionCerrado?: boolean
  esEdicionManual?: boolean
}

export function validarTransicion(
  actualRaw: string,
  destinoRaw: string,
  rol: RolTeleOps,
  opts: ValidarTransicionOpts = {}
): void {
  const actual = String(actualRaw || '').trim() as EstadoTicket
  const destino = String(destinoRaw || '').trim() as EstadoTicket

  if (!ESTADOS_TICKET.includes(actual)) {
    throw new Error(`Estado actual desconocido: ${actualRaw}`)
  }
  if (!ESTADOS_TICKET.includes(destino)) {
    throw new Error(`Estado destino inválido: ${destinoRaw}`)
  }
  if (actual === 'Cancelado') {
    throw new Error('Un ticket Cancelado es inmutable y no admite cambios ni reprogramación.')
  }
  if (opts.esEdicionManual && destino === 'Cerrado') {
    throw new Error('No se permite saltar directamente a Cerrado desde edición manual; debe pasar por Auditoría.')
  }
  if (actual === 'Cerrado' && destino === 'Cancelado' && opts.permitirCancelacionCerrado && rol === 'ADMIN') {
    return
  }
  const permitidos = WORKFLOW[actual] || []
  if (!permitidos.includes(destino)) {
    throw new Error(`Transición no permitida: ${actual} → ${destino} (rol ${rol}).`)
  }
}

export interface ActividadBaremo {
  actividad_id?: string
  nombre_actividad?: string
  valor?: number | string
  tipo_entidad?: string
}

export interface EntidadInfo {
  tecnologia?: string
  proveedor_red?: string
  nombre?: string
  zona?: string
}

/**
 * Valida aislamiento STARLINK exclusivo para ESCUELA y compatibilidad actividad <-> entidad.
 */
export function validarCompatibilidadEntidad(
  tipoEntidadRaw: string,
  entidad?: EntidadInfo | null,
  actividad?: ActividadBaremo | null
): void {
  const tipo = String(tipoEntidadRaw || 'CLIENTE').trim().toUpperCase()
  const tecEnt = String(entidad?.tecnologia || '').trim().toUpperCase()
  const nomAct = String(actividad?.nombre_actividad || '').trim().toUpperCase()

  if (tipo !== 'ESCUELA') {
    if (tecEnt.includes('STARLINK') || nomAct.includes('STARLINK')) {
      throw new Error('Regla de aislamiento: la tecnología STARLINK es exclusiva para entidades tipo ESCUELA.')
    }
  }

  const tipoAct = String(actividad?.tipo_entidad || '').trim().toUpperCase()
  if (tipoAct && tipoAct !== 'TODOS' && tipoAct !== 'GENERAL' && tipoAct !== tipo) {
    throw new Error(`La actividad "${actividad?.nombre_actividad || actividad?.actividad_id}" corresponde a ${tipoAct}, no a ${tipo}.`)
  }
}

/**
 * Regla #7:
 * - INTERNO => 0 puntos siempre.
 * - ESCUELA => valor completo del baremo.
 * - CLIENTE Fibra/FTTH/GPON mantenimiento => 0 puntos; instalación => valor completo.
 * - Otros CLIENTE / INFRAESTRUCTURA => valor completo del baremo.
 */
export function calcularPuntosTipologia(
  actividad: ActividadBaremo | null | undefined,
  tipoEntidadRaw: string,
  entidad?: EntidadInfo | null
): number {
  const tipo = String(tipoEntidadRaw || 'CLIENTE').trim().toUpperCase()
  if (tipo === 'INTERNO') return 0

  const base = Number(actividad?.valor ?? 0)
  const valorBaremo = Number.isFinite(base) && base > 0 ? base : 0

  if (tipo === 'ESCUELA') return valorBaremo

  if (tipo === 'CLIENTE') {
    const tec = String(entidad?.tecnologia || '').toUpperCase()
    const nomAct = String(actividad?.nombre_actividad || '').toUpperCase()
    const esFibra = /FIBRA|FTTH|GPON/.test(tec) || /FIBRA|FTTH|GPON/.test(nomAct)
    const esInstalacion = /INSTALAC|MIGRAC|TRASLADO/.test(nomAct)
    if (esFibra && !esInstalacion) return 0
  }

  return valorBaremo
}

export interface SqlExecutor {
  execute: (stmt: string | { sql: string; args: any[] }) => Promise<{ rows: any[] }>
}

export function ahoraBogotaIso(): string {
  const d = new Date(Date.now() - 5 * 3600 * 1000)
  return d.toISOString().replace('T', ' ').slice(0, 19)
}

export function hoyBogotaYmd(): string {
  return ahoraBogotaIso().slice(0, 10)
}

export async function registrarAsignacion(
  exec: SqlExecutor,
  params: {
    ticketId: string
    evento: string
    fechaProgramada?: string
    horaProgramada?: string
    tecnicoId?: string
    tecnicoNombre?: string
    estadoVisita?: string
    observacion?: string
    puntosOtorgados?: number
    evidenciasUrl?: string
    creadoPor: string
  }
): Promise<string> {
  const asigId = `ASG-${Date.now()}-${Math.floor(Math.random() * 1000)}`
  await exec.execute({
    sql: `INSERT INTO asignaciones (
            asignacion_id, ticket_id, evento, fecha_programada, hora_programada,
            tecnico_id, tecnico_nombre, estado_visita, observacion, puntos_otorgados,
            evidencias_url, creado_por, fecha_registro
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      asigId,
      params.ticketId,
      params.evento,
      params.fechaProgramada || '',
      params.horaProgramada || '',
      params.tecnicoId || '',
      params.tecnicoNombre || '',
      params.estadoVisita || '',
      params.observacion || '',
      Number(params.puntosOtorgados ?? 0),
      params.evidenciasUrl || '',
      params.creadoPor,
      ahoraBogotaIso()
    ]
  })
  return asigId
}

export async function registrarCambioAudit(
  exec: SqlExecutor,
  params: {
    usuarioEmail: string
    entidad: string
    entidadId: string
    accion: string
    campo?: string
    valorAnterior?: string
    valorNuevo?: string
    detalle?: string
  }
): Promise<string> {
  const cambioId = `AUD-${Date.now()}-${Math.floor(Math.random() * 1000)}`
  await exec.execute({
    sql: `INSERT INTO registro_cambios (
            cambio_id, fecha, usuario_email, entidad, entidad_id, accion,
            campo, valor_anterior, valor_nuevo, detalle
          ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    args: [
      cambioId,
      ahoraBogotaIso(),
      params.usuarioEmail,
      params.entidad,
      params.entidadId,
      params.accion,
      params.campo || '',
      params.valorAnterior || '',
      params.valorNuevo || '',
      params.detalle || ''
    ]
  })
  return cambioId
}

/**
 * Sincroniza liquidacion_puntos para un ticket:
 * - Si está Cerrado, no es INTERNO y tiene puntos > 0 -> borra previos e inserta fila(s) en liquidacion_puntos.
 * - Si NO está Cerrado, es Cancelado, es INTERNO o puntos <= 0 -> elimina cualquier fila previa del ticket.
 */
export async function syncLiquidacionTicket(
  exec: SqlExecutor,
  ticketId: string,
  operadorEmail = 'Sistema'
): Promise<void> {
  await exec.execute({
    sql: 'DELETE FROM liquidacion_puntos WHERE ticket_id = ?',
    args: [ticketId]
  })

  const tkRes = await exec.execute({
    sql: 'SELECT * FROM tickets WHERE ticket_id = ? OR numero_ticket = ? LIMIT 1',
    args: [ticketId, ticketId]
  })
  const tk = tkRes.rows[0] as Record<string, any> | undefined
  if (!tk) return

  const estadoU = String(tk.estado || '').trim().toUpperCase()
  const tipoU = String(tk.tipo_ticket || tk.tipo_servicio || 'CLIENTE').trim().toUpperCase()
  const pts = Number(tk.puntos_otorgados ?? tk.puntos ?? 0)
  if (estadoU !== 'CERRADO' || tipoU === 'INTERNO' || !Number.isFinite(pts) || pts <= 0) {
    return
  }

  let tecIds = String(tk.tecnico_id || '').split(/[,;|]+/).map(s => s.trim()).filter(Boolean)
  let tecNoms = String(tk.tecnico_nombre || '').split(/[,;|]+/).map(s => s.trim()).filter(Boolean)

  if (!tecIds.length) {
    const aRes = await exec.execute({
      sql: 'SELECT tecnico_id, tecnico_nombre FROM asignaciones WHERE ticket_id = ? AND TRIM(COALESCE(tecnico_id, "")) != "" ORDER BY fecha_registro DESC LIMIT 1',
      args: [tk.ticket_id]
    })
    const aRow = aRes.rows[0] as Record<string, any> | undefined
    if (aRow) {
      tecIds = String(aRow.tecnico_id || '').split(/[,;|]+/).map(s => s.trim()).filter(Boolean)
      tecNoms = String(aRow.tecnico_nombre || '').split(/[,;|]+/).map(s => s.trim()).filter(Boolean)
    }
  }
  if (!tecIds.length) return

  const fechaCierre = String(tk.fecha_actualizacion || ahoraBogotaIso()).trim()
  const mes = fechaCierre.slice(0, 7)
  const ptsPorTec = Number((pts / tecIds.length).toFixed(4))

  for (let i = 0; i < tecIds.length; i++) {
    const tid = tecIds[i]
    const tnom = tecNoms[i] || tecNoms[0] || tid
    const liqId = `LIQ-${tk.ticket_id}-${tid}`
    await exec.execute({
      sql: `INSERT OR REPLACE INTO liquidacion_puntos (
              liquidacion_id, ticket_id, fecha_cierre, mes, tecnico_id, tecnico_nombre,
              puntos, actividad_nombre, tipo_ticket, entidad_nombre, zona, operador
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        liqId,
        tk.ticket_id,
        fechaCierre,
        mes,
        tid,
        tnom,
        ptsPorTec,
        String(tk.actividad_nombre || tk.actividad || ''),
        tipoU,
        String(tk.entidad_nombre || tk.cliente_nombre || ''),
        String(tk.zona || ''),
        operadorEmail
      ]
    })
  }
}
