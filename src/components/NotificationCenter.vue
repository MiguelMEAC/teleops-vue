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
      class="absolute right-0 top-12 mt-1 w-80 sm:w-96 max-w-[92vw] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50"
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
            @click="refrescar(true, false)"
            class="text-slate-300 hover:text-white disabled:opacity-50 cursor-pointer"
            title="Actualizar alertas"
          >
            <span class="material-symbols-outlined text-[16px]" :class="cargando ? 'animate-spin' : ''">refresh</span>
          </button>
          <button
            v-if="teleopsStore.notificacionesNoLeidas > 0"
            type="button"
            @click="marcarTodasLeidas"
            class="text-[11px] text-[#00A8E8] hover:underline font-semibold cursor-pointer"
          >
            Marcar leídas
          </button>
        </div>
      </div>

      <div class="grid grid-cols-3 border-b border-slate-200 bg-slate-50/80 text-[11px]">
        <button
          v-for="tab in pestanasFiltro"
          :key="tab.id"
          type="button"
          @click="filtroActivo = tab.id"
          class="px-2 py-2 font-semibold flex items-center justify-center gap-1.5 border-b-2 transition-colors cursor-pointer"
          :class="
            filtroActivo === tab.id
              ? 'border-[#00A8E8] text-[#0B132B] bg-white'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          "
        >
          <span>{{ tab.etiqueta }}</span>
          <span
            class="px-1.5 py-0.2 rounded-full font-data-mono text-[10px]"
            :class="
              tab.id === 'criticas' && tab.total > 0
                ? 'bg-rose-100 text-rose-700'
                : filtroActivo === tab.id
                  ? 'bg-[#0B132B]/10 text-[#0B132B]'
                  : 'bg-slate-200/80 text-slate-600'
            "
          >
            {{ tab.total }}
          </span>
        </button>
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
        <div v-else-if="notificacionesFiltradas.length === 0" class="p-6 text-center text-xs text-slate-400">
          Sin alertas en "{{ etiquetaFiltroActivo }}".
        </div>
        <button
          v-for="n in notificacionesFiltradas"
          :key="n.id"
          type="button"
          @click="abrirAlerta(n)"
          class="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer"
          :class="esNoLeida(n) ? 'bg-white' : 'bg-slate-50/50 opacity-75'"
        >
          <span
            class="w-2 h-2 rounded-full mt-1.5 shrink-0"
            :class="esCritica(n) ? 'bg-rose-500 animate-pulse' : 'bg-[#FF5E14]'"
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

      <div class="border-t border-slate-200 bg-slate-50 px-3.5 py-2.5 space-y-1.5">
        <div class="flex items-center justify-between gap-3">
          <button
            type="button"
            role="switch"
            :aria-checked="notifEscritorio"
            @click="toggleNotifEscritorio"
            class="flex items-center gap-2 text-[11px] font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <span
              class="w-7 h-4 rounded-full p-0.5 transition-colors flex items-center"
              :class="notifEscritorio ? 'bg-[#00A8E8] justify-end' : 'bg-slate-300 justify-start'"
            >
              <span class="w-3 h-3 rounded-full bg-white shadow-sm"></span>
            </span>
            <span>Notif. escritorio</span>
          </button>

          <button
            type="button"
            role="switch"
            :aria-checked="alertaSonora"
            @click="toggleAlertaSonora"
            class="flex items-center gap-2 text-[11px] font-medium text-slate-700 hover:text-slate-900 cursor-pointer"
          >
            <span
              class="w-7 h-4 rounded-full p-0.5 transition-colors flex items-center"
              :class="alertaSonora ? 'bg-[#00A8E8] justify-end' : 'bg-slate-300 justify-start'"
            >
              <span class="w-3 h-3 rounded-full bg-white shadow-sm"></span>
            </span>
            <span>Alerta sonora</span>
          </button>
        </div>
        <p v-if="notaPermisoDesktop" class="text-[10px] text-amber-700 leading-tight">
          {{ notaPermisoDesktop }}
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useNavigationStore } from '@/stores/navigation'
import { formatearEstadoLegible } from '@/utils/ticketDisplay'

type FiltroNotif = 'todas' | 'no_leidas' | 'criticas'

const LS_KEY_DESKTOP = 'teleops_notif_desktop'
const LS_KEY_SOUND = 'teleops_notif_sound'

function leerPreferenciaBool(clave: string): boolean {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return false
    return window.localStorage.getItem(clave) === 'true'
  } catch {
    return false
  }
}

function guardarPreferenciaBool(clave: string, valor: boolean) {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return
    window.localStorage.setItem(clave, valor ? 'true' : 'false')
  } catch {
    // ignorar si localStorage no está disponible
  }
}

const teleopsStore = useTeleOpsStore()
const navStore = useNavigationStore()

const abierto = ref(false)
const cargando = ref(false)
const errorOffline = ref(false)
const filtroActivo = ref<FiltroNotif>('todas')
const leidasLocal = ref<Set<string>>(new Set())
const notifEscritorio = ref(leerPreferenciaBool(LS_KEY_DESKTOP))
const alertaSonora = ref(leerPreferenciaBool(LS_KEY_SOUND))
const notaPermisoDesktop = ref('')

let pollTimer: ReturnType<typeof setInterval> | null = null
let lastRefreshTs = 0
let inicializado = false
const idsConocidos = new Set<string>()
let audioCtx: AudioContext | null = null

function esNoLeida(n: any): boolean {
  if (!n?.id) return false
  if (teleopsStore.notificacionesNoLeidas === 0) return false
  if (n.leida === true) return false
  return !leidasLocal.value.has(String(n.id))
}

function esCritica(n: any): boolean {
  if (!n) return false
  if (n.critica === true || n.vencida === true || n.sla_vencido === true) return true
  const estado = String(n.estado_ticket || '').toUpperCase()
  if (estado === 'PENDIENTE_REPROGRAMACION' || estado === 'REVISOR_SOPORTE') return true
  const prio = String(n.prioridad || '').toLowerCase()
  if (prio.includes('crit') || prio.includes('crít') || prio.includes('alta') || prio.includes('urg')) return true
  const texto = [n.tipo, n.evento, n.categoria, n.titulo, n.mensaje]
    .filter(Boolean)
    .map((v) => String(v).toLowerCase())
    .join(' ')
  return /(falta\s+de\s+material|falta_material|faltante|rechaz|vencid|sla|cr[ií]tic|prioridad\s+alta)/.test(texto)
}

const listaNoLeidas = computed(() => teleopsStore.notificaciones.filter(esNoLeida))
const listaCriticas = computed(() => teleopsStore.notificaciones.filter(esCritica))

const pestanasFiltro = computed(() => [
  { id: 'todas' as FiltroNotif, etiqueta: 'Todas', total: teleopsStore.notificaciones.length },
  { id: 'no_leidas' as FiltroNotif, etiqueta: 'No leídas', total: listaNoLeidas.value.length },
  { id: 'criticas' as FiltroNotif, etiqueta: 'Críticas', total: listaCriticas.value.length },
])

const etiquetaFiltroActivo = computed(
  () => pestanasFiltro.value.find((p) => p.id === filtroActivo.value)?.etiqueta || 'Todas'
)

const notificacionesFiltradas = computed(() => {
  if (filtroActivo.value === 'no_leidas') return listaNoLeidas.value
  if (filtroActivo.value === 'criticas') return listaCriticas.value
  return teleopsStore.notificaciones
})

function reproducirBeepSuave() {
  try {
    if (typeof window === 'undefined') return
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!Ctx) return
    if (!audioCtx || audioCtx.state === 'closed') {
      audioCtx = new Ctx()
    }
    if (audioCtx.state === 'suspended') {
      Promise.resolve(audioCtx.resume()).catch(() => {})
    }
    const now = audioCtx.currentTime
    const osc = audioCtx.createOscillator()
    const gain = audioCtx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(660, now)
    gain.gain.setValueAtTime(0.001, now)
    gain.gain.exponentialRampToValueAtTime(0.06, now + 0.02)
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18)
    osc.connect(gain)
    gain.connect(audioCtx.destination)
    osc.start(now)
    osc.stop(now + 0.19)
  } catch {
    // Silencio seguro ante política de autoplay o ausencia de AudioContext
  }
}

function dispararNotificacionEscritorio(nuevas: any[]) {
  if (typeof window === 'undefined' || !('Notification' in window)) return
  try {
    if (window.Notification.permission !== 'granted') return
    const primera = nuevas[0]
    const titulo =
      nuevas.length === 1
        ? String(primera?.titulo || primera?.ticket_id || 'Nueva alerta TeleOps')
        : `${nuevas.length} alertas operativas nuevas`
    const body =
      nuevas.length === 1
        ? String(primera?.mensaje || primera?.entidad || 'Revisa el Centro Operativo')
        : String(primera?.titulo || primera?.mensaje || 'Revisa el Centro Operativo')
    const notif = new window.Notification(titulo, {
      body,
      tag: nuevas.length === 1 ? `teleops-${String(primera?.id || '')}` : 'teleops-batch',
    })
    notif.onclick = () => {
      try {
        window.focus()
        abierto.value = true
      } catch {
        // ignorar
      }
    }
  } catch {
    // Nunca lanzar excepciones si Notification falla
  }
}

async function toggleNotifEscritorio() {
  if (notifEscritorio.value) {
    notifEscritorio.value = false
    guardarPreferenciaBool(LS_KEY_DESKTOP, false)
    notaPermisoDesktop.value = ''
    return
  }

  if (typeof window === 'undefined' || !('Notification' in window)) {
    notifEscritorio.value = false
    guardarPreferenciaBool(LS_KEY_DESKTOP, false)
    notaPermisoDesktop.value = 'Notificaciones de escritorio no soportadas en este navegador.'
    return
  }

  try {
    const permisoActual = window.Notification.permission
    if (permisoActual === 'denied') {
      notifEscritorio.value = false
      guardarPreferenciaBool(LS_KEY_DESKTOP, false)
      notaPermisoDesktop.value = 'Permiso bloqueado en el navegador; habilítalo en la configuración del sitio.'
      return
    }
    if (permisoActual === 'granted') {
      notifEscritorio.value = true
      guardarPreferenciaBool(LS_KEY_DESKTOP, true)
      notaPermisoDesktop.value = ''
      return
    }

    const resultado = await Promise.resolve(window.Notification.requestPermission())
    if (resultado === 'granted') {
      notifEscritorio.value = true
      guardarPreferenciaBool(LS_KEY_DESKTOP, true)
      notaPermisoDesktop.value = ''
    } else {
      notifEscritorio.value = false
      guardarPreferenciaBool(LS_KEY_DESKTOP, false)
      notaPermisoDesktop.value =
        resultado === 'denied'
          ? 'Permiso denegado. Puedes activarlo en la configuración del navegador.'
          : 'Permiso no concedido.'
    }
  } catch {
    notifEscritorio.value = false
    guardarPreferenciaBool(LS_KEY_DESKTOP, false)
    notaPermisoDesktop.value = 'No se pudo solicitar el permiso de escritorio.'
  }
}

function toggleAlertaSonora() {
  alertaSonora.value = !alertaSonora.value
  guardarPreferenciaBool(LS_KEY_SOUND, alertaSonora.value)
}

async function refrescar(forzar = false, desdePolling = false) {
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

    const lista = teleopsStore.notificaciones || []
    const nuevasNoLeidas = lista.filter(
      (n) => n?.id && !idsConocidos.has(String(n.id)) && esNoLeida(n)
    )
    lista.forEach((n) => {
      if (n?.id) idsConocidos.add(String(n.id))
    })

    if (!inicializado) {
      inicializado = true
      return
    }

    if (desdePolling && nuevasNoLeidas.length > 0) {
      if (notifEscritorio.value) dispararNotificacionEscritorio(nuevasNoLeidas)
      if (alertaSonora.value) reproducirBeepSuave()
    }
  } catch {
    errorOffline.value = true
  } finally {
    cargando.value = false
  }
}

function togglePanel() {
  abierto.value = !abierto.value
  if (abierto.value) {
    refrescar(false, false)
  }
}

function marcarTodasLeidas() {
  const next = new Set(leidasLocal.value)
  teleopsStore.notificaciones.forEach((n) => {
    if (n?.id) next.add(String(n.id))
  })
  leidasLocal.value = next
  teleopsStore.marcarTodasNotificacionesLeidas()
}

function abrirAlerta(n: any) {
  if (n?.id) {
    const id = String(n.id)
    if (!leidasLocal.value.has(id)) {
      const next = new Set(leidasLocal.value)
      next.add(id)
      leidasLocal.value = next
    }
    teleopsStore.marcarNotificacionLeida(id)
  }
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
  refrescar(true, false)
  pollTimer = setInterval(() => {
    if (typeof document !== 'undefined' && document.visibilityState !== 'visible') return
    refrescar(false, true)
  }, 60000)
  document.addEventListener('click', cerrarAlClickFuera)
})

onUnmounted(() => {
  if (pollTimer) {
    clearInterval(pollTimer)
    pollTimer = null
  }
  document.removeEventListener('click', cerrarAlClickFuera)
  if (audioCtx) {
    try {
      if (audioCtx.state !== 'closed') {
        Promise.resolve(audioCtx.close()).catch(() => {})
      }
    } catch {
      // ignorar
    }
    audioCtx = null
  }
})
</script>
