export type RolUsuario = 
  | 'ADMIN' 
  | 'JEFE_SOPORTE' 
  | 'JEFE_NOC' 
  | 'PROGRAMACION' 
  | 'SOPORTE' 
  | 'NOC' 
  | 'TECNICO' 
  | 'BODEGA'

export interface UsuarioActivo {
  id: string
  nombre: string
  rol: RolUsuario
  email?: string
}

export type ModuloId = 
  | 'tickets' 
  | 'programacion' 
  | 'smarthub' 
  | 'auditoria' 
  | 'bodega' 
  | 'frecuencias' 
  | 'flota' 
  | 'catalogos'
  | 'bonificaciones'

export interface Ticket {
  ticket_id: string
  numero_ticket: string
  cliente_id?: string
  cliente_nombre: string
  tipo_servicio: 'CLIENTE' | 'ESCUELA' | 'INFRA' | 'INTERNO'
  actividad: string
  estado: 'Creado' | 'Programado' | 'En Ruta' | 'Pendiente' | 'Auditar' | 'Cerrado'
  prioridad: 'Baja' | 'Media' | 'Alta' | 'Crítica'
  zona: string
  direccion?: string
  telefono?: string
  coordenadas?: { lat: number; lng: number }
  tecnico_id?: string
  tecnico_nombre?: string
  fecha_creacion: string
  fecha_programada?: string
  hora_programada?: string
  sla_dias?: number
  puntos: number
  motivo_falla?: string
  observacion?: string
  diagnostico?: string
  procedimiento?: string
  solucion?: string
  evidencias_urls?: string[]
}

export interface Tecnico {
  tecnico_id: string
  nombre: string
  cuadrilla: string
  telefono: string
  rol: string
  activo: boolean
}

export interface MaterialBodega {
  material_id: string
  codigo_item: string
  nombre: string
  categoria: string
  stock_actual: number
  unidad: string
  stock_minimo?: number
}

export interface BodegaResumen {
  fechaFiltro: string
  modoVista: 'hoy' | 'manana' | 'rango'
  agrupacion: 'tecnico' | 'ticket'
  kpis: {
    ticketsProgramados: number
    tecnicosConDespacho: number
    totalUnidadesMaterial: number
  }
  porTecnico: Array<{
    tecnicoId: string
    tecnicoNombre: string
    cuadrilla: string
    totalMateriales: number
    ticketsCount: number
    items: Array<{
      codigo: string
      nombre: string
      unidad: string
      cantidadRequerida: number
      stockDisponible: number
    }>
  }>
  porTicket: Array<{
    ticketId: string
    numeroTicket: string
    cliente: string
    tecnicoNombre: string
    items: Array<{
      codigo: string
      nombre: string
      unidad: string
      cantidadRequerida: number
    }>
  }>
}

export interface RadioRF {
  id?: string
  radio_id?: string
  frecuencia_id?: string
  nodo_id?: string
  nodo_nombre?: string
  ap_ptp_nombre?: string
  ap_nombre?: string
  frecuencia_mhz: number
  ancho_mhz?: number
  canal_mhz?: number
  banda_unii?: string
  tecnologia?: string
  azimuth?: number
  activo?: string
  esta_activo?: boolean
  ini_mhz?: number
  fin_mhz?: number
  nivel_alerta?: 'ROJO' | 'NARANJA' | 'VERDE' | 'APAGADO'
  estado_colision?: 'Limpio' | 'Colisión Crítica' | 'Colisión Leve'
  colisiones?: Array<{
    ap_objetivo?: string
    ap_nombre?: string
    frecuencia_objetivo?: number
    canal_objetivo?: number
    solapamiento_mhz?: number
    delta_frecuencia_mhz?: number
    severidad: 'ROJO' | 'NARANJA' | 'CRITICA' | 'LEVE'
    tipo?: string
  }>
}

export interface VehiculoFlota {
  vehiculo_id: string
  placa: string
  marca_modelo: string
  tipo: 'Camioneta' | 'Moto'
  odometro_actual: number
  ultimo_conductor: string
  estado: 'Operativo' | 'En Taller' | 'Inactivo'
  rendimiento_promedio_kpg: number
}
