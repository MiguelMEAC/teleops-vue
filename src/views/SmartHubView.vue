<template>
  <div class="flex flex-col w-full pb-8 text-slate-800">
    <!-- Header Operativo SmartHub -->
    <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1 mb-4">
      <div class="flex items-center gap-2.5">
        <span class="w-3 h-3 rounded-full bg-emerald-500 animate-pulse"></span>
        <div>
          <h1 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-tight">
            {{ esTecnico ? 'Mi Agenda de Campo' : 'SmartHub Cuadrillas' }}
          </h1>
          <p class="text-xs text-slate-400 mt-0.5">
            {{
              esTecnico
                ? 'Mis órdenes de trabajo asignadas en terreno e itinerario programado (Modo Solo Lectura).'
                : 'Centro de operaciones en campo, itinerario técnico en vivo y telemetría de despacho.'
            }}
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <!-- Recibir alertas toggle -->
        <label class="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 flex items-center gap-2 cursor-pointer transition-all select-none text-xs font-medium text-slate-700 shadow-2xs">
          <Bell class="w-4 h-4 text-emerald-600" />
          <span>{{ esTecnico ? 'Recibir alertas de agenda' : 'Alertas de agenda' }}</span>
          <input type="checkbox" v-model="alertasActivas" class="sr-only peer" />
          <div class="w-7 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-emerald-600 relative"></div>
        </label>

        <!-- Actualizar -->
        <button 
          @click="cargarDatos"
          type="button" 
          class="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 text-slate-700 text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
        >
          <RefreshCw class="w-4 h-4" :class="{ 'animate-spin': cargando }" />
          <span>Actualizar</span>
        </button>

        <!-- Ver Agenda -->
        <button 
          v-if="authStore.can('programar')"
          @click="nav.navegarA('programacion')"
          type="button"
          class="h-9 px-3 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] text-white text-xs font-semibold flex items-center gap-1.5 shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <Calendar class="w-4 h-4" />
          <span>Ver Agenda</span>
        </button>
      </div>
    </header>

    <!-- KPI Summary Bar (Alineado a PRINCIPAL/Views_SmartHub.html) -->
    <div class="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-4">
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <span class="text-[11px] text-slate-400 font-mono uppercase tracking-wider block">
          {{ esTecnico ? 'Mis Órdenes Hoy/Ruta' : 'Órdenes Hoy' }}
        </span>
        <div class="text-2xl font-bold font-mono text-slate-900 mt-1">{{ ordenesHoy }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <span class="text-[11px] text-slate-400 font-mono uppercase tracking-wider block">
          {{ esTecnico ? 'Total Histórico Mío' : 'En Atención' }}
        </span>
        <div class="text-2xl font-bold font-mono text-sky-700 mt-1">{{ enAtencion }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <span class="text-[11px] text-slate-400 font-mono uppercase tracking-wider block">Por Confirmar</span>
        <div class="text-2xl font-bold font-mono text-amber-700 mt-1">{{ porConfirmar }}</div>
      </div>
      <div class="p-4 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
        <span class="text-[11px] text-slate-400 font-mono uppercase tracking-wider block">
          {{ esTecnico ? 'Puntos Desembolsados' : 'Puntos en Juego' }}
        </span>
        <div class="text-2xl font-bold font-mono text-emerald-700 mt-1">{{ puntosEnJuego }} PTS</div>
      </div>
    </div>

    <!-- Barra de Filtros: Toggle Programadas | Mis Órdenes para TECNICO -->
    <div v-if="esTecnico" class="mb-4 flex items-center justify-between flex-wrap gap-2 bg-slate-50 p-2 rounded-xl border border-slate-200/80">
      <div class="flex items-center gap-1.5 w-full sm:w-auto">
        <button
          type="button"
          @click="filtroTecnicoModo = 'programadas'"
          class="inline-flex items-center justify-center whitespace-nowrap flex-1 sm:w-auto px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer gap-1.5"
          :class="filtroTecnicoModo === 'programadas' ? 'font-bold bg-white text-lime-800 shadow-2xs border border-lime-200' : 'font-semibold text-slate-600 hover:text-slate-900'"
        >
          <Calendar class="w-3.5 h-3.5" />
          <span>Programadas</span>
          <span class="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700">{{ ticketsProgramados.length }}</span>
        </button>
        <button
          type="button"
          @click="filtroTecnicoModo = 'todas'"
          class="inline-flex items-center justify-center whitespace-nowrap flex-1 sm:w-auto px-3 py-1.5 rounded-lg text-xs transition-all cursor-pointer gap-1.5"
          :class="filtroTecnicoModo === 'todas' ? 'font-bold bg-white text-lime-800 shadow-2xs border border-lime-200' : 'font-semibold text-slate-600 hover:text-slate-900'"
        >
          <Users class="w-3.5 h-3.5" />
          <span>Mis Órdenes</span>
          <span class="font-mono text-[10px] px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700">{{ tickets.length }}</span>
        </button>
      </div>

      <div class="flex items-center gap-3 flex-wrap w-full sm:w-auto justify-between sm:justify-end">
        <span class="text-[11px] font-mono text-slate-500">Vista personal filtrada por tu ID técnico</span>
        <div class="relative w-full sm:w-56">
          <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input 
            v-model="busqueda"
            type="text" 
            placeholder="Buscar orden, sitio..." 
            class="w-full h-9 pl-9 pr-3 bg-white border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:border-sky-700"
          />
        </div>
      </div>
    </div>

    <!-- Barra de Filtros de Campo (Operadores / Jefatura / Admin) -->
    <div v-else class="w-full bg-white rounded-2xl border border-slate-200/80 shadow-xs p-3.5 mb-4 flex items-center justify-between gap-3 flex-wrap">
      <div class="flex items-center gap-2">
        <button 
          @click="filtroCuadrilla = 'activas'"
          type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
          :class="filtroCuadrilla === 'activas' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'"
        >
          Servicios en Terreno ({{ ticketsActivos.length }})
        </button>
        <button 
          @click="filtroCuadrilla = 'todas'"
          type="button"
          class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer"
          :class="filtroCuadrilla === 'todas' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:bg-slate-50'"
        >
          Histórico Completo ({{ tickets.length }})
        </button>
      </div>

      <div class="relative w-full sm:w-64">
        <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
        <input 
          v-model="busqueda"
          type="text" 
          placeholder="Buscar cuadrilla, abonado..." 
          class="w-full h-9 pl-9 pr-3 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-sky-700"
        />
      </div>
    </div>

    <!-- Listado de Tarjetas SmartHub -->
    <div v-if="cargando" class="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <div class="w-7 h-7 border-2 border-emerald-600 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
      <p class="font-mono text-xs font-semibold text-slate-600">Sincronizando telemetría de campo en vivo...</p>
    </div>

    <div v-else-if="ticketsFiltrados.length === 0" class="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <Users class="w-10 h-10 text-slate-300 mx-auto mb-2" />
      <p class="text-sm font-bold text-slate-700">No hay servicios que coincidan</p>
      <p class="text-xs text-slate-400 mt-1">Pruebe ajustando los filtros de búsqueda.</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 w-full items-stretch mb-3">
      <TicketCard
        v-for="t in ticketsFiltrados"
        :key="t.ticket_id"
        :ticket="t"
        contexto="smarthub"
        @abrir-smarthub="abrirModalSmartHub(t)"
        @abrir-frecuencias="nav.navegarA('frecuencias')"
      />
    </div>

    <!-- Modal SmartHub -->
    <SmartHubModal
      :visible="modalSmartHubVisible"
      :ticket="ticketSeleccionado"
      @close="modalSmartHubVisible = false"
      @actualizar="cargarDatos"
      @actualizado="cargarDatos"
      @programar="abrirModalAsignar"
    />

    <!-- Modal Asignar / Reprogramar -->
    <ModalAsignar
      :visible="modalAsignarVisible"
      :ticket="ticketParaAsignar"
      @close="modalAsignarVisible = false"
      @asignado="onTicketReprogramado"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useNavigationStore } from '@/stores/navigation'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/services/api'
import type { Ticket } from '@/types'
import TicketCard from '@/components/tickets/TicketCard.vue'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import ModalAsignar from '@/components/modals/ModalAsignar.vue'
import { 
  Bell, 
  RefreshCw, 
  Calendar, 
  Search, 
  Users 
} from 'lucide-vue-next'

const nav = useNavigationStore()
const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()
const tickets = ref<Ticket[]>(teleopsStore.queryTickets())
const cargando = ref(false)
const alertasActivas = ref(true)
const filtroCuadrilla = ref<'activas' | 'todas'>('activas')
const filtroTecnicoModo = ref<'programadas' | 'todas'>('programadas')
const busqueda = ref('')

const modalSmartHubVisible = ref(false)
const ticketSeleccionado = ref<Ticket | null>(null)
const modalAsignarVisible = ref(false)
const ticketParaAsignar = ref<Ticket | null>(null)

const esTecnico = computed(() => authStore.rolActivo === 'TECNICO')

const ticketsProgramados = computed(() => {
  return tickets.value.filter(t => t.estado === 'Programado')
})

const ticketsActivos = computed(() => {
  return tickets.value.filter(t => t.estado !== 'Cerrado' && t.estado !== 'Cancelado')
})

const ordenesHoy = computed(() => {
  return ticketsProgramados.value.length
})

const enAtencion = computed(() => {
  return esTecnico.value ? tickets.value.length : ticketsProgramados.value.length
})

const porConfirmar = computed(() => {
  return ticketsProgramados.value.filter(t => {
    const ev = (t as any).estado_visita
    return ev ? ev !== 'Confirmada' : !t.fecha_programada
  }).length
})

const puntosEnJuego = computed(() => {
  if (esTecnico.value) {
    return tickets.value
      .filter(t => String(t.estado || '').toUpperCase() === 'CERRADO')
      .reduce((acc, t) => acc + Number((t as any).puntos_otorgados ?? t.puntos ?? 0), 0)
  }
  return ticketsProgramados.value.reduce(
    (acc, t) => acc + Number((t as any).puntos_otorgados ?? t.puntos ?? 0),
    0
  )
})

const ticketsFiltrados = computed(() => {
  let list: Ticket[]
  if (esTecnico.value) {
    list = filtroTecnicoModo.value === 'todas' ? tickets.value : ticketsProgramados.value
  } else {
    list = filtroCuadrilla.value === 'activas' ? ticketsActivos.value : tickets.value
  }
  if (busqueda.value) {
    const q = busqueda.value.toLowerCase()
    list = list.filter(t => 
      String(t.numero_ticket || '').toLowerCase().includes(q) ||
      String(t.cliente_nombre || '').toLowerCase().includes(q) ||
      String(t.actividad || '').toLowerCase().includes(q) ||
      (t.tecnico_nombre && t.tecnico_nombre.toLowerCase().includes(q))
    )
  }
  return list
})

function abrirModalSmartHub(t: Ticket) {
  ticketSeleccionado.value = t
  modalSmartHubVisible.value = true
}

function abrirModalAsignar(t: Ticket) {
  modalSmartHubVisible.value = false
  ticketParaAsignar.value = t
  modalAsignarVisible.value = true
}

function onTicketReprogramado() {
  modalAsignarVisible.value = false
  cargarDatos()
}

async function cargarDatos() {
  const cached = teleopsStore.queryTickets()
  if (cached.length > 0 && tickets.value.length === 0) {
    tickets.value = cached
  }
  cargando.value = tickets.value.length === 0
  try {
    const lista = await api.getTickets()
    const fresh = Array.isArray(lista) ? lista : []
    tickets.value = fresh
    teleopsStore.upsertTickets(fresh, true)
  } catch (err) {
    console.error('Error cargando SmartHub:', err)
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  cargarDatos()
})
</script>
