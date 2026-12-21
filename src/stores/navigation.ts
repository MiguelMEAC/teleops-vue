import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import type { ModuloId } from '@/types'
import { useAuthStore, puedeAccederModulo, vistaDefaultPorRol } from '@/stores/auth'

export const useNavigationStore = defineStore('navigation', () => {
  const authStore = useAuthStore()
  const moduloActivo = ref<ModuloId>('tickets')
  const sidebarAbierto = ref(true)
  const modalFrecuenciasAbierto = ref(false)
  const torreFrecuenciasSeleccionada = ref('TORRE PLAYON')

  watch(
    () => authStore.usuario.rol,
    (nuevoRol) => {
      if (!puedeAccederModulo(nuevoRol, moduloActivo.value)) {
        moduloActivo.value = vistaDefaultPorRol(nuevoRol)
      }
      if (!puedeAccederModulo(nuevoRol, 'frecuencias')) {
        modalFrecuenciasAbierto.value = false
      }
    }
  )

  function navegarA(modulo: ModuloId) {
    if (!puedeAccederModulo(authStore.usuario.rol, modulo)) {
      moduloActivo.value = vistaDefaultPorRol(authStore.usuario.rol)
      return
    }
    moduloActivo.value = modulo
  }

  function toggleSidebar() {
    sidebarAbierto.value = !sidebarAbierto.value
  }

  function abrirFrecuencias(torre?: string) {
    if (!puedeAccederModulo(authStore.usuario.rol, 'frecuencias')) return
    if (torre) {
      torreFrecuenciasSeleccionada.value = torre
    }
    modalFrecuenciasAbierto.value = true
  }

  function cerrarFrecuencias() {
    modalFrecuenciasAbierto.value = false
  }

  return {
    moduloActivo,
    sidebarAbierto,
    modalFrecuenciasAbierto,
    torreFrecuenciasSeleccionada,
    navegarA,
    toggleSidebar,
    abrirFrecuencias,
    cerrarFrecuencias,
  }
})
