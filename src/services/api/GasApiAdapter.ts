import type { ApiClient } from './ApiClient'
import type { Ticket, Tecnico, BodegaResumen, RadioRF } from '@/types'

declare const google: any

export class GasApiAdapter implements ApiClient {
  private callGas<T>(modulo: string, accion: string, payload: any = {}): Promise<T> {
    return new Promise((resolve, reject) => {
      if (typeof google === 'undefined' || !google.script || !google.script.run) {
        return reject(new Error('google.script.run no disponible en este entorno'))
      }

      google.script.run
        .withSuccessHandler((resJson: string) => {
          try {
            const data = JSON.parse(resJson)
            resolve(data)
          } catch (e) {
            resolve(resJson as any)
          }
        })
        .withFailureHandler((err: any) => {
          reject(new Error(err.message || String(err)))
        })
        .ejecutarApi(modulo, accion, JSON.stringify(payload))
    })
  }

  async getTickets(): Promise<Ticket[]> {
    const res = await this.callGas<any>('tickets', 'obtenerMesa')
    return Array.isArray(res) ? res : (Array.isArray(res?.tickets) ? res.tickets : [])
  }

  async crearTicket(payload: any): Promise<{ ok: boolean; ticket: Ticket; error?: string }> {
    return this.callGas<{ ok: boolean; ticket: Ticket; error?: string }>('tickets', 'crearTicket', payload)
  }

  async programarTicket(ticketId: string, tecnicoId: string, fecha: string): Promise<{ ok: boolean; error?: string }> {
    return this.callGas<{ ok: boolean; error?: string }>('tickets', 'programar', { ticketId, tecnicoId, fecha })
  }

  async cerrarTicket(ticketId: string, payload: { solucion?: string; puntos?: number } = {}): Promise<{ ok: boolean; error?: string }> {
    return this.callGas<{ ok: boolean; error?: string }>('tickets', 'cerrar', { ticketId, ...payload })
  }

  async rechazarTicket(ticketId: string, motivo: string): Promise<{ ok: boolean; error?: string }> {
    return this.callGas<{ ok: boolean; error?: string }>('tickets', 'rechazar', { ticketId, motivo })
  }

  async enviarAAuditar(ticketId: string, payload: { solucion?: string; procedimiento?: string } = {}): Promise<{ ok: boolean; error?: string }> {
    return this.callGas<{ ok: boolean; error?: string }>('tickets', 'auditar', { ticketId, ...payload })
  }

  async actualizarPrioridadLote(ticketIds: string[], prioridad: string): Promise<{ ok: boolean; actualizados?: number; error?: string }> {
    return this.callGas<{ ok: boolean; actualizados?: number; error?: string }>('tickets', 'actualizarPrioridadLote', { ticketIds, prioridad })
  }

  async getTecnicos(): Promise<Tecnico[]> {
    const res = await this.callGas<any>('catalogos', 'obtenerTecnicos')
    return Array.isArray(res) ? res : (Array.isArray(res?.tecnicos) ? res.tecnicos : [])
  }

  async getBodegaResumen(params: { fecha?: string; modo?: string; agrupacion?: string }): Promise<BodegaResumen> {
    return this.callGas<BodegaResumen>('bodega', 'obtenerResumen', params)
  }

  async guardarConfigBodega(config: { destinatariosAlerta: string; alertasActivas: boolean }): Promise<{ ok: boolean }> {
    return this.callGas<{ ok: boolean }>('bodega', 'guardarConfig', config)
  }

  // --- FRECUENCIAS RF ---
  async getTorresRF() {
    return this.callGas<{ ok: boolean; torres: any[] }>('frecuencias', 'obtenerTorres')
  }

  async crearTorreRF(datos: { nombre: string; municipio: string; tipo: string }) {
    return this.callGas<{ ok: boolean; nombre?: string; error?: string }>('frecuencias', 'crearNodoInfraestructuraRF', datos)
  }

  async getFrecuenciasEspectro(torreId?: string): Promise<{ torre: string; radios: RadioRF[]; kpis: any }> {
    return this.callGas<{ torre: string; radios: RadioRF[]; kpis: any }>('frecuencias', 'obtenerEspectro', { torreId })
  }

  async guardarFrecuenciaRF(datos: any) {
    return this.callGas<{ ok: boolean; radio_id?: string; mensaje?: string; error?: string }>('frecuencias', 'guardarFrecuenciaNodo', datos)
  }

  async toggleRadioRF(radioId: string) {
    return this.callGas<{ ok: boolean; nuevoEstado?: string; mensaje?: string; error?: string }>('frecuencias', 'cambiarEstadoRadioAP', { radioId })
  }

  async eliminarRadioRF(radioId: string) {
    return this.callGas<{ ok: boolean; error?: string }>('frecuencias', 'eliminarFrecuenciaNodo', { radioId })
  }

  // --- FLOTA & COMBUSTIBLE ---
  async getVehiculosFlota(): Promise<any[]> {
    const res = await this.callGas<any>('flota', 'obtenerVehiculos')
    return Array.isArray(res) ? res : (Array.isArray(res?.vehiculos) ? res.vehiculos : [])
  }

  async guardarVehiculoFlota(datos: any) {
    return this.callGas<{ ok: boolean; vehiculos?: any[]; error?: string }>('flota', 'guardarVehiculo', datos)
  }

  async darDeBajaVehiculoFlota(vehiculoId: string) {
    return this.callGas<{ ok: boolean; vehiculos?: any[]; error?: string }>('flota', 'darDeBajaVehiculo', { vehiculoId })
  }

  async registrarKmInicialFlota(datos: { vehiculo_id: string; fecha: string; km_inicial: number; observaciones?: string }) {
    return this.callGas<{ ok: boolean; vehiculos?: any[]; error?: string }>('flota', 'registrarKmInicial', datos)
  }

  async registrarKmFinalFlota(datos: { vehiculo_id: string; fecha: string; km_final: number; observaciones?: string }) {
    return this.callGas<{ ok: boolean; vehiculos?: any[]; error?: string }>('flota', 'registrarKmFinal', datos)
  }

  async registrarTanqueoFlota(datos: { vehiculo_id: string; fecha: string; valor_cop: number; galones?: number; observaciones?: string }) {
    return this.callGas<{ ok: boolean; vehiculos?: any[]; error?: string }>('flota', 'registrarTanqueada', datos)
  }

  async getHistorialVehiculoFlota(vehiculoId: string) {
    return this.callGas<{ ok: boolean; jornadas: any[]; tanqueadas: any[] }>('flota', 'obtenerHistorialVehiculo', { vehiculoId })
  }

  async eliminarJornadaFlota(jornadaId: string) {
    return this.callGas<{ ok: boolean; vehiculos?: any[] }>('flota', 'eliminarJornada', { jornadaId })
  }

  async eliminarTanqueadaFlota(tanqueadaId: string) {
    return this.callGas<{ ok: boolean; vehiculos?: any[] }>('flota', 'eliminarTanqueada', { tanqueadaId })
  }

  async getReporteGlobalFlota(desde: string, hasta: string) {
    return this.callGas<{ ok: boolean; desde: string; hasta: string; resumen: any; porVehiculo: any[] }>('flota', 'obtenerReporteGlobal', { desde, hasta })
  }

  // --- CATÁLOGOS, BODEGA DESPACHOS & BONIFICACIONES ---
  async getCatalogos() {
    return this.callGas<{ ok: boolean; catalogos: Record<string, any[]> }>('catalogos', 'obtenerTodos')
  }

  async crearCliente(payload: any): Promise<{ ok: boolean; cliente: any; error?: string }> {
    return this.callGas<{ ok: boolean; cliente: any; error?: string }>('catalogos', 'crearCliente', payload)
  }

  async getBodegaDespachos(params: { modo?: string; fechaInicio?: string; fechaFin?: string }): Promise<any> {
    return this.callGas<any>('bodega', 'listarDespachos', params)
  }

  async reportarFaltaMaterialBodega(payload: { ticketId: string; motivo: string }): Promise<{ exito?: boolean; ok?: boolean; error?: string }> {
    return this.callGas<{ exito?: boolean; ok?: boolean; error?: string }>('bodega', 'reportarFaltaMaterial', payload)
  }

  async getBonificaciones(params: { desde?: string; hasta?: string } = {}): Promise<{ ok: boolean; ranking: any[]; totalTecnicos?: number }> {
    const res = await this.callGas<any>('reportes', 'reportePuntosTecnicos', params)
    if (Array.isArray(res)) {
      return { ok: true, ranking: res, totalTecnicos: res.length }
    }
    return { ok: res?.ok !== false, ranking: Array.isArray(res?.ranking) ? res.ranking : [], totalTecnicos: res?.totalTecnicos }
  }
}
