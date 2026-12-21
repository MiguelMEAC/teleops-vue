<template>
  <header class="fixed top-0 left-0 lg:left-64 right-0 h-16 bg-[#f9f9ff]/90 backdrop-blur-md shadow-[0_1px_8px_rgba(0,0,0,0.03)] border-b border-slate-200/80 z-30 px-3 sm:px-4 md:px-5 flex items-center justify-between gap-2 sm:gap-3">
    <!-- Izquierda: Botón Hamburguesa & Marca -->
    <div class="flex items-center gap-2.5 sm:gap-3">
      <button 
        type="button"
        class="lg:hidden p-2 text-[#45464d] hover:text-[#111c2c] hover:bg-[#f0f3ff] rounded-lg transition-colors"
        @click="navStore.toggleSidebar"
        title="Abrir Menú"
      >
        <span class="material-symbols-outlined text-[22px]">menu</span>
      </button>

      <!-- BRAND LOGO HEADER TOPBAR (OCA TICS) -->
      <div class="flex items-center gap-2 cursor-pointer select-none" @click="navStore.navegarA('tickets')" title="OCA TICS S.A.S.">
        <img 
          :src="OCATICS_LOGO_SRC" 
          alt="OCA TICS S.A.S." 
          class="h-8 sm:h-9 w-auto max-w-[125px] object-contain drop-shadow-2xs"
        />
        <span class="font-bold text-slate-800 text-xs sm:text-sm tracking-tight font-['Space_Grotesk',sans-serif] max-sm:hidden inline-block">
          OCA TICS
        </span>
      </div>
    </div>

    <!-- Derecha: Acciones Canónicas (Sincronizar, Notificaciones, Perfil, Cambiar Rol) -->
    <div class="flex items-center gap-3">
      <!-- BOTÓN DE SINCRONIZACIÓN MANUAL -->
      <button 
        type="button"
        class="p-2 text-[#45464d] hover:text-[#111c2c] hover:bg-[#f0f3ff] rounded-lg transition-colors cursor-pointer"
        title="Sincronizar y Recargar Vista"
        @click="$emit('refrescar')"
      >
        <span class="material-symbols-outlined text-[20px] text-emerald-600">sync</span>
      </button>

      <!-- BOTÓN CENTRO DE NOTIFICACIONES IN-APP -->
      <div class="relative">
        <button 
          type="button"
          class="relative min-h-[44px] min-w-[44px] p-2 text-[#45464d] hover:text-[#111c2c] hover:bg-[#f0f3ff] rounded-lg transition-colors cursor-pointer flex items-center justify-center"
          title="Centro de Notificaciones Operativas"
          @click="toggleNotificaciones"
        >
          <span class="material-symbols-outlined text-[21px] text-slate-700">notifications</span>
          <span
            v-if="noLeidas > 0"
            class="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white font-data-mono text-[10px] font-bold flex items-center justify-center shadow-sm border border-white"
          >
            {{ noLeidas }}
          </span>
        </button>

        <!-- Popover Centro Notificaciones -->
        <div
          v-if="mostrarNotifs"
          class="absolute right-0 top-12 mt-1 w-80 max-w-[92vw] bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2 duration-150"
          @click.stop
        >
          <div class="px-4 py-3 bg-[#0B132B] text-white flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-[#00A8E8]">notifications_active</span>
              <span class="text-xs font-bold tracking-tight">Centro Operativo</span>
              <span class="px-1.5 py-0.5 rounded-full bg-white/15 text-[10px] font-data-mono">{{ noLeidas }}</span>
            </div>
            <button
              v-if="noLeidas > 0"
              type="button"
              @click="marcarTodasLeidas"
              class="text-[11px] text-[#00A8E8] hover:underline font-semibold cursor-pointer"
            >
              Marcar leídas
            </button>
          </div>
          <div class="max-h-72 overflow-y-auto divide-y divide-slate-100">
            <div v-if="notificaciones.length === 0" class="p-6 text-center text-xs text-slate-400">
              Sin alertas operativas pendientes.
            </div>
            <button
              v-for="n in notificaciones"
              :key="n.id"
              type="button"
              @click="abrirNotificacion(n)"
              class="w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors flex items-start gap-2.5 cursor-pointer"
              :class="!n.leida ? 'bg-sky-50/40' : ''"
            >
              <span
                class="w-2 h-2 rounded-full mt-1.5 shrink-0"
                :class="n.leida ? 'bg-slate-300' : (n.nivel === 'alta' ? 'bg-rose-500' : 'bg-[#FF5E14]')"
              ></span>
              <div class="min-w-0 flex-1">
                <div class="text-xs font-bold text-slate-900 truncate">{{ n.titulo }}</div>
                <div class="text-[11px] text-slate-600 mt-0.5 leading-snug">{{ n.detalle }}</div>
                <div class="text-[10px] font-data-mono text-slate-400 mt-1">{{ n.hora }}</div>
              </div>
            </button>
          </div>
        </div>
      </div>

      <div class="h-6 w-px bg-[#dee8ff] max-sm:hidden block"></div>

      <!-- CHIP DE PERFIL DE USUARIO -->
      <div 
        class="flex items-center gap-2.5 cursor-pointer select-none pl-1 relative"
        @click="toggleMenuRoles"
        title="Ver Mis Facultades & Permisos"
      >
        <div class="max-sm:hidden flex flex-col text-right mr-0.5">
          <span class="text-[13px] text-[#111c2c] leading-tight font-semibold whitespace-nowrap">
            {{ authStore.usuario.nombre }}
          </span>
          <span class="font-data-mono text-[10px] text-[#45464d] leading-tight mt-0.5">
            {{ authStore.usuario.rol }}
          </span>
        </div>
        <div class="w-8 h-8 shrink-0 rounded-full bg-[#0B132B] flex items-center justify-center text-white shadow-sm hover:scale-105 transition-transform">
          <span class="material-symbols-outlined text-[18px]">person</span>
        </div>
        <span class="material-symbols-outlined text-[#76767e] text-base">expand_more</span>

        <!-- Dropdown de Roles -->
        <div 
          v-if="mostrarMenuRoles"
          class="absolute right-0 top-12 mt-1 w-52 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in slide-in-from-top-2 duration-150"
          @click.stop
        >
          <div class="px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
            Simular Rol (RBAC)
          </div>
          <button 
            v-for="rol in authStore.rolesDisponibles"
            :key="rol"
            type="button"
            class="w-full text-left px-3 py-2 text-xs flex items-center justify-between hover:bg-slate-50 transition-colors cursor-pointer"
            :class="authStore.usuario.rol === rol ? 'font-bold text-[#ff5e14] bg-orange-50/50' : 'text-slate-700'"
            @click="seleccionarRol(rol)"
          >
            <span>{{ rol }}</span>
            <span v-if="authStore.usuario.rol === rol" class="material-symbols-outlined text-[16px] text-[#ff5e14]">check</span>
          </button>
        </div>
      </div>

      <!-- BOTÓN CAMBIAR ROL / PERFIL (ADMIN) -->
      <button 
        type="button"
        class="p-1.5 text-slate-400 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors flex items-center cursor-pointer"
        title="Simular Rol (Solo Administrador)"
        @click="toggleMenuRoles"
      >
        <span class="material-symbols-outlined text-[20px]">switch_account</span>
      </button>
    </div>
  </header>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { useAuthStore, puedeAccederModulo } from '@/stores/auth'
import { useNavigationStore } from '@/stores/navigation'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { api } from '@/services/api'
import type { ModuloId, RolUsuario } from '@/types'
import { OCATICS_LOGO_SRC } from '@/constants/brand'

const teleopsStore = useTeleOpsStore()

defineEmits(['refrescar'])

interface AlertaOperativa {
  id: string
  titulo: string
  detalle: string
  hora: string
  modulo: ModuloId
  nivel: 'alta' | 'media'
  leida: boolean
}

const authStore = useAuthStore()
const navStore = useNavigationStore()
const mostrarMenuRoles = ref(false)
const mostrarNotifs = ref(false)
const notificaciones = ref<AlertaOperativa[]>([
  {
    id: 'alerta-bod-1',
    titulo: 'Despachos Bodega D+1',
    detalle: 'Revisa los materiales discretos (UND) y metraje (MTS) para cuadrillas.',
    hora: 'Hoy',
    modulo: 'bodega',
    nivel: 'media',
    leida: false,
  },
  {
    id: 'alerta-aud-1',
    titulo: 'Órdenes en Auditoría',
    detalle: 'Cierres en terreno pendientes de revisión y liquidación (Regla #7).',
    hora: 'Activo',
    modulo: 'auditoria',
    nivel: 'alta',
    leida: false,
  },
  {
    id: 'alerta-sla-1',
    titulo: 'Seguimiento SLA Mesa',
    detalle: 'Valida prioridades y disponibilidad de cuadrillas en programación.',
    hora: 'Activo',
    modulo: 'tickets',
    nivel: 'media',
    leida: false,
  },
])

const noLeidas = computed(() => notificaciones.value.filter(n => !n.leida).length)

function toggleNotificaciones() {
  mostrarNotifs.value = !mostrarNotifs.value
  if (mostrarNotifs.value) mostrarMenuRoles.value = false
}

function toggleMenuRoles() {
  mostrarMenuRoles.value = !mostrarMenuRoles.value
  if (mostrarMenuRoles.value) mostrarNotifs.value = false
}

function marcarTodasLeidas() {
  notificaciones.value.forEach(n => { n.leida = true })
}

function abrirNotificacion(n: AlertaOperativa) {
  n.leida = true
  mostrarNotifs.value = false
  if (puedeAccederModulo(authStore.usuario.rol, n.modulo)) {
    navStore.navegarA(n.modulo)
  }
}

async function sincronizarAlertas() {
  try {
    const cached = teleopsStore.queryTickets()
    let lista = cached
    try {
      const fresh = await api.getTickets()
      if (Array.isArray(fresh) && fresh.length > 0) {
        lista = fresh
        teleopsStore.upsertTickets(fresh, true)
      }
    } catch {
      lista = cached
    }
    const aud = lista.filter((t: any) => String(t?.estado || '').toUpperCase() === 'AUDITAR').length
    const reprog = lista.filter((t: any) => String(t?.estado || '').toUpperCase() === 'PENDIENTE_REPROGRAMACION').length
    if (aud > 0 || reprog > 0) {
      notificaciones.value[1].detalle = `${aud} ticket(s) en Auditoría y ${reprog} pendiente(s) de reprogramación.`
    }
  } catch {
    // Mantiene notificaciones por defecto si backend no está disponible
  }
}

onMounted(() => {
  sincronizarAlertas()
  window.addEventListener('teleops:refrescar', sincronizarAlertas)
})
onUnmounted(() => {
  window.removeEventListener('teleops:refrescar', sincronizarAlertas)
})

function seleccionarRol(rol: RolUsuario) {
  authStore.cambiarRol(rol)
  mostrarMenuRoles.value = false
}
</script>
