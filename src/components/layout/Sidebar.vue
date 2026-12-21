<template>
  <div>
    <!-- Backdrop móvil -->
    <div 
      v-if="navStore.sidebarAbierto" 
      class="fixed inset-0 bg-black/40 z-40 lg:hidden transition-opacity"
      @click="navStore.sidebarAbierto = false"
    ></div>

    <!-- SIDEBAR LATERAL OCA TICS (Calco 1:1 de Index.html) -->
    <aside 
      class="fixed left-0 top-0 h-screen w-64 bg-white shadow-[0_1px_8px_rgba(0,0,0,0.04)] border-r border-slate-200/80 z-50 flex flex-col justify-between select-none transition-transform duration-300 overflow-y-auto"
      :class="navStore.sidebarAbierto ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'"
    >
      <div class="flex flex-col">
        <!-- HEADER DEL SIDEBAR OCA TICS -->
        <div class="h-16 px-4 flex items-center justify-between border-b border-[#dee8ff]/60 bg-white">
          <div class="flex items-center gap-2.5 cursor-pointer select-none" @click="navStore.navegarA('tickets')" title="OCA TICS S.A.S.">
            <img 
              :src="OCATICS_LOGO_SRC" 
              alt="OCA TICS S.A.S." 
              class="h-10 w-auto max-w-[130px] object-contain drop-shadow-2xs"
            />
            <div class="flex flex-col justify-center">
              <span class="font-['Space_Grotesk',sans-serif] font-bold text-slate-900 text-sm leading-tight tracking-tight">OCA TICS</span>
              <span class="text-[9px] text-slate-500 font-semibold tracking-wider uppercase">S.A.S.</span>
            </div>
            <span class="font-data-mono text-[9px] bg-orange-50 text-orange-700 border border-orange-200 px-1.5 py-0.5 rounded font-bold uppercase tracking-wider ml-1">
              v4.5
            </span>
          </div>

          <button 
            class="lg:hidden p-1 text-[#45464d] hover:text-[#111c2c] hover:bg-[#f0f3ff] rounded-lg transition-colors"
            @click="navStore.sidebarAbierto = false"
            title="Cerrar Menú"
          >
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <!-- SECCIÓN: OPERACIONES -->
        <div class="px-3 pt-3">
          <div class="px-2 py-1 text-[#45464d] text-[11px] font-semibold uppercase tracking-wider">
            Operaciones
          </div>
        </div>

        <nav class="flex flex-col gap-1 px-3 py-1">
          <!-- Mesa de Tickets -->
          <button 
            v-if="puedeVer('tickets')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'tickets' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('tickets')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center">confirmation_number</span>
              <span class="text-[13px] truncate">Mesa de Tickets</span>
            </div>
            <span class="font-data-mono text-[11px] bg-[#dee8ff] text-[#0B132B] px-1.5 py-0.5 rounded font-semibold flex-shrink-0">
              {{ badges.tickets }}
            </span>
          </button>

          <!-- Programación & Agenda -->
          <button 
            v-if="puedeVer('programacion')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'programacion' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('programacion')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center">calendar_month</span>
              <span class="text-[13px] truncate">Programación &amp; Agenda</span>
            </div>
            <span class="font-data-mono text-[11px] bg-[#dee8ff] text-[#0B132B] px-1.5 py-0.5 rounded font-semibold flex-shrink-0">
              {{ badges.programacion }}
            </span>
          </button>

          <!-- SmartHub Cuadrillas -->
          <button 
            v-if="puedeVer('smarthub')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'smarthub' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('smarthub')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center">engineering</span>
              <span class="text-[13px] truncate">SmartHub Cuadrillas</span>
            </div>
            <span class="font-data-mono text-[11px] bg-[#dee8ff] text-[#0B132B] px-1.5 py-0.5 rounded font-semibold flex-shrink-0">
              {{ badges.smarthub }}
            </span>
          </button>

          <!-- Auditoría & Cierres -->
          <button 
            v-if="puedeVer('auditoria')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'auditoria' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('auditoria')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center">verified</span>
              <span class="text-[13px] truncate">Auditoría &amp; Cierres</span>
            </div>
            <span class="font-data-mono text-[11px] bg-[#dee8ff] text-[#0B132B] px-1.5 py-0.5 rounded font-semibold flex-shrink-0">
              {{ badges.auditoria }}
            </span>
          </button>

          <!-- Despachos Bodega -->
          <button 
            v-if="puedeVer('bodega')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'bodega' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('bodega')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center">inventory_2</span>
              <span class="text-[13px] truncate">Despachos Bodega</span>
            </div>
            <span class="font-data-mono text-[11px] bg-[#dee8ff] text-[#0B132B] px-1.5 py-0.5 rounded font-semibold flex-shrink-0">
              {{ badges.bodega }}
            </span>
          </button>

          <!-- Frecuencias RF (Modal Dialog) -->
          <button 
            v-if="puedeVer('frecuencias')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c] cursor-pointer"
            @click="abrirFrecuenciasRF"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center text-sky-700">sensors</span>
              <span class="text-[13px] truncate">Frecuencias RF</span>
            </div>
            <span class="font-data-mono text-[10px] bg-sky-50 text-sky-800 border border-sky-200 px-1.5 py-0.5 rounded font-bold flex-shrink-0">
              Torres
            </span>
          </button>

          <!-- Flota & Combustible -->
          <button 
            v-if="puedeVer('flota')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'flota' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('flota')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center text-amber-600">local_gas_station</span>
              <span class="text-[13px] truncate">Flota &amp; Combustible</span>
            </div>
            <span class="font-data-mono text-[10px] bg-amber-50 text-amber-700 border border-amber-200 px-1.5 py-0.5 rounded font-bold flex-shrink-0">
              Flota
            </span>
          </button>
        </nav>

        <!-- SECCIÓN: ADMINISTRACIÓN -->
        <div v-if="puedeVer('catalogos') || puedeVer('bonificaciones')" class="px-3 pt-3">
          <div class="px-2 py-1 text-[#45464d] text-[11px] font-semibold uppercase tracking-wider">
            Administración
          </div>
        </div>

        <nav v-if="puedeVer('catalogos') || puedeVer('bonificaciones')" class="flex flex-col gap-1 px-3 py-1">
          <!-- Catálogos & CRUDs -->
          <button 
            v-if="puedeVer('catalogos')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'catalogos' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('catalogos')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center">dataset</span>
              <span class="text-[13px] truncate">Catálogos &amp; CRUDs</span>
            </div>
          </button>

          <!-- Reporte Bonificaciones -->
          <button 
            v-if="puedeVer('bonificaciones')"
            type="button"
            class="w-full flex items-center justify-between px-3 py-2 rounded-lg transition-all text-left cursor-pointer"
            :class="navStore.moduloActivo === 'bonificaciones' ? 'bg-[#131A33] text-white font-semibold shadow-sm' : 'text-[#45464d] font-medium hover:bg-[#f0f3ff] hover:text-[#111c2c]'"
            @click="seleccionarModulo('bonificaciones')"
          >
            <div class="flex items-center gap-3 min-w-0">
              <span class="material-symbols-outlined text-[20px] flex-shrink-0 w-6 text-center">monetization_on</span>
              <span class="text-[13px] truncate">Reporte Bonificaciones</span>
            </div>
            <span class="font-data-mono text-[10px] bg-[#c6e7ff] text-[#004c6b] px-1.5 py-0.5 rounded font-bold flex-shrink-0">
              Admin
            </span>
          </button>
        </nav>
      </div>
    </aside>
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted } from 'vue'
import { useNavigationStore } from '@/stores/navigation'
import { useAuthStore, puedeAccederModulo } from '@/stores/auth'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { api } from '@/services/api'
import type { ModuloId } from '@/types'
import { OCATICS_LOGO_SRC } from '@/constants/brand'

const navStore = useNavigationStore()
const authStore = useAuthStore()
const teleopsStore = useTeleOpsStore()

const badges = ref({
  tickets: '0',
  programacion: '0',
  smarthub: '0',
  auditoria: '0',
  bodega: '0',
})

function puedeVer(modulo: ModuloId): boolean {
  if (modulo === 'auditoria') return authStore.can('auditar')
  if (modulo === 'programacion') return authStore.can('programar')
  if (modulo === 'flota') return authStore.can('flota')
  if (modulo === 'bonificaciones') return authStore.can('reportes')
  if (modulo === 'frecuencias') return authStore.can('frecuencias')
  if (modulo === 'bodega') return authStore.can('bodega')
  return puedeAccederModulo(authStore.usuario.rol, modulo)
}

async function actualizarContadoresSidebar() {
  try {
    const [resTk, resBod] = await Promise.allSettled([
      api.getTickets(),
      api.getBodegaDespachos({ modo: 'manana' }),
    ])
    const cachedTk = teleopsStore.queryTickets()
    const listaTk = resTk.status === 'fulfilled' && Array.isArray(resTk.value) ? resTk.value : cachedTk
    if (Array.isArray(listaTk) && listaTk.length > 0) {
      const est = (t: any) => String(t?.estado || '').toUpperCase()
      const activos = listaTk.filter((t: any) => !['CERRADO', 'CANCELADO'].includes(est(t))).length
      const porProgramar = listaTk.filter((t: any) => ['CREADO', 'PENDIENTE', 'PENDIENTE_REPROGRAMACION'].includes(est(t))).length
      const enRuta = listaTk.filter((t: any) => ['PROGRAMADO', 'EN RUTA'].includes(est(t))).length
      const auditar = listaTk.filter((t: any) => est(t) === 'AUDITAR').length
      badges.value.tickets = String(activos)
      badges.value.programacion = String(porProgramar)
      badges.value.smarthub = String(enRuta)
      badges.value.auditoria = String(auditar)
    }
    const bodData = resBod.status === 'fulfilled' ? resBod.value : teleopsStore.getDomain<any>('bodega')
    if (Array.isArray(bodData?.despachos)) {
      badges.value.bodega = String(bodData.despachos.length)
    }
  } catch {
    // Mantiene valores actuales si backend no está disponible
  }
}

onMounted(() => {
  actualizarContadoresSidebar()
  window.addEventListener('teleops:refrescar', actualizarContadoresSidebar)
})
onUnmounted(() => {
  window.removeEventListener('teleops:refrescar', actualizarContadoresSidebar)
})

function seleccionarModulo(modulo: ModuloId) {
  navStore.navegarA(modulo)
  if (window.innerWidth < 1024) {
    navStore.sidebarAbierto = false
  }
}

function abrirFrecuenciasRF() {
  navStore.abrirFrecuencias()
  if (window.innerWidth < 1024) {
    navStore.sidebarAbierto = false
  }
}
</script>
