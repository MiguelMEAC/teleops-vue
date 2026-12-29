export type CategoriaEventoDespacho =
  | 'despacho'
  | 'visita'
  | 'novedad'
  | 'auditoria'
  | 'rechazo'
  | 'cierre'
  | 'admin'

export interface EventoDespachoInfo {
  codigo: string
  etiqueta: string
  clases: string
  punto: string
  categoria: CategoriaEventoDespacho
}

export interface EvidenciaItem {
  url: string
  tipo: 'imagen' | 'pdf'
  nombre: string
}

export const EVENTOS_DESPACHO: readonly EventoDespachoInfo[] = [
  {
    codigo: 'CREACION',
    etiqueta: 'Creación de orden',
    clases: 'bg-slate-100 text-slate-700 border-slate-200',
    punto: 'bg-slate-500',
    categoria: 'despacho'
  },
  {
    codigo: 'PROGRAMADO',
    etiqueta: 'Programado',
    clases: 'bg-blue-50 text-blue-700 border-blue-200',
    punto: 'bg-blue-600',
    categoria: 'despacho'
  },
  {
    codigo: 'REPROGRAMADO',
    etiqueta: 'Reprogramado',
    clases: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    punto: 'bg-indigo-600',
    categoria: 'despacho'
  },
  {
    codigo: 'VISITA_CONFIRMADA',
    etiqueta: 'Visita confirmada',
    clases: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    punto: 'bg-emerald-600',
    categoria: 'visita'
  },
  {
    codigo: 'VISITA_NOVEDAD',
    etiqueta: 'Novedad de visita',
    clases: 'bg-amber-50 text-amber-800 border-amber-200',
    punto: 'bg-amber-500',
    categoria: 'novedad'
  },
  {
    codigo: 'POSPOSICION_PREVENTIVA',
    etiqueta: 'Posposición preventiva',
    clases: 'bg-orange-50 text-orange-800 border-orange-200',
    punto: 'bg-orange-500',
    categoria: 'novedad'
  },
  {
    codigo: 'VISITA_PARCIAL_PENDIENTE',
    etiqueta: 'En espera (visita parcial)',
    clases: 'bg-yellow-50 text-yellow-800 border-yellow-200',
    punto: 'bg-yellow-500',
    categoria: 'novedad'
  },
  {
    codigo: 'FALTA_MATERIAL',
    etiqueta: 'Falta de material',
    clases: 'bg-rose-50 text-rose-800 border-rose-200',
    punto: 'bg-rose-600',
    categoria: 'rechazo'
  },
  {
    codigo: 'AUDITORIA_SOLICITADA',
    etiqueta: 'Enviado a auditoría',
    clases: 'bg-amber-50 text-amber-900 border-amber-300',
    punto: 'bg-amber-600',
    categoria: 'auditoria'
  },
  {
    codigo: 'RECHAZO_DOCUMENTAL',
    etiqueta: 'Rechazo documental',
    clases: 'bg-rose-50 text-rose-800 border-rose-200',
    punto: 'bg-rose-500',
    categoria: 'rechazo'
  },
  {
    codigo: 'RECHAZO_REPROGRAMAR',
    etiqueta: 'Rechazo terreno / Reprogramar',
    clases: 'bg-red-50 text-red-800 border-red-200',
    punto: 'bg-red-600',
    categoria: 'rechazo'
  },
  {
    codigo: 'SUBSANACION_EVIDENCIAS',
    etiqueta: 'Subsanación de evidencias',
    clases: 'bg-sky-50 text-sky-800 border-sky-200',
    punto: 'bg-sky-600',
    categoria: 'auditoria'
  },
  {
    codigo: 'AUDITORIA_APROBADA',
    etiqueta: 'Auditoría aprobada',
    clases: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    punto: 'bg-emerald-600',
    categoria: 'cierre'
  },
  {
    codigo: 'CIERRE_AUDITADO',
    etiqueta: 'Cierre auditado',
    clases: 'bg-emerald-100 text-emerald-900 border-emerald-300',
    punto: 'bg-emerald-700',
    categoria: 'cierre'
  },
  {
    codigo: 'CIERRE',
    etiqueta: 'Cierre operativo',
    clases: 'bg-teal-50 text-teal-800 border-teal-200',
    punto: 'bg-teal-600',
    categoria: 'cierre'
  },
  {
    codigo: 'CIERRE_JORNADA_7PM',
    etiqueta: 'Cierre jornada 7 PM',
    clases: 'bg-violet-50 text-violet-800 border-violet-200',
    punto: 'bg-violet-600',
    categoria: 'novedad'
  },
  {
    codigo: 'CANCELACION_ADMIN',
    etiqueta: 'Cancelación administrativa',
    clases: 'bg-rose-100 text-rose-900 border-rose-300',
    punto: 'bg-rose-700',
    categoria: 'admin'
  },
  {
    codigo: 'CAMBIO_ESTADO_ADMIN',
    etiqueta: 'Cambio de estado admin',
    clases: 'bg-slate-100 text-slate-800 border-slate-300',
    punto: 'bg-slate-600',
    categoria: 'admin'
  }
] as const

const MAPA_EVENTOS: Record<string, EventoDespachoInfo> = Object.fromEntries(
  EVENTOS_DESPACHO.map(ev => [ev.codigo, ev])
)

const ALIAS_EVENTOS: Record<string, string> = {
  ASIGNACION: 'PROGRAMADO',
  PROGRAMACION: 'PROGRAMADO',
  CONFIRMACION_VISITA: 'VISITA_CONFIRMADA',
  CONFIRMADA: 'VISITA_CONFIRMADA',
  CONFIRMACION: 'VISITA_CONFIRMADA',
  NOVEDAD_VISITA: 'VISITA_NOVEDAD',
  NOVEDAD: 'VISITA_NOVEDAD',
  'POR CONFIRMAR': 'VISITA_NOVEDAD',
  POSPONER: 'POSPOSICION_PREVENTIVA',
  EN_ESPERA: 'VISITA_PARCIAL_PENDIENTE',
  FALTA_MATERIAL_BODEGA: 'FALTA_MATERIAL',
  RECHAZO_EVIDENCIAS: 'RECHAZO_DOCUMENTAL',
  RECHAZO_ACTIVIDAD_INCOMPLETA: 'RECHAZO_REPROGRAMAR',
  RECHAZO_AUDITORIA: 'RECHAZO_REPROGRAMAR',
  RECHAZO: 'RECHAZO_REPROGRAMAR',
  SUBSANACION: 'SUBSANACION_EVIDENCIAS',
  APROBADO: 'AUDITORIA_APROBADA',
  CANCELADO: 'CANCELACION_ADMIN',
  CANCELAR_TICKET: 'CANCELACION_ADMIN',
  EVIDENCIAS_REEMPLAZADAS: 'SUBSANACION_EVIDENCIAS',
  SUBIR_EVIDENCIA: 'SUBSANACION_EVIDENCIAS'
}

function humanizarCodigoEvento(raw: string): string {
  const limpio = raw
    .replace(/[_-]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
  if (!limpio) return 'Evento operativo'
  return limpio.charAt(0).toUpperCase() + limpio.slice(1)
}

export function obtenerBadgeEvento(evento?: string | null): EventoDespachoInfo {
  const raw = String(evento || '').trim()
  if (!raw) {
    return {
      codigo: 'EVENTO',
      etiqueta: 'Evento operativo',
      clases: 'bg-slate-100 text-slate-700 border-slate-200',
      punto: 'bg-slate-400',
      categoria: 'admin'
    }
  }
  const clave = raw.toUpperCase()
  const canonico = MAPA_EVENTOS[clave] || (ALIAS_EVENTOS[clave] ? MAPA_EVENTOS[ALIAS_EVENTOS[clave]] : undefined)
  if (canonico) return canonico

  return {
    codigo: clave,
    etiqueta: humanizarCodigoEvento(raw),
    clases: 'bg-slate-100 text-slate-700 border-slate-200',
    punto: 'bg-slate-400',
    categoria: 'admin'
  }
}

export function sanitizarUrlEvidencia(url?: string | null): string | null {
  const raw = String(url || '').trim()
  if (!raw) return null
  if (/[\u0000-\u001F\u007F]/.test(raw)) return null

  if (raw.startsWith('/uploads/')) {
    if (raw.includes('..') || raw.includes('\\') || /\s/.test(raw)) return null
    return raw
  }

  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href
    }
    return null
  } catch {
    return null
  }
}

function extraerNombreUrl(url: string): string {
  try {
    const sinQuery = url.split(/[?#]/)[0]
    const segmentos = sinQuery.split('/').filter(Boolean)
    const ultimo = segmentos[segmentos.length - 1]
    if (ultimo) return decodeURIComponent(ultimo)
  } catch {
    // fallback silencioso
  }
  return 'evidencia'
}

export function extraerListaEvidencias(raw: unknown): EvidenciaItem[] {
  if (!raw) return []

  let candidatos: string[] = []
  if (Array.isArray(raw)) {
    candidatos = raw.map(v => String(v ?? '').trim()).filter(Boolean)
  } else if (typeof raw === 'string') {
    const trimmed = raw.trim()
    if (!trimmed) return []
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed)
        if (Array.isArray(parsed)) {
          candidatos = parsed.map(v => String(v ?? '').trim()).filter(Boolean)
        }
      } catch {
        candidatos = trimmed.split(/[\r\n,;]+/).map(s => s.trim()).filter(Boolean)
      }
    } else {
      candidatos = trimmed.split(/[\r\n,;]+/).map(s => s.trim()).filter(Boolean)
    }
  } else {
    return []
  }

  const vistos = new Set<string>()
  const resultado: EvidenciaItem[] = []
  for (const cand of candidatos) {
    const segura = sanitizarUrlEvidencia(cand)
    if (!segura || vistos.has(segura)) continue
    vistos.add(segura)
    const sinQuery = segura.split(/[?#]/)[0].toLowerCase()
    const tipo: 'imagen' | 'pdf' = sinQuery.endsWith('.pdf') ? 'pdf' : 'imagen'
    resultado.push({
      url: segura,
      tipo,
      nombre: extraerNombreUrl(segura)
    })
  }
  return resultado
}
