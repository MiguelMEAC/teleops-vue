<template>
  <div class="space-y-4">
    <!-- 1. HEADER COMPACTO RESPONSIVE (LIGHT CORPORATIVO) -->
    <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t-4 border-t-emerald-600">
      <div>
        <div class="flex items-center gap-2 flex-wrap">
          <h1 class="text-base sm:text-lg font-bold font-['Space_Grotesk',sans-serif] text-slate-900 tracking-tight flex items-center gap-2">
            <span>Reporte de Bonificaciones por Cuadrilla</span>
            <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              Nómina &amp; Liquidación
            </span>
          </h1>
        </div>
        <p class="text-xs text-slate-500 mt-0.5">Liquidación y métricas de desempeño operativo por técnico según órdenes cerradas</p>
      </div>

      <div class="flex items-center gap-2 flex-wrap shrink-0 self-end sm:self-auto">
        <div class="inline-flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-xs flex-wrap">
          <button
            v-for="pr in presetsLista"
            :key="pr.id"
            type="button"
            @click="aplicarPreset(pr.id)"
            class="px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer"
            :class="presetActivo === pr.id ? 'bg-white text-[#0B132B] shadow-2xs' : 'text-slate-600 hover:text-slate-900'"
          >
            {{ pr.label }}
          </button>
        </div>
        <button
          type="button"
          @click="exportarCSV"
          class="bg-white hover:bg-slate-50 border border-slate-200 active:scale-95 text-slate-700 text-xs px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-2xs cursor-pointer font-semibold transition-all"
          title="Descargar planilla CSV para nómina"
        >
          <Download class="w-3.5 h-3.5 text-emerald-700" />
          <span>Exportar Planilla CSV</span>
        </button>
      </div>
    </div>

    <!-- 2. BANNER REGLA #7 Y KPI COP -->
    <div class="bg-emerald-50 border border-emerald-200 border-l-4 border-l-emerald-500 p-3 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs font-medium text-emerald-900 shadow-2xs">
      <div class="flex items-center gap-2">
        <Award class="w-4 h-4 text-emerald-600 shrink-0" />
        <span>
          <strong>Meta Mensual ({{ BONIF_META_PUNTOS }} pts):</strong> Base <strong>$200.000 COP</strong> + <strong>$40.000/pt extra</strong>.
          <em class="ml-1 text-emerald-700 font-mono">(Regla #7: 0 pts excluidos)</em>.
        </span>
      </div>
      <div class="flex items-center gap-2 flex-wrap font-mono text-[11px] shrink-0">
        <span class="px-2.5 py-1 rounded-lg bg-white border border-emerald-200 font-bold text-emerald-900">
          Total: {{ totalPuntosPeriodo.toFixed(1) }} pts
        </span>
        <span class="px-2.5 py-1 rounded-lg bg-emerald-700 text-white font-bold">
          {{ esCorteMensualActivo ? formatearCOP(totalBonificacionCop) : 'COP aplica en corte mensual' }}
        </span>
        <span
          v-if="comparativoMesAnterior !== null"
          class="px-2 py-1 rounded-lg border font-bold"
          :class="comparativoMesAnterior.delta >= 0 ? 'bg-sky-50 text-sky-800 border-sky-200' : 'bg-amber-50 text-amber-800 border-amber-200'"
          title="Comparativo de puntos vs mes anterior"
        >
          vs Mes Ant: {{ comparativoMesAnterior.delta >= 0 ? '+' : '' }}{{ comparativoMesAnterior.delta.toFixed(1) }} pts
          <template v-if="comparativoMesAnterior.pct !== null">({{ comparativoMesAnterior.pct >= 0 ? '+' : '' }}{{ comparativoMesAnterior.pct }}%)</template>
        </span>
      </div>
    </div>

    <!-- 3. PODIO BOUTIQUE TOP 3 CUADRILLAS (ORO, PLATA, BRONCE) -->
    <div class="grid grid-cols-1 md:grid-cols-3 gap-3">
      <!-- 2do Lugar: Plata 🥈 -->
      <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between order-2 md:order-1">
        <div class="flex items-center justify-between mb-2">
          <span class="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
            🥈 2do Lugar
          </span>
          <span class="text-xs font-mono font-bold text-slate-500">{{ ranking[1]?.zona }}</span>
        </div>
        <div class="my-2">
          <h3 class="font-bold text-slate-900 font-mono text-sm leading-tight">{{ ranking[1]?.nombre }}</h3>
          <span class="text-[11px] text-slate-400 font-mono">{{ ranking[1]?.cuadrilla }}</span>
        </div>
        <div class="flex items-baseline justify-between pt-2 border-t border-slate-100 font-mono">
          <span class="text-xs text-slate-500">{{ ranking[1]?.cerrados }} órdenes</span>
          <span class="text-base font-extrabold text-slate-800">{{ ranking[1]?.puntos }} pts</span>
        </div>
      </div>

      <!-- 1er Lugar: Oro 🥇 (Destacado) -->
      <div class="p-4 rounded-2xl bg-white border-2 border-amber-300 shadow-md flex flex-col justify-between order-1 md:order-2 ring-2 ring-amber-100 relative">
        <div class="absolute -top-3 left-1/2 -translate-x-1/2 bg-amber-500 text-white font-mono text-[9px] font-extrabold px-3 py-0.5 rounded-full uppercase tracking-wider shadow-xs">
          Líder de Rendimiento
        </div>
        <div class="flex items-center justify-between mb-2 mt-1">
          <span class="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-amber-50 text-amber-800 border border-amber-200">
            🥇 1er Lugar
          </span>
          <span class="text-xs font-mono font-bold text-amber-700">{{ ranking[0]?.zona }}</span>
        </div>
        <div class="my-2">
          <h3 class="font-bold text-slate-900 font-mono text-sm leading-tight">{{ ranking[0]?.nombre }}</h3>
          <span class="text-[11px] text-slate-400 font-mono">{{ ranking[0]?.cuadrilla }}</span>
        </div>
        <div class="flex items-baseline justify-between pt-2 border-t border-slate-100 font-mono">
          <span class="text-xs text-slate-500">{{ ranking[0]?.cerrados }} órdenes</span>
          <span class="text-lg font-black text-amber-600">{{ ranking[0]?.puntos }} pts</span>
        </div>
      </div>

      <!-- 3er Lugar: Bronce 🥉 -->
      <div class="p-4 rounded-2xl bg-white border border-slate-200 shadow-2xs flex flex-col justify-between order-3">
        <div class="flex items-center justify-between mb-2">
          <span class="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
            🥉 3er Lugar
          </span>
          <span class="text-xs font-mono font-bold text-slate-500">{{ ranking[2]?.zona }}</span>
        </div>
        <div class="my-2">
          <h3 class="font-bold text-slate-900 font-mono text-sm leading-tight">{{ ranking[2]?.nombre }}</h3>
          <span class="text-[11px] text-slate-400 font-mono">{{ ranking[2]?.cuadrilla }}</span>
        </div>
        <div class="flex items-baseline justify-between pt-2 border-t border-slate-100 font-mono">
          <span class="text-xs text-slate-500">{{ ranking[2]?.cerrados }} órdenes</span>
          <span class="text-base font-extrabold text-slate-800">{{ ranking[2]?.puntos }} pts</span>
        </div>
      </div>
    </div>

    <!-- 4. TABLA DENSA DE LIQUIDACIÓN DE CUADRILLAS -->
    <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
      <div class="p-3.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-wrap">
        <div class="flex items-center gap-3 flex-wrap">
          <h3 class="text-xs font-bold font-mono text-slate-800 uppercase tracking-wider">
            Planilla Consolidada de Liquidación
          </h3>
          <div class="inline-flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200 text-[11px]">
            <button
              type="button"
              @click="soloConPuntos = false"
              class="px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer"
              :class="!soloConPuntos ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600'"
            >
              Plantilla Completa ({{ ranking.length }})
            </button>
            <button
              type="button"
              @click="soloConPuntos = true"
              class="px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer"
              :class="soloConPuntos ? 'bg-white text-emerald-800 shadow-2xs' : 'text-slate-600'"
            >
              Con Bonificación ({{ totalConPuntos }})
            </button>
          </div>
        </div>
        <input
          type="text"
          v-model="busqueda"
          placeholder="Filtrar por técnico o zona..."
          class="h-8 px-3 rounded-xl border border-slate-200 bg-slate-50 font-mono text-xs focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500"
        />
      </div>

      <div class="overflow-x-auto">
        <table class="w-full text-left font-mono text-xs">
          <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 text-[10px] uppercase font-bold">
            <tr>
              <th class="px-4 py-2.5">Puesto</th>
              <th class="px-4 py-2.5">Técnico Responsable</th>
              <th class="px-4 py-2.5">Zona</th>
              <th class="px-4 py-2.5 text-center">Tickets Cerrados</th>
              <th class="px-4 py-2.5 text-center">Puntos / Meta {{ BONIF_META_PUNTOS }}</th>
              <th class="px-4 py-2.5 text-right">Bonificación COP</th>
              <th class="px-4 py-2.5 text-center">Promedio Pts/Tk</th>
              <th class="px-4 py-2.5 text-center">Estado Liquidación</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr
              v-for="(r, idx) in rankingFiltrado"
              :key="r.id"
              @click="abrirDetalle(r)"
              class="hover:bg-emerald-50/40 transition-colors cursor-pointer"
              title="Clic para auditar órdenes cerradas del técnico"
            >
              <td class="px-4 py-3 font-bold text-slate-700">#{{ idx + 1 }}</td>
              <td class="px-4 py-3 font-bold text-slate-900">{{ r.nombre }}</td>
              <td class="px-4 py-3 text-slate-600">{{ r.zona }}</td>
              <td class="px-4 py-3 text-center text-slate-800 font-semibold">{{ r.cerrados }}</td>
              <td class="px-4 py-3 text-center">
                <div class="inline-flex flex-col items-center gap-1 min-w-[96px]">
                  <span class="inline-flex px-2 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    {{ r.puntos }} pts
                  </span>
                  <div class="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      class="h-full rounded-full transition-all"
                      :class="r.bonificacion.calificaBonificacion ? 'bg-emerald-500' : 'bg-sky-400'"
                      :style="{ width: `${r.bonificacion.porcentajeMeta}%` }"
                    ></div>
                  </div>
                </div>
              </td>
              <td class="px-4 py-3 text-right font-bold" :class="r.bonificacion.totalBonificacionCop > 0 ? 'text-emerald-700' : 'text-slate-400'">
                {{ r.bonificacion.totalBonificacionCop > 0 ? formatearCOP(r.bonificacion.totalBonificacionCop) : (esCorteMensualActivo ? '$ 0' : '—') }}
              </td>
              <td class="px-4 py-3 text-center text-slate-500">
                {{ r.cerrados > 0 ? (r.puntos / r.cerrados).toFixed(1) : '0.0' }}
              </td>
              <td class="px-4 py-3 text-center">
                <span
                  class="px-2 py-0.5 rounded-full text-[10px] font-bold"
                  :class="r.bonificacion.calificaBonificacion ? 'bg-emerald-100 text-emerald-800' : r.puntos > 0 ? 'bg-sky-100 text-sky-800' : 'bg-slate-100 text-slate-500'"
                >
                  {{ r.bonificacion.calificaBonificacion ? 'Meta Cumplida' : r.puntos > 0 ? `${r.bonificacion.porcentajeMeta}% Meta` : 'Sin Actividad' }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- MODAL DRILLDOWN AUDITORÍA DEL TÉCNICO -->
    <div
      v-if="tecnicoDetalle"
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[9500] flex items-center justify-center p-4"
      @click="tecnicoDetalle = null"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden" @click.stop>
        <div class="bg-[#0B132B] text-white px-5 py-3.5 flex items-center justify-between">
          <div>
            <h4 class="font-bold text-sm">{{ tecnicoDetalle.nombre }}</h4>
            <p class="text-[11px] text-slate-300 font-mono">
              {{ tecnicoDetalle.zona }} · {{ tecnicoDetalle.cerrados }} cierres válidos · {{ tecnicoDetalle.puntos }} pts
            </p>
          </div>
          <button type="button" @click="tecnicoDetalle = null" class="text-slate-300 hover:text-white px-2 py-1 rounded-lg cursor-pointer">
            Cerrar
          </button>
        </div>
        <div class="p-4 max-h-[65vh] overflow-y-auto space-y-2">
          <div v-if="(tecnicoDetalle.items || []).length === 0" class="py-8 text-center text-xs text-slate-400">
            No se registran cierres con bonificación (&gt;0 pts) para este técnico en el período.
          </div>
          <div
            v-for="it in tecnicoDetalle.items"
            :key="it.ticket_id"
            class="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center justify-between gap-3 text-xs"
          >
            <div class="min-w-0">
              <div class="flex items-center gap-2 font-mono">
                <span class="font-bold text-[#0B132B]">#{{ it.numero_ticket }}</span>
                <span class="text-slate-400">{{ it.fecha }}</span>
              </div>
              <div class="font-semibold text-slate-800 truncate">{{ it.cliente_nombre }}</div>
              <div class="text-[11px] text-slate-500 truncate">{{ it.actividad }}</div>
            </div>
            <span class="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 font-mono font-bold shrink-0">
              +{{ it.puntos }} pts
            </span>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { Award, Download } from 'lucide-vue-next'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import {
  BONIF_META_PUNTOS,
  calcularBonificacionCOP,
  esPeriodoMensualBonificacion,
  formatearCOP,
  obtenerRangoPresetBonificacion,
  type PresetBonificacion
} from '@/utils/bonificaciones'

const teleopsStore = useTeleOpsStore()
const busqueda = ref('')
const soloConPuntos = ref(false)
const presetActivo = ref<PresetBonificacion>('este_mes')
const rangoActivo = ref({ desde: '', hasta: '' })
const puntosMesAnterior = ref<number | null>(null)
const tecnicoDetalle = ref<any>(null)

const presetsLista: Array<{ id: PresetBonificacion; label: string }> = [
  { id: 'este_mes', label: 'Este Mes' },
  { id: 'mes_anterior', label: 'Mes Anterior' },
  { id: '15_dias', label: '15 Días' },
  { id: 'ano_actual', label: 'Año Actual' },
  { id: 'historico', label: 'Histórico' }
]

const ranking = ref<Array<Record<string, any>>>([])

const esCorteMensualActivo = computed(() =>
  esPeriodoMensualBonificacion(rangoActivo.value.desde, rangoActivo.value.hasta)
)

const rankingConCop = computed(() =>
  ranking.value.map(r => ({
    ...r,
    bonificacion: calcularBonificacionCOP(Number(r.puntos || 0), esCorteMensualActivo.value)
  }))
)

const totalConPuntos = computed(() => rankingConCop.value.filter(r => Number(r.puntos || 0) > 0).length)
const totalPuntosPeriodo = computed(() => rankingConCop.value.reduce((acc, r) => acc + Number(r.puntos || 0), 0))
const totalBonificacionCop = computed(() =>
  rankingConCop.value.reduce((acc, r) => acc + r.bonificacion.totalBonificacionCop, 0)
)
const comparativoMesAnterior = computed(() => {
  if (presetActivo.value !== 'este_mes' || puntosMesAnterior.value === null) return null
  const delta = Math.round((totalPuntosPeriodo.value - puntosMesAnterior.value) * 10) / 10
  const pct = puntosMesAnterior.value > 0
    ? Math.round((delta / puntosMesAnterior.value) * 100)
    : null
  return { delta, pct }
})

const rankingFiltrado = computed(() => {
  let lista = rankingConCop.value
  if (soloConPuntos.value) lista = lista.filter(r => Number(r.puntos || 0) > 0)
  if (!busqueda.value) return lista
  const q = busqueda.value.toLowerCase()
  return lista.filter(r => String(r.nombre || '').toLowerCase().includes(q) || String(r.zona || '').toLowerCase().includes(q))
})

async function cargarBonificaciones(desde = '', hasta = '') {
  rangoActivo.value = { desde, hasta }
  const cacheKey = `bonificaciones:${desde}:${hasta}`
  const cached = teleopsStore.getDomain<Array<Record<string, any>>>(cacheKey)
  if (Array.isArray(cached) && cached.length > 0) {
    ranking.value = cached
  }
  try {
    const mes = esPeriodoMensualBonificacion(desde, hasta) ? desde.slice(0, 7) : undefined
    const data = await api.getBonificaciones({ mes, desde: desde || undefined, hasta: hasta || undefined })
    if (data?.ok && Array.isArray(data.ranking)) {
      const normalizado = data.ranking.map((r: any) => ({
        ...r,
        id: r.tecnicoId || r.id,
        nombre: r.tecnico || r.nombre,
        cerrados: r.ticketsCerrados ?? r.cerrados ?? 0,
        puntos: Number(r.puntos || 0),
        items: Array.isArray(r.items) ? r.items : []
      }))
      ranking.value = normalizado
      teleopsStore.setDomain(cacheKey, normalizado, true)
    }
  } catch {
    // Mantiene respaldo local si backend no está disponible
  }
}

async function cargarComparativoMesAnterior() {
  const prev = obtenerRangoPresetBonificacion('mes_anterior')
  try {
    const data = await api.getBonificaciones({ mes: prev.mes, desde: prev.desde, hasta: prev.hasta })
    if (data?.ok && Array.isArray(data.ranking)) {
      puntosMesAnterior.value = data.ranking.reduce((acc: number, r: any) => acc + Number(r.puntos || 0), 0)
    } else {
      puntosMesAnterior.value = null
    }
  } catch {
    puntosMesAnterior.value = null
  }
}

function aplicarPreset(preset: PresetBonificacion) {
  presetActivo.value = preset
  const r = obtenerRangoPresetBonificacion(preset)
  cargarBonificaciones(r.desde, r.hasta)
  if (preset === 'este_mes') {
    cargarComparativoMesAnterior()
  } else {
    puntosMesAnterior.value = null
  }
}

async function abrirDetalle(row: any) {
  tecnicoDetalle.value = row
  const tid = String(row?.tecnicoId || row?.id || '').trim()
  if (!tid) return
  try {
    const det = await api.getBonificacionesDetalle(tid)
    if (det?.ok && Array.isArray(det.items)) {
      tecnicoDetalle.value = {
        ...row,
        nombre: det.tecnicoNombre || row.nombre,
        cerrados: det.totalTickets,
        puntos: det.totalPuntos,
        items: det.items.map((it: any) => ({
          ...it,
          numero_ticket: it.ticket_id,
          cliente_nombre: it.entidad_nombre || '—',
          actividad: it.actividad_nombre || '—',
          fecha: it.fecha_cierre || '—',
          puntos: it.puntos_otorgados ?? it.puntos ?? 0
        }))
      }
    }
  } catch {
    // Mantiene items en memoria si falla detalle
  }
}

function exportarCSV() {
  const cols = ['Puesto', 'Tecnico', 'Zona', 'Tickets_Cerrados', 'Puntos_Acumulados', 'Bonificacion_COP', 'Promedio']
  const rows = rankingFiltrado.value.map((r, idx) => [
    idx + 1,
    `"${String(r.nombre || '').replace(/"/g, '""')}"`,
    `"${String(r.zona || '').replace(/"/g, '""')}"`,
    r.cerrados || 0,
    r.puntos || 0,
    r.bonificacion?.totalBonificacionCop || 0,
    r.cerrados > 0 ? (r.puntos / r.cerrados).toFixed(2) : '0.00'
  ].join(','))
  const csv = [cols.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = 'planilla_bonificaciones_ocatics.csv'
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

const onRefrescar = () => aplicarPreset(presetActivo.value)
onMounted(() => {
  aplicarPreset(presetActivo.value)
  window.addEventListener('teleops:refrescar', onRefrescar)
})
onUnmounted(() => {
  window.removeEventListener('teleops:refrescar', onRefrescar)
})
</script>