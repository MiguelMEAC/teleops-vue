import { defineStore } from 'pinia'
import { ref } from 'vue'
import type { ModuloId, RolUsuario, UsuarioActivo } from '@/types'

export const MODULOS_POR_ROL: Record<RolUsuario, ModuloId[]> = {
  TECNICO: ['smarthub'],
  BODEGA: ['bodega'],
  SOPORTE: ['tickets', 'smarthub', 'flota', 'catalogos'],
  NOC: ['tickets', 'smarthub', 'frecuencias', 'catalogos'],
  PROGRAMACION: ['tickets', 'programacion', 'smarthub', 'auditoria', 'bodega', 'flota', 'catalogos', 'bonificaciones'],
  JEFE_SOPORTE: ['tickets', 'programacion', 'smarthub', 'auditoria', 'bodega', 'flota', 'catalogos', 'bonificaciones'],
  JEFE_NOC: ['tickets', 'programacion', 'smarthub', 'auditoria', 'bodega', 'frecuencias', 'flota', 'catalogos', 'bonificaciones'],
  ADMIN: ['tickets', 'programacion', 'smarthub', 'auditoria', 'bodega', 'frecuencias', 'flota', 'catalogos', 'bonificaciones'],
}

export function puedeAccederModulo(rol: RolUsuario, modulo: ModuloId): boolean {
  const permitidos = MODULOS_POR_ROL[rol] || MODULOS_POR_ROL.SOPORTE
  return permitidos.includes(modulo)
}

export function vistaDefaultPorRol(rol: RolUsuario): ModuloId {
  const permitidos = MODULOS_POR_ROL[rol] || ['tickets']
  return permitidos[0] || 'tickets'
}

export const useAuthStore = defineStore('auth', () => {
  const usuario = ref<UsuarioActivo>({
    id: 'USR-001',
    nombre: 'MIGUEL COSSIO',
    rol: 'ADMIN',
    email: 'miguel.cossio@ocatics.com',
  })

  const rolesDisponibles: RolUsuario[] = [
    'ADMIN',
    'JEFE_SOPORTE',
    'JEFE_NOC',
    'PROGRAMACION',
    'SOPORTE',
    'NOC',
    'TECNICO',
    'BODEGA',
  ]

  function cambiarRol(nuevoRol: RolUsuario) {
    usuario.value.rol = nuevoRol
  }

  return {
    usuario,
    rolesDisponibles,
    cambiarRol,
  }
})
