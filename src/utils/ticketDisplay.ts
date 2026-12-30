export type EstadoTicketCanonico =
  | 'Creado'
  | 'Programado'
  | 'Pendiente'
  | 'POSPONER'
  | 'EN_ESPERA'
  | 'PENDIENTE_REPROGRAMACION'
  | 'REVISOR_SOPORTE'
  | 'DEBUILT_PENDIENTE'
  | 'Auditar'
  | 'Cerrado'
  | 'Cancelado'

export interface BadgeEstadoInfo {
  etiqueta: string
  clases: string
  punto: string
}

export interface PrioridadInfo {
  clave: 'critica' | 'alta' | 'media' | 'baja'
  etiqueta: 'Crítica' | 'Alta' | 'Media' | 'Baja'
  clases: string
  punto: string
}

export interface PasoStepperInfo {
  paso: number
  etapa: string
  estadoLegible: string
  esAlerta: boolean
  esCancelado: boolean
  esFinal: boolean
}

const MAPA_ESTADOS_LEGIBLES: Record<string, string> = {
  CREADO: 'Creado',
  PROGRAMADO: 'Programado',
  PENDIENTE: 'Pendiente',
  POSPONER: 'Pospuesto',
  EN_ESPERA: 'En Espera',
  PENDIENTE_REPROGRAMACION: 'Pendiente de Reprogramación',
  REVISOR_SOPORTE: 'En Revisión Soporte',
  DEBUILT_PENDIENTE: 'Pendiente Debuilt',
  AUDITAR: 'Por Auditar',
  CERRADO: 'Cerrado',
  CANCELADO: 'Cancelado',
}

export function formatearEstadoLegible(estado?: string | null): string {
  const raw = String(estado || '').trim()
  if (!raw) return 'Creado'
  const key = raw
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
  if (MAPA_ESTADOS_LEGIBLES[key]) return MAPA_ESTADOS_LEGIBLES[key]
  // Fallback seguro: nunca devolver códigos internos con guiones bajos
  return raw
    .replace(/_/g, ' ')
    .toLowerCase()
    .replace(/\b\w/g, (ch) => ch.toUpperCase())
}

export function obtenerBadgeEstado(estado?: string | null): BadgeEstadoInfo {
  const key = String(estado || 'Creado')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
  const etiqueta = formatearEstadoLegible(estado)

  switch (key) {
    case 'CREADO':
      return { etiqueta, clases: 'bg-slate-100 text-slate-700 border-slate-200', punto: 'bg-slate-400' }
    case 'PROGRAMADO':
      return { etiqueta, clases: 'bg-sky-50 text-sky-700 border-sky-200', punto: 'bg-sky-500' }
    case 'PENDIENTE':
    case 'POSPONER':
    case 'EN_ESPERA':
      return { etiqueta, clases: 'bg-amber-50 text-amber-800 border-amber-200', punto: 'bg-amber-500' }
    case 'PENDIENTE_REPROGRAMACION':
      return { etiqueta, clases: 'bg-orange-50 text-orange-800 border-orange-200', punto: 'bg-orange-500 animate-pulse' }
    case 'REVISOR_SOPORTE':
    case 'DEBUILT_PENDIENTE':
      return { etiqueta, clases: 'bg-rose-50 text-rose-700 border-rose-200', punto: 'bg-rose-500' }
    case 'AUDITAR':
      return { etiqueta, clases: 'bg-blue-50 text-blue-700 border-blue-200', punto: 'bg-blue-500' }
    case 'CERRADO':
      return { etiqueta, clases: 'bg-emerald-50 text-emerald-700 border-emerald-200', punto: 'bg-emerald-500' }
    case 'CANCELADO':
      return { etiqueta, clases: 'bg-slate-200 text-slate-600 border-slate-300 line-through', punto: 'bg-slate-500' }
    default:
      return { etiqueta, clases: 'bg-slate-100 text-slate-700 border-slate-200', punto: 'bg-slate-400' }
  }
}

export function normalizarPrioridad(prioridad?: string | null): PrioridadInfo {
  const norm = String(prioridad || 'Media')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

  if (norm === 'critica' || norm === 'urgente') {
    return {
      clave: 'critica',
      etiqueta: 'Crítica',
      clases: 'bg-rose-100 text-rose-800 border-rose-300 font-bold',
      punto: 'bg-rose-600 animate-pulse',
    }
  }
  if (norm === 'alta') {
    return {
      clave: 'alta',
      etiqueta: 'Alta',
      clases: 'bg-rose-50 text-rose-700 border-rose-200 font-semibold',
      punto: 'bg-rose-500',
    }
  }
  if (norm === 'baja') {
    return {
      clave: 'baja',
      etiqueta: 'Baja',
      clases: 'bg-slate-100 text-slate-600 border-slate-200 font-semibold',
      punto: 'bg-slate-400',
    }
  }
  return {
    clave: 'media',
    etiqueta: 'Media',
    clases: 'bg-amber-50 text-amber-700 border-amber-200 font-semibold',
    punto: 'bg-amber-500',
  }
}

/**
 * Mapea los 11 estados a los 4 pasos del ciclo de vida:
 * 1: Creado
 * 2: Programado / Operación en Terreno (incluye Pendiente, POSPONER, EN_ESPERA, PENDIENTE_REPROGRAMACION)
 * 3: Auditoría / Revisión (incluye Auditar, REVISOR_SOPORTE, DEBUILT_PENDIENTE)
 * 4: Cerrado (o Cancelado marcado aparte)
 */
export function obtenerPasoStepper(estado?: string | null): PasoStepperInfo {
  const key = String(estado || 'Creado')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
  const estadoLegible = formatearEstadoLegible(estado)

  if (key === 'CREADO') {
    return { paso: 1, etapa: 'Creación', estadoLegible, esAlerta: false, esCancelado: false, esFinal: false }
  }
  if (key === 'PROGRAMADO') {
    return { paso: 2, etapa: 'Despacho y Campo', estadoLegible, esAlerta: false, esCancelado: false, esFinal: false }
  }
  if (['PENDIENTE', 'POSPONER', 'EN_ESPERA', 'PENDIENTE_REPROGRAMACION'].includes(key)) {
    return { paso: 2, etapa: 'Despacho y Campo', estadoLegible, esAlerta: true, esCancelado: false, esFinal: false }
  }
  if (key === 'AUDITAR') {
    return { paso: 3, etapa: 'Auditoría', estadoLegible, esAlerta: false, esCancelado: false, esFinal: false }
  }
  if (['REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(key)) {
    return { paso: 3, etapa: 'Auditoría', estadoLegible, esAlerta: true, esCancelado: false, esFinal: false }
  }
  if (key === 'CERRADO') {
    return { paso: 4, etapa: 'Cerrado', estadoLegible, esAlerta: false, esCancelado: false, esFinal: true }
  }
  if (key === 'CANCELADO') {
    return { paso: 4, etapa: 'Cancelado', estadoLegible, esAlerta: true, esCancelado: true, esFinal: true }
  }
  return { paso: 2, etapa: 'En Gestión', estadoLegible, esAlerta: true, esCancelado: false, esFinal: false }
}

export type TipoServicioCanonico = 'CLIENTE' | 'ESCUELA' | 'INFRAESTRUCTURA' | 'INTERNO'

export function normalizarTipoServicio(tipo?: string | null): TipoServicioCanonico | '' {
  const t = String(tipo || '').trim().toUpperCase()
  if (!t) return ''
  if (t === 'INFRA' || t === 'INFRAESTRUCTURA') return 'INFRAESTRUCTURA'
  if (t === 'ESCUELA') return 'ESCUELA'
  if (t === 'INTERNO') return 'INTERNO'
  if (t === 'CLIENTE') return 'CLIENTE'
  return ''
}

export function etiquetaCortaTipoServicio(tipo?: string | null): 'CLIENTE' | 'ESCUELA' | 'INFRA' | 'INTERNO' {
  const norm = normalizarTipoServicio(tipo)
  if (norm === 'INFRAESTRUCTURA') return 'INFRA'
  if (norm === 'ESCUELA') return 'ESCUELA'
  if (norm === 'INTERNO') return 'INTERNO'
  return 'CLIENTE'
}
