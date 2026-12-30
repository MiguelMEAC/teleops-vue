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
    ip_antena?: string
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
  editarJornadaFlota(
    jornadaId: string,
    datos: { fecha?: string; km_inicial?: number; km_final?: number | null; observaciones?: string }
  ): Promise<{ ok: boolean; jornada?: any; vehiculos?: any[]; error?: string }>
  editarTanqueadaFlota(
    tanqueadaId: string,
    datos: { fecha?: string; km_odometro?: number | null; galones?: number; valor_total?: number; valor_cop?: number; estacion_servicio?: string; observaciones?: string }
  ): Promise<{ ok: boolean; tanqueada?: any; vehiculos?: any[]; error?: string }>
  reasignarTecnicoVehiculoFlota(
    vehiculoId: string,
    datos: { tecnico_id: string; tecnico_nombre?: string; tecnico_secundario_id?: string; tecnico_secundario_nombre?: string }
  ): Promise<{ ok: boolean; vehiculo?: any; vehiculos?: any[]; error?: string }>
  getReporteGlobalFlota(desde: string, hasta: string): Promise<{ ok: boolean; desde: string; hasta: string; resumen: any; porVehiculo: any[] }>

  // Catálogos Maestros & Reportes
  getCatalogos(): Promise<{ ok: boolean; catalogos: Record<string, any[]> }>
  crearCliente(payload: any): Promise<{ ok: boolean; cliente: any; error?: string }>
  getBodegaDespachos(params: { modo?: string; fechaInicio?: string; fechaFin?: string }): Promise<any>
  reportarFaltaMaterialBodega(payload: { ticketId: string; motivo: string }): Promise<{ exito?: boolean; ok?: boolean; error?: string }>
  getBonificaciones(params?: { mes?: string; desde?: string; hasta?: string }): Promise<{ ok: boolean; ranking: any[]; totalTecnicos?: number }>

  // M2 & M3: Auth, Workflow 11 Estados, Notificaciones, Auditoría, Bonificaciones Detalle y Catálogos v2
  login(identificador: string, credencial?: string): Promise<{ ok: boolean; token?: string; usuario?: any; error?: string }>
  solicitarOtp(email: string): Promise<{ ok: boolean; mensaje?: string; error?: string }>
  verificarOtp(email: string, codigo: string): Promise<{ ok: boolean; token?: string; usuario?: any; error?: string }>
  getMe(): Promise<{ ok: boolean; usuario?: any; error?: string }>
  simularRol(rol: string | null): Promise<{ ok: boolean; token?: string; usuario?: any; error?: string }>
  logout(): Promise<{ ok: boolean }>
  editarTicket(ticketId: string, patch: { estado?: string; prioridad?: string; descripcion?: string }): Promise<{ ok: boolean; error?: string }>
  confirmarVisita(ticketId: string, observacion?: string): Promise<{ ok: boolean; error?: string }>
  registrarNovedadVisita(ticketId: string, motivo: string): Promise<{ ok: boolean; error?: string }>
  posponerTicket(ticketId: string, payload: { estadoDestino?: 'POSPONER' | 'EN_ESPERA'; seAsistio?: boolean; motivoPendiente?: string; evidenciasUrl?: string }): Promise<{ ok: boolean; estado?: string; error?: string }>
  marcarAuditar(ticketId: string, payload?: { observacionCierre?: string; solucion?: string; procedimiento?: string; evidenciasUrl?: string }): Promise<{ ok: boolean; estado?: string; error?: string }>
  aprobarTicket(ticketId: string, payload?: { puntos?: number; feedback?: string }): Promise<{ ok: boolean; estado?: string; puntos_otorgados?: number; error?: string }>
  rechazarTicketDetallado(ticketId: string, payload: { tipoRechazo: 'DOCUMENTAL' | 'TERRENO'; motivo: string }): Promise<{ ok: boolean; estado?: string; error?: string }>
  subsanarTicket(ticketId: string, payload: { observacion?: string; evidenciasUrl?: string }): Promise<{ ok: boolean; estado?: string; error?: string }>
  cancelarTicket(ticketId: string, motivo: string): Promise<{ ok: boolean; estado?: string; puntos_otorgados?: number; error?: string }>
  getNotificaciones(): Promise<{ ok: boolean; rol?: string; notificaciones: any[]; config?: any[] }>
  getAuditoria(limite?: number): Promise<{ ok: boolean; total: number; registros: any[] }>
  getBonificacionesDetalle(tecnicoId: string, params?: { mes?: string; desde?: string; hasta?: string }): Promise<{ ok: boolean; tecnicoId: string; tecnicoNombre: string; totalTickets: number; totalPuntos: number; items: any[] }>
  getCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', params?: { q?: string; activo?: string; limite?: number }): Promise<{ ok: boolean; entidad: string; total: number; items: any[] }>
  guardarCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', payload: any, id?: string): Promise<{ ok: boolean; id?: string; error?: string }>
  desactivarCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', id: string): Promise<{ ok: boolean; error?: string }>
  getConfigAlertasBodega(): Promise<{ ok: boolean; alertasActivas: boolean; rolesDestino: string; destinatariosAlerta?: string }>
  guardarConfigAlertasBodega(payload: { alertasActivas: boolean; rolesDestino?: string; destinatariosAlerta?: string }): Promise<{ ok: boolean }>

  // M5A: Detalle completo, Bitácora global y Subida real de evidencias
  getTicketDetalle(ticketId: string): Promise<{ ok: boolean; ticket: any; asignaciones: any[]; cambios: any[] }>
  getBitacoraDespacho(filtros?: { limite?: number; evento?: string; desde?: string; hasta?: string }): Promise<{ ok: boolean; total: number; eventos: any[] }>
  subirEvidenciaTicket(ticketId: string, payload: { nombre: string; mime: string; base64: string }): Promise<{ ok: boolean; url: string; bytes: number; mime: string; evidencias_url?: string }>

  // M5D: Paginación servidor y Mantenimiento BD
  getTicketsPaginado(params?: { page?: number; limit?: number; q?: string; estado?: string; prioridad?: string; tipo?: string; zona?: string; soloActivos?: boolean }): Promise<{ ok: boolean; items: any[]; total: number; page: number; limit: number; totalPages: number; resumen: { total: number; activos: number; creadosProgramados: number; pendienteReprogEspera: number; auditarRevisor: number; cerrados: number; criticaAlta: number; porEstado?: Record<string, number> } }>
  getCatalogoPaginado(entidad: 'clientes' | 'escuelas' | 'infraestructura' | 'actividades' | 'materiales' | 'tecnicos' | 'usuarios', params?: { page?: number; limit?: number; q?: string; zona?: string; activo?: string }): Promise<{ ok: boolean; entidad: string; items: any[]; total: number; page: number; limit: number; totalPages: number }>
  getSaludBD(): Promise<{ ok: boolean; fecha: string; dbPath: string; dbBytes: number; walBytes: number; shmBytes: number; totalDbBytes: number; quickCheck: string; uploadsCount: number; uploadsBytes: number; tablas: Array<{ tabla: string; filas: number; historica: boolean }>; elegiblesArchivado: { tickets: number; asignaciones: number; cambios: number; notificacionesPurgar: number } }>
  ejecutarCierre7PM(dryRun?: boolean): Promise<{ ok: boolean; dryRun: boolean; hoyBogota: string; elegibles: number; procesados: number; tickets: Array<{ ticket_id: string; fecha_programada: string; cliente_nombre?: string; tecnico_nombre?: string }> }>
  ejecutarArchivado(params?: { dryRun?: boolean; diasLimite?: number; diasNotif?: number }): Promise<{ ok: boolean; dryRun: boolean; diasLimite: number; diasNotif: number; tickets: number; asignaciones: number; cambios: number; cambiosFlota: number; notificacionesPurgadas: number }>
  compactarBD(): Promise<{ ok: boolean; bytesAntes: number; bytesDespues: number; bytesLiberados: number; duracionMs: number }>
}
