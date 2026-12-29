import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import type { ModuloId, RolUsuario, UsuarioActivo } from '@/types'
import { api } from '@/services/api'
import { AUTH_TOKEN_STORAGE_KEY, setLocalApiUnauthorizedHandler } from '@/services/api/LocalApiAdapter'

export type PermisoClave =
  | 'admin'
  | 'crear'
  | 'editar'
  | 'programar'
  | 'auditar'
  | 'aprobarAuditoria'
  | 'rechazarAuditoria'
  | 'subsanar'
  | 'flota'
  | 'bodega'
  | 'reportes'
  | 'frecuencias'
  | 'smarthub'
  | 'cancelar'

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

export function permisosDeRolCliente(rolInput: RolUsuario): Record<PermisoClave, boolean> {
  const rol = String(rolInput || '').trim().toUpperCase() as RolUsuario
  const esAdmin = rol === 'ADMIN'
  const esJefe = rol === 'JEFE_SOPORTE' || rol === 'JEFE_NOC'
  const esProg = rol === 'PROGRAMACION'
  const esSopNoc = rol === 'SOPORTE' || rol === 'NOC'
  return {
    admin: esAdmin,
    crear: esAdmin || esJefe || esProg || esSopNoc,
    editar: esAdmin || esJefe || esProg || esSopNoc,
    programar: esAdmin || esProg || esJefe,
    auditar: esAdmin || esJefe || esProg,
    aprobarAuditoria: esAdmin || esJefe || esProg,
    rechazarAuditoria: esAdmin || esJefe || esProg,
    subsanar: esAdmin || esJefe || esSopNoc || esProg,
    flota: esAdmin || rol === 'SOPORTE' || rol === 'JEFE_SOPORTE' || esProg,
    bodega: esAdmin || rol === 'BODEGA',
    reportes: esAdmin || esJefe || esProg,
    frecuencias: esAdmin || esJefe || esSopNoc || esProg,
    smarthub: true,
    cancelar: esAdmin,
  }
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
  const token = ref<string>(
    typeof localStorage !== 'undefined' ? (localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '') : ''
  )
  const autenticado = ref<boolean>(!!token.value)
  const rolReal = ref<RolUsuario>('ADMIN')
  const rolSim = ref<RolUsuario | null>(null)
  const tecnicoId = ref<string>('')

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

  const permisos = computed(() => permisosDeRolCliente(usuario.value.rol))

  function aplicarSesion(u: any, nuevoToken?: string) {
    if (nuevoToken !== undefined) {
      token.value = nuevoToken
      try {
        if (typeof localStorage !== 'undefined') {
          if (nuevoToken) localStorage.setItem(AUTH_TOKEN_STORAGE_KEY, nuevoToken)
          else localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
        }
      } catch {}
    }
    if (u) {
      const rEff = (String(u.rol || 'SOPORTE').toUpperCase() as RolUsuario)
      const rReal = (String(u.rolReal || rEff).toUpperCase() as RolUsuario)
      rolReal.value = rReal
      rolSim.value = u.rolSim ? (String(u.rolSim).toUpperCase() as RolUsuario) : null
      tecnicoId.value = String(u.tecnicoId || '')
      usuario.value = {
        id: String(u.tecnicoId || u.email || 'USR'),
        nombre: String(u.nombre || u.email || ''),
        rol: rEff,
        email: String(u.email || ''),
      }
      autenticado.value = true
    }
  }

  function limpiarSesionLocal() {
    token.value = ''
    autenticado.value = false
    rolSim.value = null
    tecnicoId.value = ''
    try {
      if (typeof localStorage !== 'undefined') localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
    } catch {}
  }

  setLocalApiUnauthorizedHandler(() => {
    limpiarSesionLocal()
  })

  async function login(identificador: string, credencial?: string) {
    const res = await api.login(identificador, credencial)
    if (res.ok && res.token && res.usuario) {
      aplicarSesion(res.usuario, res.token)
    }
    return res
  }

  async function restoreSession() {
    if (!token.value) return false
    try {
      const res = await api.getMe()
      if (res.ok && res.usuario) {
        aplicarSesion(res.usuario)
        return true
      }
      limpiarSesionLocal()
      return false
    } catch {
      limpiarSesionLocal()
      return false
    }
  }

  async function simularRol(nuevoRol: RolUsuario | null) {
    if (rolReal.value !== 'ADMIN') {
      throw new Error('Solo un ADMIN real puede simular otro rol.')
    }
    if (!token.value) {
      usuario.value.rol = nuevoRol || 'ADMIN'
      rolSim.value = nuevoRol && nuevoRol !== 'ADMIN' ? nuevoRol : null
      return { ok: true }
    }
    const res = await api.simularRol(nuevoRol)
    if (res.ok && res.token && res.usuario) {
      aplicarSesion(res.usuario, res.token)
    }
    return res
  }

  async function logout() {
    try {
      if (token.value) await api.logout()
    } catch {}
    limpiarSesionLocal()
  }

  function cambiarRol(nuevoRol: RolUsuario) {
    if (token.value && rolReal.value === 'ADMIN') {
      simularRol(nuevoRol).catch(() => {
        usuario.value.rol = nuevoRol
      })
    } else {
      usuario.value.rol = nuevoRol
    }
  }

  function hasRole(roles: RolUsuario | RolUsuario[]): boolean {
    const lista = Array.isArray(roles) ? roles : [roles]
    return lista.includes(usuario.value.rol)
  }

  function can(permiso: PermisoClave): boolean {
    return !!permisos.value[permiso]
  }

  return {
    token,
    autenticado,
    rolReal,
    rolSim,
    tecnicoId,
    usuario,
    permisos,
    rolesDisponibles,
    aplicarSesion,
    login,
    restoreSession,
    simularRol,
    logout,
    cambiarRol,
    hasRole,
    can,
  }
})
