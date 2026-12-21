import type { Ticket, Tecnico, BodegaResumen, RadioRF } from '@/types'

export interface ApiClient {
  // Tickets
  getTickets(): Promise<Ticket[]>
  crearTicket(payload: any): Promise<{ ok: boolean; ticket: Ticket; error?: string }>
  programarTicket(ticketId: string, tecnicoId: string, fecha: string): Promise<{ ok: boolean; error?: string }>
  cerrarTicket(ticketId: string, payload?: { solucion?: string; puntos?: number }): Promise<{ ok: boolean; error?: string }>
  rechazarTicket(ticketId: string, motivo: string): Promise<{ ok: boolean; error?: string }>
  enviarAAuditar(ticketId: string, payload?: { solucion?: string; procedimiento?: string }): Promise<{ ok: boolean; error?: string }>
  actualizarPrioridadLote(ticketIds: string[], prioridad: string): Promise<{ ok: boolean; actualizados?: number; error?: string }>
  
  // Tecnicos
  getTecnicos(): Promise<Tecnico[]>
  
  // Bodega
  getBodegaResumen(params: { fecha?: string; modo?: string; agrupacion?: string }): Promise<BodegaResumen>
  guardarConfigBodega(config: { destinatariosAlerta: string; alertasActivas: boolean }): Promise<{ ok: boolean }>
  
  // Frecuencias RF
  getTorresRF(): Promise<{ ok: boolean; torres: Array<{ nodo_id: string; nombre: string; municipio: string; tipo: string; total_radios: number; colisiones_rojo?: number; advertencias_naranja?: number }> }>
  crearTorreRF(datos: { nombre: string; municipio: string; tipo: string }): Promise<{ ok: boolean; nombre?: string; error?: string }>
  getFrecuenciasEspectro(torreId?: string): Promise<{ torre: string; radios: RadioRF[]; kpis: any }>
  guardarFrecuenciaRF(datos: {
    frecuencia_id?: string
    nodo_nombre: string
    ap_nombre: string
    canal_mhz: number
    frecuencia_mhz: number
    referencia_equipo?: string
    activo?: string
  }): Promise<{ ok: boolean; radio_id?: string; mensaje?: string; error?: string }>
  toggleRadioRF(radioId: string): Promise<{ ok: boolean; nuevoEstado?: string; mensaje?: string; error?: string }>
  eliminarRadioRF(radioId: string): Promise<{ ok: boolean; error?: string }>
  
  // Flota & Combustible
  getVehiculosFlota(): Promise<any[]>
  guardarVehiculoFlota(datos: any): Promise<{ ok: boolean; vehiculos?: any[]; error?: string }>
  darDeBajaVehiculoFlota(vehiculoId: string): Promise<{ ok: boolean; vehiculos?: any[]; error?: string }>
  registrarKmInicialFlota(datos: { vehiculo_id: string; fecha: string; km_inicial: number; observaciones?: string }): Promise<{ ok: boolean; vehiculos?: any[]; error?: string }>
  registrarKmFinalFlota(datos: { vehiculo_id: string; fecha: string; km_final: number; observaciones?: string }): Promise<{ ok: boolean; vehiculos?: any[]; error?: string }>
  registrarTanqueoFlota(datos: { vehiculo_id: string; fecha: string; valor_cop: number; galones?: number; observaciones?: string }): Promise<{ ok: boolean; vehiculos?: any[]; error?: string }>
  getHistorialVehiculoFlota(vehiculoId: string): Promise<{ ok: boolean; jornadas: any[]; tanqueadas: any[] }>
  eliminarJornadaFlota(jornadaId: string): Promise<{ ok: boolean; vehiculos?: any[] }>
  eliminarTanqueadaFlota(tanqueadaId: string): Promise<{ ok: boolean; vehiculos?: any[] }>
  getReporteGlobalFlota(desde: string, hasta: string): Promise<{ ok: boolean; desde: string; hasta: string; resumen: any; porVehiculo: any[] }>

  // Catálogos Maestros & Reportes
  getCatalogos(): Promise<{ ok: boolean; catalogos: Record<string, any[]> }>
  crearCliente(payload: any): Promise<{ ok: boolean; cliente: any; error?: string }>
  getBodegaDespachos(params: { modo?: string; fechaInicio?: string; fechaFin?: string }): Promise<any>
  reportarFaltaMaterialBodega(payload: { ticketId: string; motivo: string }): Promise<{ exito?: boolean; ok?: boolean; error?: string }>
  getBonificaciones(params?: { desde?: string; hasta?: string }): Promise<{ ok: boolean; ranking: any[]; totalTecnicos?: number }>
}
