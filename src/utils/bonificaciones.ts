export const BONIF_META_PUNTOS = 30
export const BONIF_BASE_COP = 200000
export const BONIF_EXTRA_PUNTO_COP = 40000

export type PresetBonificacion = 'este_mes' | 'mes_anterior' | '15_dias' | 'ano_actual' | 'historico'

export interface CalculoBonificacionCOP {
  esCorteMensual: boolean
  metaPuntos: number
  calificaBonificacion: boolean
  porcentajeMeta: number
  faltantesMeta: number
  puntosExtra: number
  bonoBaseCop: number
  bonoExtraCop: number
  totalBonificacionCop: number
}

export function esPeriodoMensualBonificacion(desdeStr?: string, hastaStr?: string): boolean {
  const d = String(desdeStr || '').trim()
  const h = String(hastaStr || '').trim()
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || !/^\d{4}-\d{2}-\d{2}$/.test(h)) return false
  return d.slice(0, 7) === h.slice(0, 7) && d <= h
}

/**
 * Fórmula exacta de PRINCIPAL/Catalogos_Admin.gs (líneas 184-211):
 * - Meta mensual: 30 puntos -> $200.000 COP base
 * - Puntos extra (> 30): +$40.000 COP por punto adicional (redondeado con Math.round)
 * - Solo califica en corte mensual (esCorteMensual === true)
 */
export function calcularBonificacionCOP(puntos: number, esCorteMensual = true): CalculoBonificacionCOP {
  const pts = Number(Number(puntos || 0).toFixed(1))
  const mensual = Boolean(esCorteMensual)
  const califica = mensual && pts >= BONIF_META_PUNTOS
  const puntosExtra = califica ? Number((pts - BONIF_META_PUNTOS).toFixed(1)) : 0
  const bonoBaseCop = califica ? BONIF_BASE_COP : 0
  const bonoExtraCop = califica ? Math.round(puntosExtra * BONIF_EXTRA_PUNTO_COP) : 0
  const porcentajeMeta = Math.min(100, Math.max(0, Math.round((pts / BONIF_META_PUNTOS) * 100)))

  return {
    esCorteMensual: mensual,
    metaPuntos: BONIF_META_PUNTOS,
    calificaBonificacion: califica,
    porcentajeMeta,
    faltantesMeta: mensual && !califica ? Number(Math.max(0, BONIF_META_PUNTOS - pts).toFixed(1)) : 0,
    puntosExtra,
    bonoBaseCop,
    bonoExtraCop,
    totalBonificacionCop: bonoBaseCop + bonoExtraCop,
  }
}

export function formatearCOP(valor: number): string {
  return '$' + Math.round(Number(valor || 0)).toLocaleString('es-CO')
}

export function obtenerRangoPresetBonificacion(
  preset: PresetBonificacion,
  refDate = new Date()
): { desde: string; hasta: string; mes?: string; esCorteMensual: boolean } {
  const pad = (n: number) => String(n).padStart(2, '0')
  const y = refDate.getFullYear()
  const m = refDate.getMonth()
  const d = refDate.getDate()

  if (preset === 'este_mes') {
    const lastDay = new Date(y, m + 1, 0).getDate()
    const mes = `${y}-${pad(m + 1)}`
    return { desde: `${mes}-01`, hasta: `${mes}-${pad(lastDay)}`, mes, esCorteMensual: true }
  }
  if (preset === 'mes_anterior') {
    const prevY = m === 0 ? y - 1 : y
    const prevM = m === 0 ? 11 : m - 1
    const lastDay = new Date(prevY, prevM + 1, 0).getDate()
    const mes = `${prevY}-${pad(prevM + 1)}`
    return { desde: `${mes}-01`, hasta: `${mes}-${pad(lastDay)}`, mes, esCorteMensual: true }
  }
  if (preset === '15_dias') {
    const d15 = new Date(refDate.getTime() - 15 * 86400000)
    const desde = `${d15.getFullYear()}-${pad(d15.getMonth() + 1)}-${pad(d15.getDate())}`
    const hasta = `${y}-${pad(m + 1)}-${pad(d)}`
    return { desde, hasta, esCorteMensual: false }
  }
  if (preset === 'ano_actual') {
    const desde = `${y}-01-01`
    const hasta = `${y}-${pad(m + 1)}-${pad(d)}`
    return { desde, hasta, esCorteMensual: false }
  }
  return { desde: '', hasta: '', esCorteMensual: false }
}
