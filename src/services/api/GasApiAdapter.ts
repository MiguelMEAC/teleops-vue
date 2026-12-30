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

  async editarJornadaFlota(
    jornadaId: string,
    datos: { fecha?: string; km_inicial?: number; km_final?: number | null; observaciones?: string }
  ) {
    return this.callGas<{ ok: boolean; jornada?: any; vehiculos?: any[]; error?: string }>(
      'flota',
      'editarJornada',
      { jornadaId, ...datos }
    )
  }

  async editarTanqueadaFlota(
    tanqueadaId: string,
    datos: { fecha?: string; km_odometro?: number | null; galones?: number; valor_total?: number; valor_cop?: number; estacion_servicio?: string; observaciones?: string }
  ) {
    return this.callGas<{ ok: boolean; tanqueada?: any; vehiculos?: any[]; error?: string }>(
      'flota',
      'editarTanqueada',
      { tanqueadaId, ...datos }
    )
  }

  async reasignarTecnicoVehiculoFlota(
    vehiculoId: string,
    datos: { tecnico_id: string; tecnico_nombre?: string; tecnico_secundario_id?: string; tecnico_secundario_nombre?: string }
  ) {
    return this.callGas<{ ok: boolean; vehiculo?: any; vehiculos?: any[]; error?: string }>(
      'flota',
      'reasignarTecnicoVehiculo',
      { vehiculoId, ...datos }
    )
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

  async getBonificaciones(params: { mes?: string; desde?: string; hasta?: string } = {}): Promise<{ ok: boolean; ranking: any[]; totalTecnicos?: number }> {
    const res = await this.callGas<any>('reportes', 'reportePuntosTecnicos', params)
    if (Array.isArray(res)) {
      return { ok: true, ranking: res, totalTecnicos: res.length }
    }
    return { ok: res?.ok !== false, ranking: Array.isArray(res?.ranking) ? res.ranking : [], totalTecnicos: res?.totalTecnicos }
  }

  // --- M2 & M3: PARIDAD CON ApiClient EN GAS ---
  async login(identificador: string, credencial?: string) {
    return this.callGas<{ ok: boolean; token?: string; usuario?: any; error?: string }>('auth', 'iniciarSesionUsuario', { identificador, credencial })
  }

  async solicitarOtp(email: string): Promise<{ ok: boolean; mensaje?: string; error?: string }> {
    return this.callGas<{ ok: boolean; mensaje?: string; error?: string }>('auth', 'solicitarOtpCorreo', { email })
  }

  async verificarOtp(email: string, codigo: string): Promise<{ ok: boolean; token?: string; usuario?: any; error?: string }> {
    return this.callGas<{ ok: boolean; token?: string; usuario?: any; error?: string }>('auth', 'verificarOtpCorreo', { email, codigo })
  }

  async getMe() {
    return this.callGas<{ ok: boolean; usuario?: any; error?: string }>('auth', 'obtenerBootstrapInicial', {})
  }

  async simularRol(rol: string | null) {
    return this.callGas<{ ok: boolean; token?: string; usuario?: any; error?: string }>('auth', 'simularRolAdmin', { rol })
  }

  async logout() {
    return { ok: true }
  }

  async editarTicket(ticketId: string, patch: { estado?: string; prioridad?: string; descripcion?: string }) {
    return this.callGas<{ ok: boolean; error?: string }>('tickets', 'editarTicket', { ticketId, ...patch })
  }

  async confirmarVisita(ticketId: string, observacion?: string) {
    return this.callGas<{ ok: boolean; error?: string }>('programacion', 'confirmarVisitaTicket', { ticketId, observacion })
  }

  async registrarNovedadVisita(ticketId: string, motivo: string) {
    return this.callGas<{ ok: boolean; error?: string }>('programacion', 'marcarNovedadVisitaTicket', { ticketId, motivo })
  }

  async posponerTicket(ticketId: string, payload: { estadoDestino?: 'POSPONER' | 'EN_ESPERA'; seAsistio?: boolean; motivoPendiente?: string; evidenciasUrl?: string }) {
    return this.callGas<{ ok: boolean; estado?: string; error?: string }>('programacion', 'posponerTicket', { ticketId, ...payload })
  }

  async marcarAuditar(ticketId: string, payload: { observacionCierre?: string; solucion?: string; procedimiento?: string; evidenciasUrl?: string } = {}) {
    return this.callGas<{ ok: boolean; estado?: string; error?: string }>('tickets', 'marcarComoAuditar', { ticketId, ...payload })
  }

  async aprobarTicket(ticketId: string, payload: { puntos?: number; feedback?: string } = {}) {
    return this.callGas<{ ok: boolean; estado?: string; puntos_otorgados?: number; error?: string }>('tickets', 'aprobarTicketJefe', { ticketId, ...payload })
  }

  async rechazarTicketDetallado(ticketId: string, payload: { tipoRechazo: 'DOCUMENTAL' | 'TERRENO'; motivo: string }) {
    return this.callGas<{ ok: boolean; estado?: string; error?: string }>('tickets', 'rechazarTicketJefe', { ticketId, ...payload })
  }

  async subsanarTicket(ticketId: string, payload: { observacion?: string; evidenciasUrl?: string }) {
    return this.callGas<{ ok: boolean; estado?: string; error?: string }>('tickets', 'subsanarEvidenciasTicket', { ticketId, ...payload })
  }

  async cancelarTicket(ticketId: string, motivo: string) {
    return this.callGas<{ ok: boolean; estado?: string; puntos_otorgados?: number; error?: string }>('tickets', 'cancelarTicketAdmin', { ticketId, motivo })
  }

  async getNotificaciones() {
    return this.callGas<{ ok: boolean; rol?: string; notificaciones: any[]; config?: any[] }>('notificaciones', 'obtenerNotificacionesInApp', {})
  }

  async getAuditoria(limite = 100) {
    return this.callGas<{ ok: boolean; total: number; registros: any[] }>('auditoria', 'auditoria', { limite })
  }

  async getBonificacionesDetalle(tecnicoId: string, params: { mes?: string; desde?: string; hasta?: string } = {}) {
    return this.callGas<{ ok: boolean; tecnicoId: string; tecnicoNombre: string; totalTickets: number; totalPuntos: number; items: any[] }>('reportes', 'detalleLiquidacionTecnico', { tecnicoId, ...params })
  }

  async getCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', params: { q?: string; activo?: string; limite?: number } = {}) {
    return this.callGas<{ ok: boolean; entidad: string; total: number; items: any[] }>('catalogos', 'listarEntidadAdminPaginado', { entidad, ...params })
  }

  async guardarCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', payload: any, id?: string) {
    return this.callGas<{ ok: boolean; id?: string; error?: string }>('catalogos', 'guardarEntidadAdmin', { entidad, id, payload })
  }

  async desactivarCatalogoEntidad(entidad: 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'clientes', id: string) {
    return this.callGas<{ ok: boolean; error?: string }>('catalogos', 'desactivarEntidadAdmin', { entidad, id })
  }

  async getConfigAlertasBodega() {
    return this.callGas<{ ok: boolean; alertasActivas: boolean; rolesDestino: string; destinatariosAlerta?: string }>('bodega', 'obtenerConfigNotificacionesBodega', {})
  }

  async guardarConfigAlertasBodega(payload: { alertasActivas: boolean; rolesDestino?: string; destinatariosAlerta?: string }) {
    return this.callGas<{ ok: boolean }>('bodega', 'guardarConfigNotificacionesBodega', payload)
  }

  // --- M5A: PARIDAD EN GAS ---
  async getTicketDetalle(ticketId: string) {
    return this.callGas<{ ok: boolean; ticket: any; asignaciones: any[]; cambios: any[] }>('tickets', 'detalleTicket', { ticketId })
  }

  async getBitacoraDespacho(filtros: { limite?: number; evento?: string; desde?: string; hasta?: string } = {}) {
    return this.callGas<{ ok: boolean; total: number; eventos: any[] }>('programacion', 'listarProgramacion', filtros)
  }

  async subirEvidenciaTicket(ticketId: string, payload: { nombre: string; mime: string; base64: string }) {
    return this.callGas<{ ok: boolean; url: string; bytes: number; mime: string; evidencias_url?: string }>('tickets', 'subsanarEvidenciasTicket', { ticketId, evidencias: [payload] })
  }

  // --- M5D: PARIDAD EN GAS ---
  async getTicketsPaginado(
    params: { page?: number; limit?: number; q?: string; estado?: string; prioridad?: string; tipo?: string; zona?: string; soloActivos?: boolean } = {}
  ) {
    return this.callGas<{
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
    }>('tickets', 'listarTicketsPaginado', params)
  }

  async getCatalogoPaginado(
    entidad: 'clientes' | 'escuelas' | 'infraestructura' | 'actividades' | 'materiales' | 'tecnicos' | 'usuarios',
    params: { page?: number; limit?: number; q?: string; zona?: string; activo?: string } = {}
  ) {
    return this.callGas<{ ok: boolean; entidad: string; items: any[]; total: number; page: number; limit: number; totalPages: number }>(
      'catalogos',
      'listarEntidadAdminPaginado',
      { entidad, ...params }
    )
  }

  async getSaludBD() {
    return this.callGas<{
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
    }>('admin', 'diagnosticarSaludBD', {})
  }

  async ejecutarCierre7PM(dryRun = false): Promise<{
    ok: boolean
    dryRun: boolean
    hoyBogota: string
    elegibles: number
    procesados: number
    tickets: Array<{ ticket_id: string; fecha_programada: string; cliente_nombre?: string; tecnico_nombre?: string }>
  }> {
    void dryRun
    throw new Error('Cierre 7 PM no disponible como RPC público en GAS (se ejecuta por trigger programado).')
  }

  async ejecutarArchivado(params: { dryRun?: boolean; diasLimite?: number; diasNotif?: number } = {}) {
    return this.callGas<{
      ok: boolean
      dryRun: boolean
      diasLimite: number
      diasNotif: number
      tickets: number
      asignaciones: number
      cambios: number
      cambiosFlota: number
      notificacionesPurgadas: number
    }>('admin', 'archivarTicketsHistoricos', params)
  }

  async compactarBD() {
    return this.callGas<{ ok: boolean; bytesAntes: number; bytesDespues: number; bytesLiberados: number; duracionMs: number }>(
      'admin',
      'compactarHojasBD',
      {}
    )
  }
}
