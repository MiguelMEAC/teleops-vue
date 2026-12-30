import type { ApiClient } from './ApiClient'
import type { Ticket, Tecnico, BodegaResumen, RadioRF } from '@/types'
import { incRequest, decRequest } from '@/services/networkProgress'

const BASE_URL = 'http://localhost:3001/api'
export const AUTH_TOKEN_STORAGE_KEY = 'teleops_vue_auth_token_v1'

let unauthorizedHandler: (() => void) | null = null
export function setLocalApiUnauthorizedHandler(cb: (() => void) | null) {
  unauthorizedHandler = cb
}

export class LocalApiAdapter implements ApiClient {
  private getToken(): string {
    try {
      return typeof localStorage !== 'undefined' ? (localStorage.getItem(AUTH_TOKEN_STORAGE_KEY) || '') : ''
    } catch {
      return ''
    }
  }

  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    incRequest()
    try {
      const token = this.getToken()
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        ...((options?.headers as Record<string, string>) || {}),
      }
      if (token && !headers['Authorization']) {
        headers['Authorization'] = `Bearer ${token}`
      }

      const res = await fetch(`${BASE_URL}${endpoint}`, {
        ...options,
        headers,
      })

      if (res.status === 401 && !endpoint.startsWith('/auth/login') && !endpoint.startsWith('/auth/otp/')) {
        try {
          if (typeof localStorage !== 'undefined') localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY)
        } catch {}
        if (unauthorizedHandler) {
          try { unauthorizedHandler() } catch {}
        }
        if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function') {
          window.dispatchEvent(new CustomEvent('teleops:unauthorized'))
        }
      }

      if (!res.ok) {
        const err = await res.json().catch(() => ({ error: res.statusText }))
        throw new Error(err.error || `Error ${res.status}: ${res.statusText}`)
      }
      return await res.json()
    } finally {
      decRequest()
    }
  }

  async getTickets(): Promise<Ticket[]> {
    return this.request<Ticket[]>('/tickets')
  }

  async crearTicket(payload: any): Promise<{ ok: boolean; ticket: Ticket; error?: string }> {
    return this.request<{ ok: boolean; ticket: Ticket; error?: string }>('/tickets', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async programarTicket(ticketId: string, tecnicoId: string, fecha: string): Promise<{ ok: boolean; error?: string }> {
    return this.request<{ ok: boolean; error?: string }>(`/tickets/${ticketId}/programar`, {
      method: 'POST',
      body: JSON.stringify({ tecnicoId, fecha }),
    })
  }

  async cerrarTicket(ticketId: string, payload: { solucion?: string; puntos?: number } = {}): Promise<{ ok: boolean; error?: string }> {
    return this.request<{ ok: boolean; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/cerrar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async rechazarTicket(ticketId: string, motivo: string): Promise<{ ok: boolean; error?: string }> {
    return this.request<{ ok: boolean; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/rechazar`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    })
  }

  async enviarAAuditar(ticketId: string, payload: { solucion?: string; procedimiento?: string } = {}): Promise<{ ok: boolean; error?: string }> {
    return this.request<{ ok: boolean; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/auditar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async actualizarPrioridadLote(ticketIds: string[], prioridad: string): Promise<{ ok: boolean; actualizados?: number; error?: string }> {
    return this.request<{ ok: boolean; actualizados?: number; error?: string }>('/tickets/prioridad-lote', {
      method: 'POST',
      body: JSON.stringify({ ticketIds, prioridad }),
    })
  }

  async getTecnicos(): Promise<Tecnico[]> {
    return this.request<Tecnico[]>('/tecnicos')
  }

  async getBodegaResumen(params: { fecha?: string; modo?: string; agrupacion?: string }): Promise<BodegaResumen> {
    const query = new URLSearchParams(params as any).toString()
    return this.request<BodegaResumen>(`/bodega/resumen?${query}`)
  }

  async guardarConfigBodega(config: { destinatariosAlerta: string; alertasActivas: boolean }): Promise<{ ok: boolean }> {
    return this.request<{ ok: boolean }>('/bodega/config', {
      method: 'POST',
      body: JSON.stringify(config),
    })
  }

  // --- FRECUENCIAS RF ---
  async getTorresRF() {
    return this.request<{ ok: boolean; torres: any[] }>('/frecuencias/torres')
  }

  async crearTorreRF(datos: { nombre: string; municipio: string; tipo: string }) {
    return this.request<{ ok: boolean; nombre?: string; error?: string }>('/frecuencias/torres', {
      method: 'POST',
      body: JSON.stringify(datos),
    })
  }

  async getFrecuenciasEspectro(torreId?: string): Promise<{ torre: string; radios: RadioRF[]; kpis: any }> {
    const query = torreId ? `?torreId=${encodeURIComponent(torreId)}` : ''
    return this.request<{ torre: string; radios: RadioRF[]; kpis: any }>(`/frecuencias/espectro${query}`)
  }

  async guardarFrecuenciaRF(datos: any) {
    return this.request<{ ok: boolean; radio_id?: string; mensaje?: string; error?: string }>('/frecuencias/guardar', {
      method: 'POST',
      body: JSON.stringify(datos),
    })
  }

  async toggleRadioRF(radioId: string) {
    return this.request<{ ok: boolean; nuevoEstado?: string; mensaje?: string; error?: string }>('/frecuencias/toggle', {
      method: 'POST',
      body: JSON.stringify({ radioId }),
    })
  }

  async eliminarRadioRF(radioId: string) {
    return this.request<{ ok: boolean; error?: string }>(`/frecuencias/${encodeURIComponent(radioId)}`, {
      method: 'DELETE',
    })
  }

  // --- FLOTA & COMBUSTIBLE ---
  async getVehiculosFlota(): Promise<any[]> {
    return this.request<any[]>('/flota/vehiculos')
  }

  async guardarVehiculoFlota(datos: any) {
    return this.request<{ ok: boolean; vehiculos?: any[]; error?: string }>('/flota/vehiculos', {
      method: 'POST',
      body: JSON.stringify(datos),
    })
  }

  async darDeBajaVehiculoFlota(vehiculoId: string) {
    return this.request<{ ok: boolean; vehiculos?: any[]; error?: string }>(`/flota/vehiculos/${encodeURIComponent(vehiculoId)}`, {
      method: 'DELETE',
    })
  }

  async registrarKmInicialFlota(datos: { vehiculo_id: string; fecha: string; km_inicial: number; observaciones?: string }) {
    return this.request<{ ok: boolean; vehiculos?: any[]; error?: string }>('/flota/km-inicial', {
      method: 'POST',
      body: JSON.stringify(datos),
    })
  }

  async registrarKmFinalFlota(datos: { vehiculo_id: string; fecha: string; km_final: number; observaciones?: string }) {
    return this.request<{ ok: boolean; vehiculos?: any[]; error?: string }>('/flota/km-final', {
      method: 'POST',
      body: JSON.stringify(datos),
    })
  }

  async registrarTanqueoFlota(datos: { vehiculo_id: string; fecha: string; valor_cop: number; galones?: number; observaciones?: string }) {
    return this.request<{ ok: boolean; vehiculos?: any[]; error?: string }>('/flota/tanqueo', {
      method: 'POST',
      body: JSON.stringify(datos),
    })
  }

  async getHistorialVehiculoFlota(vehiculoId: string) {
    return this.request<{ ok: boolean; jornadas: any[]; tanqueadas: any[] }>(`/flota/historial/${encodeURIComponent(vehiculoId)}`)
  }

  async eliminarJornadaFlota(jornadaId: string) {
    return this.request<{ ok: boolean; vehiculos?: any[] }>(`/flota/jornadas/${encodeURIComponent(jornadaId)}`, {
      method: 'DELETE',
    })
  }

  async eliminarTanqueadaFlota(tanqueadaId: string) {
    return this.request<{ ok: boolean; vehiculos?: any[] }>(`/flota/tanqueadas/${encodeURIComponent(tanqueadaId)}`, {
      method: 'DELETE',
    })
  }

  async editarJornadaFlota(
    jornadaId: string,
    datos: { fecha?: string; km_inicial?: number; km_final?: number | null; observaciones?: string }
  ) {
    return this.request<{ ok: boolean; jornada?: any; vehiculos?: any[]; error?: string }>(
      `/flota/jornadas/${encodeURIComponent(jornadaId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(datos),
      }
    )
  }

  async editarTanqueadaFlota(
    tanqueadaId: string,
    datos: { fecha?: string; km_odometro?: number | null; galones?: number; valor_total?: number; valor_cop?: number; estacion_servicio?: string; observaciones?: string }
  ) {
    return this.request<{ ok: boolean; tanqueada?: any; vehiculos?: any[]; error?: string }>(
      `/flota/tanqueadas/${encodeURIComponent(tanqueadaId)}`,
      {
        method: 'PUT',
        body: JSON.stringify(datos),
      }
    )
  }

  async reasignarTecnicoVehiculoFlota(
    vehiculoId: string,
    datos: { tecnico_id: string; tecnico_nombre?: string; tecnico_secundario_id?: string; tecnico_secundario_nombre?: string }
  ) {
    return this.request<{ ok: boolean; vehiculo?: any; vehiculos?: any[]; error?: string }>(
      `/flota/vehiculos/${encodeURIComponent(vehiculoId)}/tecnico`,
      {
        method: 'PUT',
        body: JSON.stringify(datos),
      }
    )
  }

  async getReporteGlobalFlota(desde: string, hasta: string) {
    return this.request<{ ok: boolean; desde: string; hasta: string; resumen: any; porVehiculo: any[] }>(
      `/flota/reporte?desde=${encodeURIComponent(desde)}&hasta=${encodeURIComponent(hasta)}`
    )
  }

  // --- CATÁLOGOS, BODEGA DESPACHOS & BONIFICACIONES ---
  async getCatalogos() {
    return this.request<{ ok: boolean; catalogos: Record<string, any[]> }>('/catalogos')
  }

  async crearCliente(payload: any): Promise<{ ok: boolean; cliente: any; error?: string }> {
    return this.request<{ ok: boolean; cliente: any; error?: string }>('/clientes', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async getBodegaDespachos(params: { modo?: string; fechaInicio?: string; fechaFin?: string }): Promise<any> {
    const cleanParams: Record<string, string> = {}
    if (params?.modo) cleanParams.modo = params.modo
    if (params?.fechaInicio) cleanParams.fechaInicio = params.fechaInicio
    if (params?.fechaFin) cleanParams.fechaFin = params.fechaFin
    const query = new URLSearchParams(cleanParams).toString()
    return this.request<any>(`/bodega/despachos${query ? '?' + query : ''}`)
  }

  async reportarFaltaMaterialBodega(payload: { ticketId: string; motivo: string }): Promise<{ exito?: boolean; ok?: boolean; error?: string }> {
    return this.request<{ exito?: boolean; ok?: boolean; error?: string }>('/bodega/reportar-falta', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async getBonificaciones(params: { mes?: string; desde?: string; hasta?: string } = {}): Promise<{ ok: boolean; ranking: any[]; totalTecnicos?: number }> {
    const qs = new URLSearchParams()
    if (params.mes) qs.set('mes', params.mes)
    if (params.desde) qs.set('desde', params.desde)
    if (params.hasta) qs.set('hasta', params.hasta)
    const qStr = qs.toString()
    return this.request<{ ok: boolean; ranking: any[]; totalTecnicos?: number }>(`/bonificaciones${qStr ? '?' + qStr : ''}`)
  }

  // --- M2 & M3: AUTH, WORKFLOW 11 ESTADOS, NOTIFICACIONES, AUDITORÍA Y CATÁLOGOS V2 ---
  async login(identificador: string, credencial?: string) {
    return this.request<{ ok: boolean; token?: string; usuario?: any; error?: string }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ identificador, credencial }),
    })
  }

  async solicitarOtp(email: string) {
    return this.request<{ ok: boolean; mensaje?: string; error?: string }>('/auth/otp/solicitar', {
      method: 'POST',
      body: JSON.stringify({ email }),
    })
  }

  async verificarOtp(email: string, codigo: string) {
    return this.request<{ ok: boolean; token?: string; usuario?: any; error?: string }>('/auth/otp/verificar', {
      method: 'POST',
      body: JSON.stringify({ email, codigo }),
    })
  }

  async getMe() {
    return this.request<{ ok: boolean; usuario?: any; error?: string }>('/auth/me')
  }

  async simularRol(rol: string | null) {
    return this.request<{ ok: boolean; token?: string; usuario?: any; error?: string }>('/auth/simular-rol', {
      method: 'POST',
      body: JSON.stringify({ rol }),
    })
  }

  async logout() {
    return this.request<{ ok: boolean }>('/auth/logout', { method: 'POST' })
  }

  async editarTicket(ticketId: string, patch: { estado?: string; prioridad?: string; descripcion?: string }) {
    return this.request<{ ok: boolean; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}`, {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
  }

  async confirmarVisita(ticketId: string, observacion?: string) {
    return this.request<{ ok: boolean; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/confirmar-visita`, {
      method: 'POST',
      body: JSON.stringify({ observacion }),
    })
  }

  async registrarNovedadVisita(ticketId: string, motivo: string) {
    return this.request<{ ok: boolean; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/novedad-visita`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    })
  }

  async posponerTicket(ticketId: string, payload: { estadoDestino?: 'POSPONER' | 'EN_ESPERA'; seAsistio?: boolean; motivoPendiente?: string; evidenciasUrl?: string }) {
    return this.request<{ ok: boolean; estado?: string; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/posponer`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async marcarAuditar(ticketId: string, payload: { observacionCierre?: string; solucion?: string; procedimiento?: string; evidenciasUrl?: string } = {}) {
    return this.request<{ ok: boolean; estado?: string; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/marcar-auditar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async aprobarTicket(ticketId: string, payload: { puntos?: number; feedback?: string } = {}) {
    return this.request<{ ok: boolean; estado?: string; puntos_otorgados?: number; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/aprobar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async rechazarTicketDetallado(ticketId: string, payload: { tipoRechazo: 'DOCUMENTAL' | 'TERRENO'; motivo: string }) {
    return this.request<{ ok: boolean; estado?: string; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/rechazar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async subsanarTicket(ticketId: string, payload: { observacion?: string; evidenciasUrl?: string }) {
    return this.request<{ ok: boolean; estado?: string; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/subsanar`, {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  async cancelarTicket(ticketId: string, motivo: string) {
    return this.request<{ ok: boolean; estado?: string; puntos_otorgados?: number; error?: string }>(`/tickets/${encodeURIComponent(ticketId)}/cancelar`, {
      method: 'POST',
      body: JSON.stringify({ motivo }),
    })
  }

  async getNotificaciones() {
    return this.request<{ ok: boolean; rol?: string; notificaciones: any[]; config?: any[] }>('/notificaciones')
  }

  async getAuditoria(limite = 100) {
    return this.request<{ ok: boolean; total: number; registros: any[] }>(`/auditoria?limite=${encodeURIComponent(String(limite))}`)
  }

  async getBonificacionesDetalle(tecnicoId: string, params: { mes?: string; desde?: string; hasta?: string } = {}) {
    const qs = new URLSearchParams()
    if (params.mes) qs.set('mes', params.mes)
    if (params.desde) qs.set('desde', params.desde)
    if (params.hasta) qs.set('hasta', params.hasta)
    const qStr = qs.toString()
    return this.request<{ ok: boolean; tecnicoId: string; tecnicoNombre: string; totalTickets: number; totalPuntos: number; items: any[] }>(
      `/bonificaciones/${encodeURIComponent(tecnicoId)}${qStr ? '?' + qStr : ''}`
    )
  }

  async getCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', params: { q?: string; activo?: string; limite?: number } = {}) {
    const qs = new URLSearchParams()
    if (params.q) qs.set('q', params.q)
    if (params.activo) qs.set('activo', params.activo)
    if (params.limite) qs.set('limite', String(params.limite))
    const qStr = qs.toString()
    return this.request<{ ok: boolean; entidad: string; total: number; items: any[] }>(`/catalogos/${entidad}${qStr ? '?' + qStr : ''}`)
  }

  async guardarCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', payload: any, id?: string) {
    const pathUrl = id ? `/catalogos/${entidad}/${encodeURIComponent(id)}` : `/catalogos/${entidad}`
    return this.request<{ ok: boolean; id?: string; error?: string }>(pathUrl, {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(payload),
    })
  }

  async desactivarCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', id: string) {
    return this.request<{ ok: boolean; error?: string }>(`/catalogos/${entidad}/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    })
  }

  async getConfigAlertasBodega() {
    return this.request<{ ok: boolean; alertasActivas: boolean; rolesDestino: string; destinatariosAlerta?: string }>('/bodega/config-alertas')
  }

  async guardarConfigAlertasBodega(payload: { alertasActivas: boolean; rolesDestino?: string; destinatariosAlerta?: string }) {
    return this.request<{ ok: boolean }>('/bodega/config-alertas', {
      method: 'POST',
      body: JSON.stringify(payload),
    })
  }

  // --- M5A: DETALLE, BITÁCORA Y SUBIDA REAL DE EVIDENCIAS ---
  async getTicketDetalle(ticketId: string) {
    return this.request<{ ok: boolean; ticket: any; asignaciones: any[]; cambios: any[] }>(
      `/tickets/${encodeURIComponent(ticketId)}`
    )
  }

  async getBitacoraDespacho(filtros: { limite?: number; evento?: string; desde?: string; hasta?: string } = {}) {
    const qs = new URLSearchParams()
    if (filtros.limite) qs.set('limite', String(filtros.limite))
    if (filtros.evento) qs.set('evento', filtros.evento)
    if (filtros.desde) qs.set('desde', filtros.desde)
    if (filtros.hasta) qs.set('hasta', filtros.hasta)
    const qStr = qs.toString()
    return this.request<{ ok: boolean; total: number; eventos: any[] }>(`/programacion/bitacora${qStr ? '?' + qStr : ''}`)
  }

  async subirEvidenciaTicket(ticketId: string, payload: { nombre: string; mime: string; base64: string }) {
    return this.request<{ ok: boolean; url: string; bytes: number; mime: string; evidencias_url?: string }>(
      `/tickets/${encodeURIComponent(ticketId)}/evidencias`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      }
    )
  }

  // --- M5D: PAGINACIÓN SERVIDOR Y MANTENIMIENTO BD ---
  private buildQuery(params: Record<string, string | number | boolean | undefined>): string {
    const qs = new URLSearchParams()
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') qs.set(k, String(v))
    }
    const str = qs.toString()
    return str ? `?${str}` : ''
  }

  async getTicketsPaginado(
    params: { page?: number; limit?: number; q?: string; estado?: string; prioridad?: string; tipo?: string; zona?: string; soloActivos?: boolean } = {}
  ) {
    const queryParams = {
      ...params,
      soloActivos: params.soloActivos ? '1' : undefined
    }
    return this.request<{
      ok: boolean
      items: any[]
      total: number
      page: number
      limit: number
      totalPages: number
      resumen: {
        total: number
        activos: number
        creadosProgramados: number
        pendienteReprogEspera: number
        auditarRevisor: number
        cerrados: number
        criticaAlta: number
        porEstado?: Record<string, number>
      }
    }>(`/tickets/paginado${this.buildQuery(queryParams)}`)
  }

  async getCatalogoPaginado(
    entidad: 'clientes' | 'escuelas' | 'infraestructura' | 'actividades' | 'materiales' | 'tecnicos' | 'usuarios',
    params: { page?: number; limit?: number; q?: string; zona?: string; activo?: string } = {}
  ) {
    return this.request<{ ok: boolean; entidad: string; items: any[]; total: number; page: number; limit: number; totalPages: number }>(
      `/catalogos/${encodeURIComponent(entidad)}/paginado${this.buildQuery(params)}`
    )
  }

  async getSaludBD() {
    return this.request<{
      ok: boolean
      fecha: string
      dbPath: string
      dbBytes: number
      walBytes: number
      shmBytes: number
      totalDbBytes: number
      quickCheck: string
      uploadsCount: number
      uploadsBytes: number
      tablas: Array<{ tabla: string; filas: number; historica: boolean }>
      elegiblesArchivado: { tickets: number; asignaciones: number; cambios: number; notificacionesPurgar: number }
    }>('/admin/salud-bd')
  }

  async ejecutarCierre7PM(dryRun = false) {
    return this.request<{
      ok: boolean
      dryRun: boolean
      hoyBogota: string
      elegibles: number
      procesados: number
      tickets: Array<{ ticket_id: string; fecha_programada: string; cliente_nombre?: string; tecnico_nombre?: string }>
    }>('/admin/cierre-7pm', {
      method: 'POST',
      body: JSON.stringify({ dryRun: Boolean(dryRun) }),
    })
  }

  async ejecutarArchivado(params: { dryRun?: boolean; diasLimite?: number; diasNotif?: number } = {}) {
    return this.request<{
      ok: boolean
      dryRun: boolean
      diasLimite: number
      diasNotif: number
      tickets: number
      asignaciones: number
      cambios: number
      cambiosFlota: number
      notificacionesPurgadas: number
    }>('/admin/archivar', {
      method: 'POST',
      body: JSON.stringify({
        dryRun: Boolean(params.dryRun),
        ...(params.diasLimite !== undefined ? { diasLimite: params.diasLimite } : {}),
        ...(params.diasNotif !== undefined ? { diasNotif: params.diasNotif } : {}),
      }),
    })
  }

  async compactarBD() {
    return this.request<{ ok: boolean; bytesAntes: number; bytesDespues: number; bytesLiberados: number; duracionMs: number }>(
      '/admin/compactar-bd',
      {
        method: 'POST',
        body: JSON.stringify({}),
      }
    )
  }
}
