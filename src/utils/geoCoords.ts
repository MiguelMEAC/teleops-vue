export interface CoordenadasValidas {
  lat: number
  lng: number
}

/**
 * Parsea un valor de coordenada sin tratar 0 numérico como falsy.
 */
export function parsearCoord(val: unknown): number {
  if (val === null || val === undefined || val === '') return NaN
  const s = typeof val === 'string' ? val.trim().replace(',', '.') : String(val)
  if (!s) return NaN
  const n = Number(s)
  return Number.isFinite(n) ? n : NaN
}

/**
 * Valida coordenadas geográficas:
 * - Finite numbers
 * - lat en [-90, 90], lng en [-180, 180]
 * - Rechaza (0, 0) como coordenada vacía, pero permite una sola coordenada 0 válida (ej. 0, -73.1)
 */
export function validarCoordenadas(latIn: unknown, lngIn: unknown): CoordenadasValidas | null {
  const lat = parsearCoord(latIn)
  const lng = parsearCoord(lngIn)
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return null
  if (lat < -90 || lat > 90 || lng < -180 || lng > 180) return null
  if (lat === 0 && lng === 0) return null
  return { lat, lng }
}

/**
 * Extrae coordenadas desde objeto {lat, lng}, string "lat, lng" o JSON string.
 */
export function extraerCoordenadas(input: unknown): CoordenadasValidas | null {
  if (!input) return null
  if (typeof input === 'object') {
    const o = input as Record<string, unknown>
    const rawLat = o.lat !== undefined && o.lat !== null && o.lat !== '' ? o.lat : o.latitud
    const rawLng = o.lng !== undefined && o.lng !== null && o.lng !== '' ? o.lng : o.longitud
    return validarCoordenadas(rawLat, rawLng)
  }
  if (typeof input === 'string') {
    const s = input.trim()
    if (!s) return null
    if (s.startsWith('{')) {
      try {
        return extraerCoordenadas(JSON.parse(s))
      } catch {
        return null
      }
    }
    const parts = s.split(/[,;]+/)
    if (parts.length >= 2) {
      return validarCoordenadas(parts[0], parts[1])
    }
  }
  return null
}

export function esIpv4ValidaOVacia(ip: unknown): boolean {
  const s = String(ip ?? '').trim()
  if (!s) return true
  const m = s.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/)
  if (!m) return false
  return m.slice(1).every((oct) => {
    const n = Number(oct)
    return n >= 0 && n <= 255
  })
}
