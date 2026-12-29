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

function esPuntoGeoValido(lat: number, lng: number): boolean {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return false
  if (lat === 0 && lng === 0) return false
  return true
}

/**
 * Calcula la distancia Haversine en kilómetros (radio terrestre 6371 km),
 * redondeada a 2 decimales. Devuelve null si algún punto es inválido o (0, 0).
 */
export function calcularDistanciaHaversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number | null {
  if (!esPuntoGeoValido(lat1, lng1) || !esPuntoGeoValido(lat2, lng2)) return null
  if (lat1 === lat2 && lng1 === lng2) return 0

  const toRad = (deg: number) => (deg * Math.PI) / 180
  const R = 6371
  const dLat = toRad(lat2 - lat1)
  const dLng = toRad(lng2 - lng1)
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) * Math.sin(dLng / 2)
  const clampedA = Math.min(1, Math.max(0, a))
  const c = 2 * Math.atan2(Math.sqrt(clampedA), Math.sqrt(1 - clampedA))
  return Math.round(R * c * 100) / 100
}

/**
 * Estima el tiempo de desplazamiento en minutos dada una distancia en km y velocidad promedio.
 */
export function estimarTiempoMinutos(km: number, velocidadKmh = 35): number | null {
  if (!Number.isFinite(km) || km < 0) return null
  if (!Number.isFinite(velocidadKmh) || velocidadKmh <= 0) return null
  if (km === 0) return 0
  return Math.max(1, Math.round((km / velocidadKmh) * 60))
}
