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

      <div class="flex items-center gap-2 cursor-pointer select-none" @click="navStore.navegarA(vistaDefaultPorRol(authStore.usuario.rol))" title="OCA TICS S.A.S.">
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

    <!-- Derecha: Estado Offline/Cola, Sincronizar, Notificaciones, Perfil (Facultades + Simular Rol ADMIN), Cerrar Sesión -->
    <div class="flex items-center gap-1.5 sm:gap-2.5">
      <!-- Indicador compacto Offline / Acciones Pendientes -->
      <div
        v-if="!isOnline || pendientesCount > 0"
        class="flex items-center gap-1.5 px-2.5 py-1 rounded-xl border text-[11px] font-semibold transition-colors"
        :class="
          !isOnline
            ? 'bg-rose-50 border-rose-200 text-rose-700'
            : 'bg-amber-50 border-amber-200 text-amber-800'
        "
      >
        <span class="material-symbols-outlined text-[16px] shrink-0">
          {{ !isOnline ? 'wifi_off' : 'cloud_upload' }}
        </span>
        <span class="max-sm:hidden inline whitespace-nowrap">
          {{ !isOnline ? 'Sin conexión' : 'Cola offline' }}
        </span>
        <span
          v-if="pendientesCount > 0"
          class="font-data-mono px-1.5 py-0.2 rounded-full text-[10px] font-bold"
          :class="!isOnline ? 'bg-rose-200/80 text-rose-900' : 'bg-amber-200/80 text-amber-950'"
        >
          {{ pendientesCount }}
        </span>
        <button
          v-if="pendientesCount > 0"
          type="button"
          :disabled="sincronizando || !isOnline"
          class="ml-0.5 px-2 py-0.5 rounded-lg bg-[#0B132B] hover:bg-[#131a33] disabled:opacity-50 text-white text-[10px] font-semibold transition-colors cursor-pointer whitespace-nowrap"
          title="Sincronizar acciones pendientes"
          @click="sincronizarColaAhora"
        >
          {{ sincronizando ? 'Sincronizando...' : 'Sincronizar ahora' }}
        </button>
      </div>

      <button
        type="button"
        class="p-2 text-[#45464d] hover:text-[#111c2c] hover:bg-[#f0f3ff] rounded-lg transition-colors cursor-pointer"
        title="Sincronizar y Recargar Vista"
        @click="$emit('refrescar')"
      >
        <span class="material-symbols-outlined text-[20px] text-emerald-600">sync</span>
      </button>

      <NotificationCenter />

      <div class="h-6 w-px bg-[#dee8ff] max-sm:hidden block"></div>

      <!-- Perfil, Facultades & Simulador de Rol (exclusivo ADMIN real) -->
      <div
        class="flex items-center gap-2 select-none pl-1 relative cursor-pointer"
        title="Perfil, Facultades y Opciones"
        @click.stop="toggleMenuPerfil"
      >
        <div class="max-sm:hidden flex flex-col text-right mr-0.5">
          <span class="text-[13px] text-[#111c2c] leading-tight font-semibold whitespace-nowrap">
            {{ authStore.usuario.nombre }}
          </span>
          <span class="font-data-mono text-[10px] text-[#45464d] leading-tight mt-0.5">
            {{ authStore.usuario.rol }}
            <span v-if="authStore.rolSim" class="text-[#FF5E14] font-bold">(SIM)</span>
          </span>
        </div>
        <div class="w-8 h-8 shrink-0 rounded-full bg-[#0B132B] flex items-center justify-center text-white shadow-sm">
          <span class="material-symbols-outlined text-[18px]">person</span>
        </div>
        <span class="material-symbols-outlined text-[#76767e] text-base">expand_more</span>

        <!-- Dropdown de Perfil: Facultades (todos) + Simulador de Roles (SOLO ADMIN real) -->
        <div
          v-if="mostrarMenuPerfil"
          class="absolute right-0 top-12 mt-1 w-56 bg-white rounded-xl shadow-xl border border-slate-200 py-1.5 z-50"
          @click.stop
        >
          <div class="px-3 py-1.5 border-b border-slate-100">
            <div class="text-xs font-bold text-[#111c2c] truncate">
              {{ authStore.usuario.nombre }}
            </div>
            <div class="font-data-mono text-[10px] text-slate-500 flex items-center gap-1">
              <span>{{ authStore.usuario.rol }}</span>
              <span v-if="authStore.rolSim" class="text-[#FF5E14] font-bold">(SIM)</span>
            </div>
          </div>

          <button
            type="button"
            class="w-full text-left px-3 py-2 text-xs font-semibold text-[#0B132B] hover:bg-[#f0f3ff] flex items-center gap-2 transition-colors cursor-pointer"
            @click="abrirDrawerPermisos"
          >
            <span class="material-symbols-outlined text-[16px] text-[#FF5E14]">verified_user</span>
            <span>Mis Facultades &amp; Permisos</span>
          </button>

          <template v-if="authStore.rolReal === 'ADMIN'">
            <div class="my-1 border-t border-slate-100"></div>
            <div class="px-3 py-1 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
              Simular Rol (ADMIN)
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
          </template>
        </div>
      </div>

      <!-- Botón Cerrar Sesión -->
      <button
        type="button"
        class="p-2 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors flex items-center cursor-pointer"
        title="Cerrar Sesión"
        @click="cerrarSesion"
      >
        <span class="material-symbols-outlined text-[20px]">logout</span>
      </button>
    </div>
  </header>

  <RolePermissionsDrawer
    :visible="drawerPermisosAbierto"
    @close="drawerPermisosAbierto = false"
  />
</template>

<script setup lang="ts">
import { ref, watch, onMounted, onUnmounted } from 'vue'
import NotificationCenter from '@/components/NotificationCenter.vue'
import RolePermissionsDrawer from '@/components/layout/RolePermissionsDrawer.vue'
import { useAuthStore, puedeAccederModulo, vistaDefaultPorRol } from '@/stores/auth'
import { useNavigationStore } from '@/stores/navigation'
import { useOfflineQueue } from '@/services/offlineQueue'
import type { RolUsuario } from '@/types'
import { OCATICS_LOGO_SRC } from '@/constants/brand'

defineEmits(['refrescar'])

const authStore = useAuthStore()
const navStore = useNavigationStore()
const mostrarMenuPerfil = ref(false)
const drawerPermisosAbierto = ref(false)

const { isOnline, pendientesCount, sincronizando, refreshForUser, syncNow } = useOfflineQueue()

watch(
  () => authStore.usuario.email,
  (email) => {
    refreshForUser(email || '')
  },
  { immediate: true }
)

function abrirDrawerPermisos() {
  mostrarMenuPerfil.value = false
  drawerPermisosAbierto.value = true
}

async function sincronizarColaAhora() {
  const email = authStore.usuario?.email || ''
  if (!email) return
  if (!isOnline.value) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Sin conexión: se sincronizará al recuperar red.' } }))
    return
  }
  const res = await syncNow(email)
  if (res.sincronizados > 0) {
    window.dispatchEvent(new CustomEvent('teleops:refrescar'))
  }
  if (res.conflictos.length > 0) {
    window.dispatchEvent(
      new CustomEvent('teleops:toast', {
        detail: {
          mensaje: `Sync: ${res.sincronizados} enviada(s), ${res.conflictos.length} conflicto(s): ${res.conflictos[0].error}`,
        },
      })
    )
  } else if (res.sincronizados > 0) {
    window.dispatchEvent(
      new CustomEvent('teleops:toast', {
        detail: {
          mensaje: `Sincronización completada: ${res.sincronizados} acción(es) enviada(s).`,
        },
      })
    )
  } else if (res.pendientes > 0) {
    window.dispatchEvent(
      new CustomEvent('teleops:toast', {
        detail: {
          mensaje: `No se pudo sincronizar por red (${res.pendientes} pendiente(s)).`,
        },
      })
    )
  } else {
    window.dispatchEvent(
      new CustomEvent('teleops:toast', {
        detail: { mensaje: 'Cola offline al día.' },
      })
    )
  }
}

function toggleMenuPerfil() {
  mostrarMenuPerfil.value = !mostrarMenuPerfil.value
}

async function seleccionarRol(rol: RolUsuario) {
  mostrarMenuPerfil.value = false
  try {
    await authStore.simularRol(rol === 'ADMIN' ? null : rol)
    if (!puedeAccederModulo(authStore.usuario.rol, navStore.moduloActivo)) {
      navStore.navegarA(vistaDefaultPorRol(authStore.usuario.rol))
    }
    window.dispatchEvent(new CustomEvent('teleops:refrescar'))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al simular rol' } }))
  }
}

async function cerrarSesion() {
  mostrarMenuPerfil.value = false
  await authStore.logout()
}

function cerrarMenus() {
  mostrarMenuPerfil.value = false
}

onMounted(() => document.addEventListener('click', cerrarMenus))
onUnmounted(() => document.removeEventListener('click', cerrarMenus))
</script>
