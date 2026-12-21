<template>
  <div class="relative">
    <button
      type="button"
      class="relative min-h-[44px] min-w-[44px] p-2 text-[#45464d] hover:text-[#111c2c] hover:bg-[#f0f3ff] rounded-lg transition-colors cursor-pointer flex items-center justify-center"
      title="Centro de Notificaciones Operativas"
      @click="togglePanel"
    >
      <span class="material-symbols-outlined text-[21px] text-slate-700">notifications</span>
      <span
        v-if="teleopsStore.notificacionesNoLeidas > 0"
        class="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-data-mono text-[10px] font-bold flex items-center justify-center shadow-sm border border-white"
      >
        {{ teleopsStore.notificacionesNoLeidas }}
      </span>
    </button>

    <div
      v-if="abierto"
      class="absolute right-0 top-12 mt-1 w-80 max-w-[92vw] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50"
      @click.stop
    >
      <div class="px-4 py-3 bg-[#0B132B] text-white flex items-center justify-between gap-2">
        <div class="flex items-center gap-2 min-w-0">
          <span class="material-symbols-outlined text-[18px] text-[#00A8E8]">notifications_active</span>
          <span class="text-xs font-bold tracking-tight truncate">Centro Operativo</span>
          <span class="px-1.5 py-0.5 rounded-full bg-white/15 text-[10px] font-data-mono">
            {{ teleopsStore.notificacionesNoLeidas }}
          </span>
        </div>
        <div class="flex items-center gap-2 shrink-0">
          <button
            type="button"
            :disabled="cargando"
            @click="refrescar(true)"
            class="text-slate-300 hover:text-white disabled:opacity-50 cursor-pointer"
            title="Actualizar alertas"
          >
            <span class="material-symbols-outlined text-[16px]" :class="cargando ? 'animate-spin' : ''">refresh</span>
          </button>
          <button
            v-if="teleopsStore.notificacionesNoLeidas > 0"
            type="button"
            @click="teleopsStore.marcarTodasNotificacionesLeidas()"
            class="text-[11px] text-[#00A8E8] hover:underline font-semibold cursor-pointer"
          >
            Marcar leídas
          </button>
        </div>
      </div>

      <div class="max-h-72 overflow-y-auto divide-y divide-slate-100">
        <div v-if="cargando && teleopsStore.notificaciones.length === 0" class="p-6 text-center text-xs text-slate-400">
          Sincronizando alertas...
        </div>
        <div v-else-if="errorOffline" class="p-4 text-center text-xs text-amber-700 bg-amber-50">
          Sin conexión. Mostrando alertas en caché.
        </div>
        <div v-else-if="teleopsStore.notificaciones.length === 0" class="p-6 text-center text-xs text-slate-400">
          Sin alertas operativas pendientes.
        </div>
        <button
          v-for="n in teleopsStore.notificaciones"
          :key="n.id"
          type="button"
          @click="abrirAlerta(n)"
          class="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer"
        >
          <span
            class="w-2 h-2 rounded-full mt-1.5 shrink-0"
            :class="n.critica ? 'bg-rose-500 animate-pulse' : 'bg-[#FF5E14]'"
          ></span>
          <div class="min-w-0 flex-1">
            <div class="flex items-center justify-between gap-2">
              <span class="text-xs font-bold text-slate-900 truncate">{{ n.titulo || n.ticket_id }}</span>
              <span
                v-if="n.estado_ticket"
                class="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 shrink-0"
              >
                {{ formatearEstadoLegible(n.estado_ticket) }}
              </span>
            </div>
            <div class="text-[11px] text-slate-600 mt-0.5 leading-snug line-clamp-2">
              {{ n.mensaje || n.entidad || 'Alerta operativa' }}
            </div>
            <div v-if="n.fecha" class="text-[10px] font-data-mono text-slate-400 mt-1">
              {{ n.fecha }}
            </div>
          </div>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useNavigationStore } from '@/stores/navigation'
import { formatearEstadoLegible } from '@/utils/ticketDisplay'

const teleopsStore = useTeleOpsStore()
const navStore = useNavigationStore()

const abierto = ref(false)
const cargando = ref(false)
const errorOffline = ref(false)
let pollTimer: ReturnType<typeof setInterval> | null = null
let lastRefreshTs = 0

async function refrescar(forzar = false) {
  if (cargando.value) return
  if (!forzar && Date.now() - lastRefreshTs < 3000) return
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    errorOffline.value = true
    return
  }
  errorOffline.value = false
  cargando.value = true
  try {
    await teleopsStore.cargarNotificaciones()
    lastRefreshTs = Date.now()
  } catch {
    errorOffline.value = true
  } finally {
    cargando.value = false
  }
}

function togglePanel() {
  abierto.value = !abierto.value
  if (abierto.value) {
    refrescar(false)
  }
}

function abrirAlerta(n: any) {
  if (n?.id) teleopsStore.marcarNotificacionLeida(String(n.id))
  abierto.value = false
  const est = String(n?.estado_ticket || '').toUpperCase()
  if (est === 'AUDITAR') navStore.navegarA('auditoria')
  else if (est === 'PENDIENTE_REPROGRAMACION') navStore.navegarA('programacion')
  else navStore.navegarA('tickets')
}

function cerrarAlClickFuera() {
  abierto.value = false
}

onMounted(() => {
  refrescar(true)
  pollTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
    refrescar(false)
  }, 60000)
  document.addEventListener('click', cerrarAlClickFuera)
})

onUnmounted(() => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  document.removeEventListener('click', cerrarAlClickFuera)
})
</script>
