<template>
  <!-- Barra global de progreso de red -->
  <div
    id="topProgressBar"
    aria-hidden="true"
    class="fixed top-0 left-0 right-0 h-[3px] z-[9950] pointer-events-none overflow-hidden transition-opacity duration-200"
    :class="isLoadingNetwork ? 'opacity-100' : 'opacity-0'"
  >
    <div
      class="h-full w-1/3 bg-gradient-to-r from-[#FF5E14] via-amber-400 to-[#00A8E8] rounded-full shadow-[0_0_8px_rgba(255,94,20,0.65)]"
      :class="isLoadingNetwork ? 'animate-teleops-progress' : ''"
    ></div>
  </div>

  <div v-if="verificandoSesion" class="min-h-screen bg-slate-50 flex items-center justify-center text-slate-600 text-sm font-semibold">
    Verificando sesión...
  </div>
  <LoginView v-else-if="!authStore.autenticado" @autenticado="alIniciarSesion" />
  <div v-else class="min-h-screen bg-[#f4f6f9] flex flex-col font-sans">
    <!-- Sidebar Navegación -->
    <Sidebar />

    <!-- Header Superior -->
    <Header @refrescar="recargarModuloActual" />

    <!-- Contenedor Principal (Offset para Sidebar en desktop) -->
    <div class="lg:pl-64 flex flex-col min-h-screen pt-16">
      <main class="relative w-full min-h-[calc(100vh-4rem)] bg-canvas-dots pb-24 md:pb-8">
        <section class="w-full px-3 sm:px-6 lg:px-8 pt-4 pb-12 max-w-[1600px] mx-auto">
          <!-- Vistas Dinámicas según módulo activo -->
          <div v-if="navStore.moduloActivo === 'bodega'" class="animate-in fade-in duration-200">
            <BodegaView />
          </div>

          <div v-else-if="navStore.moduloActivo === 'frecuencias'" class="animate-in fade-in duration-200">
            <FrecuenciasView />
          </div>

          <div v-else-if="navStore.moduloActivo === 'flota'" class="animate-in fade-in duration-200">
            <FlotaView />
          </div>

          <div v-else-if="navStore.moduloActivo === 'auditoria'" class="animate-in fade-in duration-200">
            <AuditoriaView />
          </div>

          <div v-else-if="navStore.moduloActivo === 'bonificaciones'" class="animate-in fade-in duration-200">
            <BonificacionesView />
          </div>

          <div v-else-if="navStore.moduloActivo === 'programacion'" class="animate-in fade-in duration-200">
            <ProgramacionView />
          </div>

          <div v-else-if="navStore.moduloActivo === 'smarthub'" class="animate-in fade-in duration-200">
            <SmartHubView />
          </div>

          <div v-else-if="navStore.moduloActivo === 'catalogos'" class="animate-in fade-in duration-200">
            <CatalogosView />
          </div>

          <div v-else class="animate-in fade-in duration-200">
            <MesaTicketsView />
          </div>
        </section>
      </main>
    </div>

    <!-- Barra de Navegación Inferior Móvil (<1024px) -->
    <nav
      aria-label="Navegación rápida móvil"
      class="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-xs border-t border-slate-200 px-1 py-1 flex items-center justify-between gap-1 shadow-[0_-4px_16px_rgba(11,19,43,0.06)]"
    >
      <div class="flex items-center justify-around flex-1 min-w-0 overflow-x-auto">
        <button
          v-for="item in bottomNavItems"
          :key="item.id"
          type="button"
          @click="navStore.navegarA(item.id)"
          class="min-h-[44px] min-w-[44px] px-2 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold transition-colors cursor-pointer shrink-0"
          :class="navStore.moduloActivo === item.id ? 'text-[#FF5E14] bg-orange-50' : 'text-slate-500 hover:text-[#0B132B]'"
        >
          <span
            class="material-symbols-outlined text-[20px]"
            :class="navStore.moduloActivo === item.id ? '' : (item.iconClass || '')"
          >
            {{ item.icon }}
          </span>
          <span class="leading-none truncate max-w-[60px]">{{ item.label }}</span>
        </button>
      </div>
      <button
        type="button"
        @click="abrirSidebarMovil"
        title="Abrir Menú Lateral"
        class="min-h-[44px] min-w-[48px] px-2 py-1 rounded-xl flex flex-col items-center justify-center gap-0.5 text-[10px] font-semibold text-slate-600 hover:text-[#0B132B] hover:bg-slate-100/80 transition-colors cursor-pointer shrink-0 border-l border-slate-200/80"
      >
        <span class="material-symbols-outlined text-[20px]">menu</span>
        <span class="leading-none">Menú</span>
      </button>
    </nav>

    <!-- Modal Global de Frecuencias RF (z-[9000]) -->
    <ModalFrecuenciasRF
      v-if="navStore.modalFrecuenciasAbierto"
      :torre-inicial="navStore.torreFrecuenciasSeleccionada"
      @cerrar="navStore.cerrarFrecuencias"
    />

    <!-- Toast Flotante Global No Bloqueante (z-[9950]) -->
    <div
      id="teleops-toast"
      role="status"
      aria-live="polite"
      class="fixed bottom-20 lg:bottom-6 right-4 sm:right-8 z-[9950] flex items-center gap-2.5 px-4 py-2.5 rounded-xl bg-slate-900/95 text-white shadow-2xl border border-slate-700/80 backdrop-blur-md transition-all duration-300 pointer-events-none"
      :class="toastVisible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-3'"
    >
      <span class="material-symbols-outlined text-[18px] text-emerald-400">check_circle</span>
      <span class="font-sans font-semibold text-[13px]">{{ toastMensaje }}</span>
    </div>

    <!-- Portal de Modales Global (z-index 9400 a 9950) -->
    <div id="modal-root"></div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, defineAsyncComponent, onMounted, onUnmounted } from 'vue'
import Sidebar from '@/components/layout/Sidebar.vue'
import Header from '@/components/layout/Header.vue'
import LoginView from '@/components/LoginView.vue'
import ModalFrecuenciasRF from '@/components/modals/ModalFrecuenciasRF.vue'
import { useNavigationStore } from '@/stores/navigation'
import { useAuthStore, puedeAccederModulo, vistaDefaultPorRol } from '@/stores/auth'
import { isLoadingNetwork } from '@/services/networkProgress'
import type { ModuloId } from '@/types'

const navStore = useNavigationStore()
const authStore = useAuthStore()
const verificandoSesion = ref(true)
const toastVisible = ref(false)
const toastMensaje = ref('')
let toastTimer: ReturnType<typeof setTimeout> | null = null

function mostrarToastGlobal(ev: Event) {
  const detail = (ev as CustomEvent)?.detail || {}
  const msg = String(detail.mensaje || detail.message || '').trim()
  if (!msg) return
  toastMensaje.value = msg
  toastVisible.value = true
  if (toastTimer) clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastVisible.value = false
  }, 2800)
}

function alIniciarSesion() {
  const defMod = vistaDefaultPorRol(authStore.usuario.rol)
  navStore.navegarA(defMod)
}

function manejarNoAutorizado() {
  toastMensaje.value = 'Sesión expirada. Inicia sesión nuevamente.'
  toastVisible.value = true
}

onMounted(async () => {
  if (typeof window !== 'undefined' && window.innerWidth < 1024) {
    navStore.sidebarAbierto = false
  }
  window.addEventListener('teleops:toast', mostrarToastGlobal)
  window.addEventListener('teleops:unauthorized', manejarNoAutorizado)
  try {
    const ok = await authStore.restoreSession()
    if (ok && !puedeAccederModulo(authStore.usuario.rol, navStore.moduloActivo)) {
      navStore.navegarA(vistaDefaultPorRol(authStore.usuario.rol))
    }
  } finally {
    verificandoSesion.value = false
  }
})
onUnmounted(() => {
  window.removeEventListener('teleops:toast', mostrarToastGlobal)
  window.removeEventListener('teleops:unauthorized', manejarNoAutorizado)
  if (toastTimer) clearTimeout(toastTimer)
})

const ALL_BOTTOM_TABS: Array<{ id: ModuloId; label: string; icon: string; iconClass?: string }> = [
  { id: 'tickets', label: 'Tickets', icon: 'confirmation_number' },
  { id: 'programacion', label: 'Agenda', icon: 'calendar_month' },
  { id: 'smarthub', label: 'SmartHub', icon: 'engineering' },
  { id: 'flota', label: 'Flota', icon: 'local_gas_station', iconClass: 'text-amber-600' },
  { id: 'auditoria', label: 'Auditoría', icon: 'verified' },
]

function puedeVerTabMovil(modulo: ModuloId): boolean {
  if (!puedeAccederModulo(authStore.usuario.rol, modulo)) return false
  if (modulo === 'programacion') return authStore.can('programar')
  if (modulo === 'flota') return authStore.can('flota')
  if (modulo === 'auditoria') return authStore.can('auditar')
  return true
}

const bottomNavItems = computed(() =>
  ALL_BOTTOM_TABS.filter(tab => puedeVerTabMovil(tab.id))
)

function abrirSidebarMovil() {
  navStore.sidebarAbierto = true
}

// Carga asíncrona limpia de módulos
const MesaTicketsView = defineAsyncComponent(() => import('@/views/MesaTicketsView.vue'))
const BodegaView = defineAsyncComponent(() => import('@/views/BodegaView.vue'))
const FrecuenciasView = defineAsyncComponent(() => import('@/views/FrecuenciasView.vue'))
const FlotaView = defineAsyncComponent(() => import('@/views/FlotaView.vue'))
const AuditoriaView = defineAsyncComponent(() => import('@/views/AuditoriaView.vue'))
const BonificacionesView = defineAsyncComponent(() => import('@/views/BonificacionesView.vue'))
const ProgramacionView = defineAsyncComponent(() => import('@/views/ProgramacionView.vue'))
const SmartHubView = defineAsyncComponent(() => import('@/views/SmartHubView.vue'))
const CatalogosView = defineAsyncComponent(() => import('@/views/CatalogosView.vue'))

function recargarModuloActual() {
  console.log('🔄 Recargando datos del módulo:', navStore.moduloActivo)
  window.dispatchEvent(new CustomEvent('teleops:refrescar', { detail: { modulo: navStore.moduloActivo } }))
}
</script>
