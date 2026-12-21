import type { ApiClient } from './ApiClient'
import type { Ticket, Tecnico, BodegaResumen, RadioRF } from '@/types'

const BASE_URL = 'http://localhost:3001/api'

export class LocalApiAdapter implements ApiClient {
  private async request<T>(endpoint: string, options?: RequestInit): Promise<T> {
    const res = await fetch(`${BASE_URL}${endpoint}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(options?.headers || {}),
      },
    })
    if (!res.ok) {
      const err = await res.json().catch(() => ({ error: res.statusText }))
      throw new Error(err.error || `Error ${res.status}: ${res.statusText}`)
    }
    return res.json()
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

  async getBonificaciones(params: { desde?: string; hasta?: string } = {}): Promise<{ ok: boolean; ranking: any[]; totalTecnicos?: number }> {
    const qs = new URLSearchParams()
    if (params.desde) qs.set('desde', params.desde)
    if (params.hasta) qs.set('hasta', params.hasta)
    const qStr = qs.toString()
    return this.request<{ ok: boolean; ranking: any[]; totalTecnicos?: number }>(`/bonificaciones${qStr ? '?' + qStr : ''}`)
  }
}
