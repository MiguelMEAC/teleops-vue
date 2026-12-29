<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-[9700] bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      @click.self="cerrar"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden border-t-4 border-t-[#0B132B] flex flex-col max-h-[90vh]">
        <!-- Header -->
        <div class="px-4 py-3 bg-[#0B132B] text-white flex items-center justify-between gap-2">
          <div class="min-w-0">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-[#FF5E14]">location_on</span>
              <h3 class="text-sm font-bold truncate">{{ titulo || 'Ubicación de Servicio' }}</h3>
            </div>
            <p v-if="coordsValidas" class="text-[11px] font-data-mono text-slate-300 mt-0.5">
              {{ coordsValidas.lat.toFixed(6) }}, {{ coordsValidas.lng.toFixed(6) }}
            </p>
          </div>
          <button
            type="button"
            @click="cerrar"
            class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-white flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <!-- Body -->
        <div class="relative flex-1 min-h-[320px] bg-slate-100">
          <div v-if="!coordsValidas" class="p-8 text-center space-y-2">
            <span class="material-symbols-outlined text-4xl text-slate-400">location_off</span>
            <p class="text-sm font-bold text-slate-700">Coordenadas no disponibles o inválidas</p>
            <p class="text-xs text-slate-500">Esta orden no posee una ubicación GPS válida en el rango geográfico.</p>
          </div>

          <div v-else-if="modoFallback" class="p-8 text-center space-y-3">
            <span class="material-symbols-outlined text-4xl text-amber-500">cloud_off</span>
            <p class="text-sm font-bold text-slate-700">Mapa interactivo no disponible sin conexión</p>
            <p class="text-xs font-data-mono text-slate-600">
              {{ coordsValidas.lat.toFixed(6) }}, {{ coordsValidas.lng.toFixed(6) }}
            </p>
            <a
              :href="googleMapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#0B132B] text-white text-xs font-bold hover:bg-[#1B284F]"
            >
              Abrir en Google Maps
            </a>
          </div>

          <div
            v-show="coordsValidas && !modoFallback"
            ref="mapContainerRef"
            class="w-full h-[360px]"
          ></div>

          <!-- Estado de ruta / GPS superpuesto limpio -->
          <div
            v-if="coordsValidas && (rutaInfo || gpsError || calculandoRuta)"
            class="px-4 py-2 bg-white border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap text-xs"
          >
            <div v-if="gpsError" class="inline-flex items-center gap-1.5 text-rose-700 font-medium">
              <span class="material-symbols-outlined text-[15px]">warning</span>
              <span>{{ gpsError }}</span>
            </div>
            <div v-else-if="calculandoRuta" class="inline-flex items-center gap-1.5 text-slate-600 font-medium">
              <span class="material-symbols-outlined text-[15px] animate-spin">progress_activity</span>
              <span>Calculando ruta hacia el sitio...</span>
            </div>
            <div v-else-if="rutaInfo" class="flex items-center gap-2 flex-wrap">
              <span
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border"
                :class="rutaInfo.esReal
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-amber-50 text-amber-800 border-amber-200'"
              >
                <span class="material-symbols-outlined text-[13px]">{{ rutaInfo.esReal ? 'directions_car' : 'straighten' }}</span>
                <span>{{ rutaInfo.esReal ? 'Ruta vial' : 'Línea recta (estimado)' }}</span>
              </span>
              <span class="font-data-mono font-bold text-[#0B132B]">
                {{ rutaInfo.km.toFixed(2) }} km • {{ rutaInfo.esReal ? '' : '~' }}{{ rutaInfo.minutos }} min
              </span>
            </div>
            <span v-if="tecnicoCoords" class="text-[10.5px] font-data-mono text-slate-500">
              Técnico: {{ tecnicoCoords.lat.toFixed(4) }}, {{ tecnicoCoords.lng.toFixed(4) }}
            </span>
          </div>
        </div>

        <!-- Footer -->
        <div v-if="coordsValidas" class="px-4 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 flex-wrap">
          <div class="text-xs text-slate-600 truncate max-w-[220px]">
            {{ subtitulo || '' }}
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              :disabled="gpsCargando"
              @click="obtenerUbicacionTecnico"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#0B132B] hover:bg-[#1B284F] disabled:opacity-60 text-white text-xs font-bold cursor-pointer transition-colors"
            >
              <span class="material-symbols-outlined text-[15px] text-[#FF5E14]">my_location</span>
              <span>{{ gpsCargando ? 'Ubicando...' : 'Mi ubicación GPS' }}</span>
            </button>
            <a
              :href="googleMapsUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              Google Maps
            </a>
            <a
              :href="wazeUrl"
              target="_blank"
              rel="noopener noreferrer"
              class="px-3 py-1.5 rounded-lg bg-[#00A8E8] text-white text-xs font-bold hover:bg-sky-600"
            >
              Waze
            </a>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import {
  extraerCoordenadas,
  validarCoordenadas,
  calcularDistanciaHaversineKm,
  estimarTiempoMinutos,
  type CoordenadasValidas
} from '@/utils/geoCoords'

const props = defineProps<{
  visible: boolean
  lat?: unknown
  lng?: unknown
  coordenadas?: unknown
  titulo?: string
  subtitulo?: string
}>()

const emit = defineEmits<{ (e: 'close'): void }>()

const mapContainerRef = ref<HTMLDivElement | null>(null)
const modoFallback = ref(false)
const gpsCargando = ref(false)
const calculandoRuta = ref(false)
const gpsError = ref<string | null>(null)
const tecnicoCoords = ref<CoordenadasValidas | null>(null)
const rutaInfo = ref<{ km: number; minutos: number; esReal: boolean } | null>(null)

let mapInstance: any = null
let techMarker: any = null
let routeLayer: any = null
let activeAbort: AbortController | null = null
let routeAbort: AbortController | null = null
let routeTimer: ReturnType<typeof setTimeout> | null = null
const initTimers: Array<ReturnType<typeof setTimeout>> = []

const coordsValidas = computed(() => {
  if (props.lat !== undefined || props.lng !== undefined) {
    const direct = validarCoordenadas(props.lat, props.lng)
    if (direct) return direct
  }
  return extraerCoordenadas(props.coordenadas)
})

const googleMapsUrl = computed(() =>
  coordsValidas.value ? `https://www.google.com/maps/search/?api=1&query=${coordsValidas.value.lat},${coordsValidas.value.lng}` : '#'
)

const wazeUrl = computed(() =>
  coordsValidas.value ? `https://waze.com/ul?ll=${coordsValidas.value.lat},${coordsValidas.value.lng}&navigate=yes` : '#'
)

function escaparHtml(s: string): string {
  return s.replace(/[&<>"']/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch] || ch))
}

function limpiarRutaPendiente() {
  if (routeTimer) {
    clearTimeout(routeTimer)
    routeTimer = null
  }
  if (routeAbort) {
    try { routeAbort.abort() } catch {}
    routeAbort = null
  }
}

function limpiarInstancia() {
  while (initTimers.length) {
    const tid = initTimers.pop()
    if (tid) clearTimeout(tid)
  }
  limpiarRutaPendiente()
  if (activeAbort) {
    try { activeAbort.abort() } catch {}
    activeAbort = null
  }
  if (routeLayer) {
    try { routeLayer.remove() } catch {}
    routeLayer = null
  }
  if (techMarker) {
    try { techMarker.remove() } catch {}
    techMarker = null
  }
  if (mapInstance) {
    try { mapInstance.remove() } catch {}
    mapInstance = null
  }
  const el = mapContainerRef.value as any
  if (el && el._leaflet_id) {
    try { delete el._leaflet_id } catch {}
    el.innerHTML = ''
  }
  gpsCargando.value = false
  calculandoRuta.value = false
  gpsError.value = null
  tecnicoCoords.value = null
  rutaInfo.value = null
}

async function asegurarLeafletLazy(): Promise<any | null> {
  if (typeof window === 'undefined') return null
  if ((window as any).L) return (window as any).L
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return null

  return new Promise((resolve) => {
    if (!document.getElementById('teleops-leaflet-css')) {
      const link = document.createElement('link')
      link.id = 'teleops-leaflet-css'
      link.rel = 'stylesheet'
      link.href = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.css'
      document.head.appendChild(link)
    }
    const existing = document.getElementById('teleops-leaflet-js') as HTMLScriptElement | null
    if (existing) {
      const tid = setTimeout(() => resolve((window as any).L || null), 1200)
      initTimers.push(tid)
      return
    }
    const script = document.createElement('script')
    script.id = 'teleops-leaflet-js'
    script.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
    script.async = true
    script.onload = () => resolve((window as any).L || null)
    script.onerror = () => resolve(null)
    document.head.appendChild(script)
  })
}

async function inicializarMapa() {
  limpiarInstancia()
  modoFallback.value = false
  const c = coordsValidas.value
  if (!c) return

  await nextTick()
  const container = mapContainerRef.value
  if (!container) return

  const L = await asegurarLeafletLazy()
  if (!L || !props.visible) {
    if (props.visible) modoFallback.value = true
    return
  }

  try {
    const elAny = container as any
    if (elAny._leaflet_id) {
      delete elAny._leaflet_id
      container.innerHTML = ''
    }
    const localMap = L.map(container, { zoomControl: true, attributionControl: false }).setView([c.lat, c.lng], 15)
    mapInstance = localMap
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', { maxZoom: 19 }).addTo(localMap)
    const marker = L.marker([c.lat, c.lng]).addTo(localMap)
    if (props.titulo) {
      marker.bindPopup(`<strong>${escaparHtml(props.titulo)}</strong><br/>${c.lat.toFixed(6)}, ${c.lng.toFixed(6)}`)
    }
    ;[100, 300].forEach((ms) => {
      const tid = setTimeout(() => {
        if (mapInstance !== localMap) return
        try { localMap.invalidateSize(true) } catch {}
      }, ms)
      initTimers.push(tid)
    })
  } catch {
    modoFallback.value = true
  }
}

function pintarMarcadorTecnico(origen: CoordenadasValidas, destino: CoordenadasValidas) {
  const L = (window as any).L
  if (!L || !mapInstance) return

  if (techMarker) {
    try { techMarker.remove() } catch {}
    techMarker = null
  }
  techMarker = L.circleMarker([origen.lat, origen.lng], {
    radius: 8,
    color: '#FFFFFF',
    weight: 2.5,
    fillColor: '#FF5E14',
    fillOpacity: 1
  })
    .addTo(mapInstance)
    .bindPopup(`<strong>Tu ubicación (Técnico)</strong><br/>${origen.lat.toFixed(6)}, ${origen.lng.toFixed(6)}`)

  try {
    const bounds = L.latLngBounds([
      [origen.lat, origen.lng],
      [destino.lat, destino.lng]
    ])
    mapInstance.fitBounds(bounds, { padding: [45, 45], maxZoom: 16 })
  } catch {}
}

function aplicarFallbackHaversine(origen: CoordenadasValidas, destino: CoordenadasValidas) {
  const km = calcularDistanciaHaversineKm(origen.lat, origen.lng, destino.lat, destino.lng)
  const minutos = km !== null ? estimarTiempoMinutos(km) : null
  if (km !== null && minutos !== null) {
    rutaInfo.value = { km, minutos, esReal: false }
  }

  const L = (window as any).L
  if (!L || !mapInstance) return
  if (routeLayer) {
    try { routeLayer.remove() } catch {}
    routeLayer = null
  }
  routeLayer = L.polyline(
    [
      [origen.lat, origen.lng],
      [destino.lat, destino.lng]
    ],
    {
      color: '#FF5E14',
      weight: 3,
      opacity: 0.9,
      dashArray: '6, 8'
    }
  ).addTo(mapInstance)

  try {
    mapInstance.fitBounds(routeLayer.getBounds(), { padding: [45, 45], maxZoom: 16 })
  } catch {}
}

async function trazarRutaDesdeTecnico(origen: CoordenadasValidas, destino: CoordenadasValidas) {
  limpiarRutaPendiente()
  pintarMarcadorTecnico(origen, destino)
  rutaInfo.value = null

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    aplicarFallbackHaversine(origen, destino)
    return
  }

  calculandoRuta.value = true
  const controller = new AbortController()
  routeAbort = controller
  routeTimer = setTimeout(() => {
    try { controller.abort() } catch {}
  }, 4500)

  try {
    const url = `https://router.project-osrm.org/route/v1/driving/${origen.lng},${origen.lat};${destino.lng},${destino.lat}?overview=full&geometries=geojson`
    const resp = await fetch(url, { signal: controller.signal })
    if (!resp.ok) throw new Error(`HTTP ${resp.status}`)
    const data = await resp.json()
    if (!props.visible) return

    const route = data?.routes?.[0]
    const coords = route?.geometry?.coordinates
    if (
      route &&
      Array.isArray(coords) &&
      coords.length >= 2 &&
      Number.isFinite(route.distance) &&
      Number.isFinite(route.duration)
    ) {
      const km = Math.round((route.distance / 1000) * 100) / 100
      const minutos = route.distance === 0 ? 0 : Math.max(1, Math.round(route.duration / 60))
      rutaInfo.value = { km, minutos, esReal: true }

      const L = (window as any).L
      if (L && mapInstance) {
        if (routeLayer) {
          try { routeLayer.remove() } catch {}
          routeLayer = null
        }
        const latLngs = coords
          .filter((pt: unknown) => Array.isArray(pt) && pt.length >= 2)
          .map((pt: [number, number]) => [pt[1], pt[0]])
        if (latLngs.length >= 2) {
          routeLayer = L.polyline(latLngs, {
            color: '#0B132B',
            weight: 4,
            opacity: 0.9
          }).addTo(mapInstance)
          try {
            mapInstance.fitBounds(routeLayer.getBounds(), { padding: [40, 40], maxZoom: 16 })
          } catch {}
        }
      }
      return
    }
    throw new Error('OSRM sin ruta válida')
  } catch {
    if (!props.visible) return
    aplicarFallbackHaversine(origen, destino)
  } finally {
    if (routeTimer) {
      clearTimeout(routeTimer)
      routeTimer = null
    }
    if (routeAbort === controller) {
      routeAbort = null
    }
    calculandoRuta.value = false
  }
}

function obtenerUbicacionTecnico() {
  const destino = coordsValidas.value
  if (!destino || gpsCargando.value) return

  gpsError.value = null
  if (typeof navigator === 'undefined' || !navigator.geolocation) {
    gpsError.value = 'Geolocalización no soportada en este navegador.'
    return
  }

  gpsCargando.value = true
  try {
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        gpsCargando.value = false
        if (!props.visible) return
        const tech = validarCoordenadas(pos?.coords?.latitude, pos?.coords?.longitude)
        if (!tech) {
          gpsError.value = 'Las coordenadas GPS recibidas no son válidas.'
          return
        }
        tecnicoCoords.value = tech
        trazarRutaDesdeTecnico(tech, destino)
      },
      (err) => {
        gpsCargando.value = false
        if (!props.visible) return
        if (err?.code === 1) {
          gpsError.value = 'Permiso de ubicación denegado.'
        } else if (err?.code === 2) {
          gpsError.value = 'Ubicación GPS no disponible.'
        } else if (err?.code === 3) {
          gpsError.value = 'Tiempo de espera agotado al obtener GPS.'
        } else {
          gpsError.value = 'No se pudo obtener tu ubicación.'
        }
      },
      { enableHighAccuracy: true, timeout: 8000, maximumAge: 30000 }
    )
  } catch {
    gpsCargando.value = false
    gpsError.value = 'No se pudo acceder al servicio de geolocalización.'
  }
}

function cerrar() {
  limpiarInstancia()
  emit('close')
}

watch(() => props.visible, (isOpen) => {
  if (isOpen) {
    inicializarMapa()
  } else {
    limpiarInstancia()
  }
})

onMounted(() => {
  if (props.visible) {
    inicializarMapa()
  }
})

onUnmounted(() => {
  limpiarInstancia()
})
</script>
