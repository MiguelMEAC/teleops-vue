export type TipoTicket = 'entidad' | 'interno'
export type DominioEntidad = 'escuela' | 'cliente' | 'infraestructura'
export type ModoOperacion = 'operativo' | 'retiro'
export type PrioridadNivel = 'baja' | 'media' | 'alta' | 'critica'

export interface EntidadItem {
  id: string
  dominio: DominioEntidad
  nombre: string
  muni: string
  coords: string
  tel: string
  contacto: string
  estado: 'online' | 'degraded' | 'offline'
}

export interface ActividadCatalogo {
  id: string
  nombre: string
  nombreOficial?: string
  pts: number
  tipo: string
  causaDefault?: string
}

export interface CausaItem {
  id: string
  dominio: DominioEntidad
  modo: ModoOperacion
  tag: string
  tagColor: string
  label: string
  hint: string
}

export interface MaterialRef {
  materialId?: string
  familia: string
  variante: string
  cantidad: number
  shortLabel?: string
}

export interface FamiliaEquipo {
  familia: string
  unidad: string
  variantes: string[]
}

export interface EquipoRetiro {
  item: string
  serial: string
  estado: 'bueno' | 'danado'
  desc: string
}

export const DB_ENTIDADES_DESTACADAS: EntidadItem[] = [
  { id: 'ESC-0837', dominio: 'escuela', nombre: 'I.E. Técnico Agropecuario San Isidro', muni: 'EL CARMEN DE CHUCURI', coords: '7.3421, -73.2844', tel: '+57 312 458 9201', contacto: 'Rector Pedro Gómez', estado: 'online' },
  { id: 'ESC-1290', dominio: 'escuela', nombre: 'Escuela Rural Mixta Caño Tigre', muni: 'Yondó', coords: '7.0811, -74.1205', tel: '+57 310 994 1120', contacto: 'Profa. Carmen Ruiz', estado: 'online' },
  { id: 'ESC-0451', dominio: 'escuela', nombre: 'Colegio Integrado Rafael Uribe', muni: 'Sabana de Torres', coords: '7.3910, -73.4981', tel: '+57 314 200 8871', contacto: 'Coord. Hernán Ortiz', estado: 'degraded' },
  { id: 'ESC-0899', dominio: 'escuela', nombre: 'Escuela Rural El Diamante', muni: 'Rionegro', coords: '7.2812, -73.1819', tel: '+57 311 502 9911', contacto: 'Docente Manuel Plata', estado: 'offline' },

  { id: 'CLI-1049', dominio: 'cliente', nombre: 'Hacienda Palma Real / PalmaTech SAS', muni: 'Puerto Wilches', coords: '7.3501, -73.9012', tel: '+57 318 443 1928', contacto: 'Ing. Mauricio Duarte', estado: 'online' },
  { id: 'CLI-2201', dominio: 'cliente', nombre: 'Agroinsumos del Magdalena', muni: 'Barrancabermeja', coords: '7.0653, -73.8547', tel: '+57 301 228 9012', contacto: 'Dra. Liliana Vega', estado: 'online' },
  { id: 'CLI-3104', dominio: 'cliente', nombre: 'Transportes y Carga Santander SAS', muni: 'Girón', coords: '7.0722, -73.1698', tel: '+57 316 881 2001', contacto: 'Logística Carlos Rueda', estado: 'online' },

  { id: 'NOD-0012', dominio: 'infraestructura', nombre: 'Nodo Repetidora Cerro La Paz', muni: 'San Vicente de Chucurí', coords: '7.1990, -73.4110', tel: '+57 315 889 0012', contacto: 'Torrero Wilmer Solano', estado: 'online' },
  { id: 'NOD-0005', dominio: 'infraestructura', nombre: 'Estación Base Pop Santander Central', muni: 'Bucaramanga', coords: '7.1193, -73.1227', tel: '+57 315 700 1199', contacto: 'NOC Central OCA TICS', estado: 'online' }
]

const NOMBRES_CORTOS_BD: Record<string, string> = {
  'MANTENIMIENTO CORRECTIVO ESCUELA': 'Correctivo Rural',
  'MANTENIMIENTO CORRECTIVO ESCUELA URBANA': 'Correctivo Urbano',
  'MANTENIMIENTO PREVENTIVO ESCUELA': 'Preventivo',
  'INSTALACION ESCUELA': 'Instalación',
  'TRASLADO ESCUELA': 'Traslado',
  'DESINSTALAR ESCUELA': 'Desinstalación',
  'MATENIMIENTO CORRECTIVO CLIENTE': 'Correctivo Radio',
  'MANTENIMIENTO CORRECTIVO CLIENTE': 'Correctivo Radio',
  'MANTENIMIENTO CORRECTIVO CLIENTE FIBRA OPTICA': 'Correctivo Fibra',
  'MANTENIMIENTO PREVENTIVO CLIENTE': 'Preventivo Radio',
  'MANTENIMIENTO PREVENTIVO CLIENTE FIBRA OPTICA': 'Preventivo Fibra',
  'INSTALACION CLIENTE RADIO': 'Instalación Radio',
  'INSTALACION CLIENTE FIBRA OPTICA': 'Instalación Fibra',
  'INSTALACION CLIENTES RADIO REFERIDO': 'Instalación Referido',
  'INSTALACION CLIENTE CORPORATIVO': 'Instalación Corp.',
  'TRASLADO CLIENTE RADIO': 'Traslado Radio',
  'TRASLADO CLIENTE FIBRA': 'Traslado Fibra',
  'TRASLADO CLIENTE CORPORATIVO': 'Traslado Corp.',
  'DESINSTALACION CLIENTE RADIO': 'Retiro Radio',
  'DESINSTALACION CLIENTE FIBRA': 'Retiro Fibra',
  'DESINSTALACION CLIENTE CORPORATIVO': 'Retiro Corp.',
  'DESINSTALAR FIBRA TRONCAL': 'Retiro Troncal',
  'MATENIMIENTO CORRECTIVO INFRAESTRUCTURA': 'Correctivo Nodo',
  'MANTENIMIENTO CORRECTIVO INFRAESTRUCTURA': 'Correctivo Nodo',
  'MANTENIMIENTO PREVENTIVO INFRAESTRUCTURA': 'Preventivo Nodo',
  'INSTALACION INFRAESTRUCTURA': 'Instalación Nodo',
  'INSTALACION FIBRA TRONCAL': 'Fibra Troncal',
  'DESINSTALACION INFRAESTRUCTURA': 'Desmonte Nodo',
  'CITA MEDICA': 'Cita Médica',
  'MANTENIMIENTO DE VEHICULO (MOTO / CARRO)': 'Mant. Vehículo',
  'LOGISTICA Y ENVIO / RECOGIDA DE ENCOMIENDAS': 'Encomiendas',
  'DILIGENCIAS ADMINISTRATIVAS / CORRESPONSAL BANCARIO': 'Diligencia Admin.',
  'ESTUDIO DE FACTIBILIDAD / VIABILIDAD TECNICA EN SITIO': 'Viabilidad Sitio'
}

export function sintetizarNombreActividadDB(nombreRaw: string): string {
  const clean = String(nombreRaw || '').replace(/\s+/g, ' ').trim()
  const upper = clean.toUpperCase()
  if (NOMBRES_CORTOS_BD[upper]) return NOMBRES_CORTOS_BD[upper]

  const sinParen = clean.replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim()
  const palabrasRaw = sinParen.split(' ').filter(Boolean)
  const sinSufijo = palabrasRaw.length >= 3
    ? sinParen.replace(/\s+(?:(?:DE|EN|PARA)\s+)?(?:ESCUELAS?|CLIENTES?|INFRAESTRUCTURA)\s*$/i, '').trim()
    : sinParen
  const compacto = (sinSufijo || clean).replace(/^MAT?ENIMIENTO\b/i, 'Mant.')
  const titulo = compacto
    .split(' ')
    .filter(Boolean)
    .slice(0, 4)
    .map(w => (w === 'Mant.' ? 'Mant.' : w.charAt(0).toUpperCase() + w.slice(1).toLowerCase()))
    .join(' ')

  return titulo.length > 30 ? titulo.slice(0, 29).trim() + '…' : (titulo || clean.slice(0, 30))
}

export const ACTIVIDADES_INTERNO: ActividadCatalogo[] = [
  { id: 'ACT-0027', nombre: 'Cita Médica', nombreOficial: 'CITA MEDICA', pts: 0.0, tipo: 'Interno' },
  { id: 'ACT-0029', nombre: 'Mant. Vehículo', nombreOficial: 'MANTENIMIENTO DE VEHICULO (MOTO / CARRO)', pts: 0.0, tipo: 'Interno' },
  { id: 'ACT-0030', nombre: 'Encomiendas', nombreOficial: 'LOGISTICA Y ENVIO / RECOGIDA DE ENCOMIENDAS', pts: 0.0, tipo: 'Interno' },
  { id: 'ACT-0031', nombre: 'Diligencia Admin.', nombreOficial: 'DILIGENCIAS ADMINISTRATIVAS / CORRESPONSAL BANCARIO', pts: 0.0, tipo: 'Interno' },
  { id: 'ACT-0032', nombre: 'Viabilidad Sitio', nombreOficial: 'ESTUDIO DE FACTIBILIDAD / VIABILIDAD TECNICA EN SITIO', pts: 0.0, tipo: 'Interno' }
]

export const ACTIVIDADES_CATALOGO: Record<DominioEntidad, Record<ModoOperacion, ActividadCatalogo[]>> = {
  escuela: {
    operativo: [
      { id: 'ACT-0004', nombre: 'Correctivo Rural', nombreOficial: 'MANTENIMIENTO CORRECTIVO ESCUELA', pts: 1.0, tipo: 'Correctivo', causaDefault: 'esc_falla_electrica' },
      { id: 'ACT-0005', nombre: 'Correctivo Urbano', nombreOficial: 'MANTENIMIENTO CORRECTIVO ESCUELA URBANA', pts: 0.5, tipo: 'Correctivo', causaDefault: 'esc_zona_wifi_cambium' },
      { id: 'ACT-0001', nombre: 'Preventivo', nombreOficial: 'MANTENIMIENTO PREVENTIVO ESCUELA', pts: 1.0, tipo: 'Preventivo', causaDefault: 'esc_interventoria_afiches' },
      { id: 'ACT-0014', nombre: 'Instalación', nombreOficial: 'INSTALACION ESCUELA', pts: 1.0, tipo: 'Instalación', causaDefault: 'esc_instalacion_sede' },
      { id: 'ACT-0021', nombre: 'Traslado', nombreOficial: 'TRASLADO ESCUELA', pts: 1.0, tipo: 'Traslado', causaDefault: 'esc_traslado_obras' }
    ],
    retiro: [
      { id: 'ACT-0016', nombre: 'Desinstalación', nombreOficial: 'DESINSTALAR ESCUELA', pts: 1.0, tipo: 'Retiro', causaDefault: 'ret_esc_mintic' }
    ]
  },
  cliente: {
    operativo: [
      { id: 'ACT-0006', nombre: 'Correctivo Radio', nombreOficial: 'MATENIMIENTO CORRECTIVO CLIENTE', pts: 0.5, tipo: 'Correctivo', causaDefault: 'cli_sin_servicio_poe' },
      { id: 'ACT-0007', nombre: 'Correctivo Fibra', nombreOficial: 'MANTENIMIENTO CORRECTIVO CLIENTE FIBRA OPTICA', pts: 0.0, tipo: 'Correctivo', causaDefault: 'cli_fibra_drop' },
      { id: 'ACT-0003', nombre: 'Preventivo Radio', nombreOficial: 'MANTENIMIENTO PREVENTIVO CLIENTE', pts: 0.5, tipo: 'Preventivo', causaDefault: 'cli_senial_poda' },
      { id: 'ACT-0008', nombre: 'Preventivo Fibra', nombreOficial: 'MANTENIMIENTO PREVENTIVO CLIENTE FIBRA OPTICA', pts: 0.0, tipo: 'Preventivo', causaDefault: 'cli_fibra_drop' },
      { id: 'ACT-0011', nombre: 'Instalación Radio', nombreOficial: 'INSTALACION CLIENTE RADIO', pts: 0.5, tipo: 'Instalación', causaDefault: 'cli_instalacion_radio' },
      { id: 'ACT-0010', nombre: 'Instalación Fibra', nombreOficial: 'INSTALACION CLIENTE FIBRA OPTICA', pts: 1.0, tipo: 'Instalación', causaDefault: 'cli_fibra_drop' },
      { id: 'ACT-0012', nombre: 'Instalación Referido', nombreOficial: 'INSTALACION CLIENTES RADIO REFERIDO', pts: 0.0, tipo: 'Instalación', causaDefault: 'cli_instalacion_radio' },
      { id: 'ACT-0013', nombre: 'Instalación Corp.', nombreOficial: 'INSTALACION CLIENTE CORPORATIVO', pts: 0.5, tipo: 'Instalación', causaDefault: 'cli_upgrade_plan' },
      { id: 'ACT-0023', nombre: 'Traslado Radio', nombreOficial: 'TRASLADO CLIENTE RADIO', pts: 0.5, tipo: 'Traslado', causaDefault: 'cli_traslado_mudanza' },
      { id: 'ACT-0022', nombre: 'Traslado Fibra', nombreOficial: 'TRASLADO CLIENTE FIBRA', pts: 1.0, tipo: 'Traslado', causaDefault: 'cli_fibra_drop' },
      { id: 'ACT-0024', nombre: 'Traslado Corp.', nombreOficial: 'TRASLADO CLIENTE CORPORATIVO', pts: 0.5, tipo: 'Traslado', causaDefault: 'cli_traslado_mudanza' }
    ],
    retiro: [
      { id: 'ACT-0018', nombre: 'Retiro Radio', nombreOficial: 'DESINSTALACION CLIENTE RADIO', pts: 0.5, tipo: 'Retiro', causaDefault: 'ret_cli_cancelacion' },
      { id: 'ACT-0017', nombre: 'Retiro Fibra', nombreOficial: 'DESINSTALACION CLIENTE FIBRA', pts: 0.0, tipo: 'Retiro', causaDefault: 'ret_cli_cancelacion' },
      { id: 'ACT-0019', nombre: 'Retiro Corp.', nombreOficial: 'DESINSTALACION CLIENTE CORPORATIVO', pts: 0.5, tipo: 'Retiro', causaDefault: 'ret_cli_cancelacion' },
      { id: 'ACT-0026', nombre: 'Retiro Troncal', nombreOficial: 'DESINSTALAR FIBRA TRONCAL', pts: 0.0, tipo: 'Retiro', causaDefault: 'ret_cli_mora' }
    ]
  },
  infraestructura: {
    operativo: [
      { id: 'ACT-0009', nombre: 'Correctivo Nodo', nombreOficial: 'MATENIMIENTO CORRECTIVO INFRAESTRUCTURA', pts: 2.0, tipo: 'Correctivo', causaDefault: 'inf_nodo_caido_tormenta' },
      { id: 'ACT-0002', nombre: 'Preventivo Nodo', nombreOficial: 'MANTENIMIENTO PREVENTIVO INFRAESTRUCTURA', pts: 1.0, tipo: 'Preventivo', causaDefault: 'inf_preventivo_plagas' },
      { id: 'ACT-0015', nombre: 'Instalación Nodo', nombreOficial: 'INSTALACION INFRAESTRUCTURA', pts: 1.0, tipo: 'Instalación', causaDefault: 'inf_independizacion_ap' },
      { id: 'ACT-0025', nombre: 'Fibra Troncal', nombreOficial: 'INSTALACION FIBRA TRONCAL', pts: 0.0, tipo: 'Fibra Óptica', causaDefault: 'inf_radio_sin_lan' }
    ],
    retiro: [
      { id: 'ACT-0020', nombre: 'Desmonte Nodo', nombreOficial: 'DESINSTALACION INFRAESTRUCTURA', pts: 1.0, tipo: 'Retiro', causaDefault: 'ret_inf_rebote' }
    ]
  }
}

export const CAUSAS_LIST: CausaItem[] = [
  // ESCUELAS — OPERATIVO (Nombres sintetizados max 2 palabras)
  { id: 'esc_falla_electrica', dominio: 'escuela', modo: 'operativo', tag: 'PWR', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Falla Eléctrica', hint: 'Sede alarmada, PoE quemado o descarga eléctrica' },
  { id: 'esc_zona_wifi_cambium', dominio: 'escuela', modo: 'operativo', tag: 'WIFI', tagColor: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Zona Cambium', hint: 'Cambium E510 sin LAN, flapeando o sin red WiFi' },
  { id: 'esc_mikrotik_corto', dominio: 'escuela', modo: 'operativo', tag: 'HW', tagColor: 'bg-orange-100 text-orange-800 border-orange-200', label: 'MikroTik Dañada', hint: 'Puertos en corto, bloqueada o quemada' },
  { id: 'esc_senial_poda', dominio: 'escuela', modo: 'operativo', tag: 'RF', tagColor: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Alineación / Poda', hint: 'Niveles -75 a -91 dBm, obstrucción o desalineamiento' },
  { id: 'esc_antena_sin_lan', dominio: 'escuela', modo: 'operativo', tag: 'LAN', tagColor: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Sin LAN / UTP', hint: 'Negociando a 10 Mbps, cable trozado o RJ45 sulfatado' },
  { id: 'esc_instalacion_sede', dominio: 'escuela', modo: 'operativo', tag: 'NEW', tagColor: 'bg-teal-100 text-teal-800 border-teal-200', label: 'Instalación Sede', hint: 'Montaje completo de sede nueva o reinstalación' },
  { id: 'esc_upgrade_gigabit', dominio: 'escuela', modo: 'operativo', tag: 'GIGA', tagColor: 'bg-sky-100 text-sky-800 border-sky-200', label: 'Upgrade Gigabit', hint: 'Migración a 100M/150M con MikroTik L41G y Ruijie' },
  { id: 'esc_traslado_obras', dominio: 'escuela', modo: 'operativo', tag: 'MOV', tagColor: 'bg-orange-100 text-orange-800 border-orange-200', label: 'Traslado Obras', hint: 'Remodelación, Sentencia T-547, goteras o techo' },
  { id: 'esc_interventoria_afiches', dominio: 'escuela', modo: 'operativo', tag: 'AUD', tagColor: 'bg-pink-100 text-pink-800 border-pink-200', label: 'Afiches / Visita', hint: 'Señalización, stickers de inventario y Colibrí' },
  { id: 'esc_falla_starlink', dominio: 'escuela', modo: 'operativo', tag: 'SAT', tagColor: 'bg-cyan-100 text-cyan-900 border-cyan-300 font-bold', label: 'Starlink', hint: 'Equipo Starlink apagado, sin señal o soporte' },

  // CLIENTES — OPERATIVO (Nombres sintetizados)
  { id: 'cli_sin_servicio_poe', dominio: 'cliente', modo: 'operativo', tag: 'PWR', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Sin Servicio / PoE', hint: 'Cliente alarmado o PoE 24V averiado' },
  { id: 'cli_router_danado', dominio: 'cliente', modo: 'operativo', tag: 'WIFI', tagColor: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Router Dañado', hint: 'Navigator o TP-Link desconfigurado o quemado' },
  { id: 'cli_senial_poda', dominio: 'cliente', modo: 'operativo', tag: 'RF', tagColor: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Alineación / Poda', hint: 'Antena desalineada o árboles obstruyendo enlace' },
  { id: 'cli_cable_sin_lan', dominio: 'cliente', modo: 'operativo', tag: 'LAN', tagColor: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Cable / RJ45', hint: 'UTP roto por guadaña o RJ45 sulfatado' },
  { id: 'cli_instalacion_radio', dominio: 'cliente', modo: 'operativo', tag: 'NEW', tagColor: 'bg-teal-100 text-teal-800 border-teal-200', label: 'Instalación Radio', hint: 'Alta residencial rural con PowerBeam/LiteBeam + Navigator' },
  { id: 'cli_fibra_drop', dominio: 'cliente', modo: 'operativo', tag: 'FO', tagColor: 'bg-sky-100 text-sky-800 border-sky-200', label: 'Fibra Drop', hint: 'Acometida fibra drop, fusión o soporte ONT' },
  { id: 'cli_traslado_mudanza', dominio: 'cliente', modo: 'operativo', tag: 'MOV', tagColor: 'bg-orange-100 text-orange-800 border-orange-200', label: 'Traslado / WiFi', hint: 'Cambio de domicilio o extensión WiFi interna' },
  { id: 'cli_upgrade_plan', dominio: 'cliente', modo: 'operativo', tag: 'MIG', tagColor: 'bg-sky-100 text-sky-800 border-sky-200', label: 'Upgrade Plan', hint: 'Actualización de antena o velocidad contratada' },

  // INFRAESTRUCTURA — OPERATIVO (Nombres sintetizados)
  { id: 'inf_sistema_solar_sfv', dominio: 'infraestructura', modo: 'operativo', tag: 'SFV', tagColor: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Sistema Solar', hint: 'Baterías 24V descargadas o controlador EPEVER' },
  { id: 'inf_nodo_caido_tormenta', dominio: 'infraestructura', modo: 'operativo', tag: 'NOC', tagColor: 'bg-red-100 text-red-800 border-red-200', label: 'Nodo Caído', hint: 'Pérdida de gestión de torre o daño por tormenta' },
  { id: 'inf_mikrotik_switch_torre', dominio: 'infraestructura', modo: 'operativo', tag: 'HW', tagColor: 'bg-orange-100 text-orange-800 border-orange-200', label: 'Equipo Quemado', hint: 'RB960PGS, L009, CRS328 o radio en corto' },
  { id: 'inf_alineacion_ptp', dominio: 'infraestructura', modo: 'operativo', tag: 'RF', tagColor: 'bg-emerald-100 text-emerald-800 border-emerald-200', label: 'Alineación PTP', hint: 'Platos de alta ganancia movidos o poda troncal' },
  { id: 'inf_radio_sin_lan', dominio: 'infraestructura', modo: 'operativo', tag: 'LAN', tagColor: 'bg-rose-100 text-rose-800 border-rose-200', label: 'Sin LAN / 10M', hint: 'Cuello de botella LAN o pigtail RF defectuoso' },
  { id: 'inf_independizacion_ap', dominio: 'infraestructura', modo: 'operativo', tag: 'PTP', tagColor: 'bg-cyan-100 text-cyan-800 border-cyan-200', label: 'Nuevo AP / PTP', hint: 'Independización de AP o enlace dedicado Mimosa/Plato' },
  { id: 'inf_preventivo_plagas', dominio: 'infraestructura', modo: 'operativo', tag: 'MNT', tagColor: 'bg-stone-100 text-stone-800 border-stone-200', label: 'Plagas / Torre', hint: 'Hormigas, avispas, templetes flojos o pintura' },

  // RETIROS POR ENTIDAD
  { id: 'ret_esc_mintic', dominio: 'escuela', modo: 'retiro', tag: 'RET', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Retiro MINTIC', hint: 'Fin de contrato o migración a MINTIC / 1228' },
  { id: 'ret_esc_parcial', dominio: 'escuela', modo: 'retiro', tag: 'RET', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Retiro Parcial', hint: 'Recuperación puntual de Cambium o AP liberado' },
  { id: 'ret_cli_cancelacion', dominio: 'cliente', modo: 'retiro', tag: 'RET', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Cancelación', hint: 'Titular solicita retiro definitivo del servicio' },
  { id: 'ret_cli_mora', dominio: 'cliente', modo: 'retiro', tag: 'RET', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Retiro Mora', hint: 'Recuperación de antena CPE, router y PoE por mora' },
  { id: 'ret_inf_rebote', dominio: 'infraestructura', modo: 'retiro', tag: 'RET', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Desmonte Rebote', hint: 'Desmonte completo de rebote o salto sin sedes' },
  { id: 'ret_inf_sectorial', dominio: 'infraestructura', modo: 'retiro', tag: 'RET', tagColor: 'bg-amber-100 text-amber-800 border-amber-200', label: 'Retiro Sectorial', hint: 'Retiro de AP sin clientes o sectorial fuera de servicio' }
]

export const FAMILIAS_EQUIPOS: FamiliaEquipo[] = [
  {
    familia: 'Starlink',
    unidad: 'UND',
    variantes: ['STARLINK PLATO', 'STARLINK ROUTER', 'STARLINK ADAPTADOR']
  },
  {
    familia: 'MikroTik',
    unidad: 'UND',
    variantes: ['ROUTER MICROTIK 941 2ND', 'ROUTER MICROTIK L41G', 'ROUTER 960 PGS', 'MikroTik HEX 750']
  },
  {
    familia: 'WiFi Institucional',
    unidad: 'UND',
    variantes: ['CAMBIUM E510', 'RUIJIE 2260', 'RUIJIE 2200', 'RUIJIE RG-AP820-L(V3)']
  },
  {
    familia: 'Antena CPE / WISP',
    unidad: 'UND',
    variantes: ['POWERBEAM 5AC 400', 'POWERBEAM 5AC + PLATO', 'LITEBEAM 5AC GEN 2', 'POWERBEAM M5 400', 'LITEBEAM  M5 23']
  },
  {
    familia: 'Radio Troncal',
    unidad: 'UND',
    variantes: ['MIMOSA  C5C', 'MIMOSA C5X', 'Mimosa B5c', 'ROCKET 5AC LITE', 'ROCKET 5AC PRISM GEN2', 'PLATO 30DBI Ubiquiti', 'PLATO 34DBI', 'PICO PROTECTOR MIMOSA C5c', 'PICOPROTECTOR', 'JUMPER N-SMA']
  },
  {
    familia: 'Routers Residenciales',
    unidad: 'UND',
    variantes: ['ROUTER NAVIGATOR R15', 'router tenda n- 300', 'ONT HUAWEI']
  },
  {
    familia: 'PoE & Energía',
    unidad: 'UND',
    variantes: ['POE ACTIVO  24-05A', 'POE ACTIVO 24-1A', 'POE CAMBIUM', 'POE 56V RUIJIE', 'POE PASIVO 1 GBPS', 'POE  56V', 'ESTABILIZADOR PROPC1000']
  },
  {
    familia: 'Cableado & Red',
    unidad: 'MTS',
    variantes: ['CABLE UTP CAT 6', 'RJ45 BLINDADO', 'PATCHCORD CAT 6 1,5M', 'PATCHCORD CAT 6 3M', 'CANALETA 20x12', 'CORAZA AMERICANA 1/2']
  },
  {
    familia: 'Herrajes & Montaje',
    unidad: 'UND',
    variantes: ['BRAZOS EN C', 'BRAZOS EN L', 'CINTA BANDIT 3/8', 'HEBILLA BANDIT 3/8', 'CINTA AUTOFUNDENTE', 'CINTA AISLANTE NEGRO', 'AMARRES PLASTICOS 30CM', 'CHAZOS PLASTICOS CON TORNILLO 5/16', 'GABINETE ESCUELA']
  },
  {
    familia: 'Fibra Óptica',
    unidad: 'MTS',
    variantes: ['cable drop Fibra Óptica 2 Hilos', 'Cable Drop Fibra Óptica 4 Hilos', 'CAJA ROSETA TERMINAL FTTH', 'PATCHCORD FIBRA SC/AP LC/UPS', 'MODULO SFP MONOMODO MIKROTIK S-3553LC20D']
  },
  {
    familia: 'Sistema Solar SFV',
    unidad: 'UND',
    variantes: ['BATERIA LITIO 24V 100A', 'BATERIA LITIO  24V/200Ah', 'BATERIA  GEL 100AH', 'CONTROLADOR MPPT 40A', 'CONTROLADOR MPPT 30A', 'PANEL SOLAR 300W MONO', 'CABLE SOLAR ROJO #4 MM', 'BREAKER 250V 40A']
  },
  {
    familia: 'Señalización & Torre',
    unidad: 'UND',
    variantes: ['AFICHES NUEVO PROYECTO INTER Y EXTER', 'Naftalina Pepas', 'VENENO', 'GUAYA 1/4 GAVANIZADA']
  }
]

// Material específico de la BD real (MAT-XXXX) según diagnóstico por entidad
export const SUGERENCIAS_MAP: Record<string, MaterialRef[]> = {
  // --- ESCUELAS ---
  esc_falla_electrica: [
    { materialId: 'MAT-0037', familia: 'MikroTik', variante: 'ROUTER MICROTIK 941 2ND', cantidad: 1, shortLabel: 'MikroTik RB941' },
    { materialId: 'MAT-0006', familia: 'PoE & Energía', variante: 'POE ACTIVO  24-05A', cantidad: 1, shortLabel: 'PoE 24V' },
    { materialId: 'MAT-0048', familia: 'PoE & Energía', variante: 'POE CAMBIUM', cantidad: 1, shortLabel: 'PoE Cambium' },
    { materialId: 'MAT-0400', familia: 'PoE & Energía', variante: 'ESTABILIZADOR PROPC1000', cantidad: 1, shortLabel: 'Estabilizador' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 60, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 6, shortLabel: 'RJ45' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 2, shortLabel: 'Patchcord' }
  ],
  esc_zona_wifi_cambium: [
    { materialId: 'MAT-0047', familia: 'WiFi Institucional', variante: 'CAMBIUM E510', cantidad: 1, shortLabel: 'Cambium E510' },
    { materialId: 'MAT-0048', familia: 'PoE & Energía', variante: 'POE CAMBIUM', cantidad: 1, shortLabel: 'PoE Cambium' },
    { materialId: 'MAT-0037', familia: 'MikroTik', variante: 'ROUTER MICROTIK 941 2ND', cantidad: 1, shortLabel: 'MikroTik RB941' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 25, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 2, shortLabel: 'Patchcord' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 4, shortLabel: 'RJ45' }
  ],
  esc_mikrotik_corto: [
    { materialId: 'MAT-0037', familia: 'MikroTik', variante: 'ROUTER MICROTIK 941 2ND', cantidad: 1, shortLabel: 'MikroTik RB941' },
    { materialId: 'MAT-0006', familia: 'PoE & Energía', variante: 'POE ACTIVO  24-05A', cantidad: 1, shortLabel: 'PoE 24V' },
    { materialId: 'MAT-0400', familia: 'PoE & Energía', variante: 'ESTABILIZADOR PROPC1000', cantidad: 1, shortLabel: 'Estabilizador' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 2, shortLabel: 'Patchcord' }
  ],
  esc_senial_poda: [
    { materialId: 'MAT-0004', familia: 'Antena CPE / WISP', variante: 'POWERBEAM 5AC 400', cantidad: 1, shortLabel: 'PowerBeam 5AC' },
    { materialId: 'MAT-0097', familia: 'Herrajes & Montaje', variante: 'CINTA BANDIT 3/8', cantidad: 2, shortLabel: 'Band-It' },
    { materialId: 'MAT-0098', familia: 'Herrajes & Montaje', variante: 'HEBILLA BANDIT 3/8', cantidad: 2, shortLabel: 'Hebillas' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 30, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 4, shortLabel: 'RJ45' }
  ],
  esc_antena_sin_lan: [
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 40, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 6, shortLabel: 'RJ45' },
    { materialId: 'MAT-0006', familia: 'PoE & Energía', variante: 'POE ACTIVO  24-05A', cantidad: 1, shortLabel: 'PoE 24V' },
    { materialId: 'MAT-0004', familia: 'Antena CPE / WISP', variante: 'POWERBEAM 5AC 400', cantidad: 1, shortLabel: 'PowerBeam 5AC' }
  ],
  esc_instalacion_sede: [
    { materialId: 'MAT-0274', familia: 'Antena CPE / WISP', variante: 'POWERBEAM 5AC + PLATO', cantidad: 1, shortLabel: 'PowerBeam + Plato' },
    { materialId: 'MAT-0006', familia: 'PoE & Energía', variante: 'POE ACTIVO  24-05A', cantidad: 1, shortLabel: 'PoE 24V' },
    { materialId: 'MAT-0037', familia: 'MikroTik', variante: 'ROUTER MICROTIK 941 2ND', cantidad: 1, shortLabel: 'MikroTik RB941' },
    { materialId: 'MAT-0047', familia: 'WiFi Institucional', variante: 'CAMBIUM E510', cantidad: 1, shortLabel: 'Cambium E510' },
    { materialId: 'MAT-0400', familia: 'PoE & Energía', variante: 'ESTABILIZADOR PROPC1000', cantidad: 1, shortLabel: 'Estabilizador' },
    { materialId: 'MAT-0393', familia: 'Herrajes & Montaje', variante: 'GABINETE ESCUELA', cantidad: 1, shortLabel: 'Gabinete' },
    { materialId: 'MAT-0084', familia: 'Herrajes & Montaje', variante: 'BRAZOS EN C', cantidad: 1, shortLabel: 'Brazo en C' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 100, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 3, shortLabel: 'Patchcord' },
    { materialId: 'MAT-0517', familia: 'Señalización & Torre', variante: 'AFICHES NUEVO PROYECTO INTER Y EXTER', cantidad: 1, shortLabel: 'Afiches' }
  ],
  esc_upgrade_gigabit: [
    { materialId: 'MAT-0073', familia: 'MikroTik', variante: 'ROUTER MICROTIK L41G', cantidad: 1, shortLabel: 'MikroTik L41G' },
    { materialId: 'MAT-0069', familia: 'WiFi Institucional', variante: 'RUIJIE 2260', cantidad: 1, shortLabel: 'Ruijie 2260G' },
    { materialId: 'MAT-0004', familia: 'Antena CPE / WISP', variante: 'POWERBEAM 5AC 400', cantidad: 1, shortLabel: 'PowerBeam 5AC' },
    { materialId: 'MAT-0071', familia: 'PoE & Energía', variante: 'POE 56V RUIJIE', cantidad: 1, shortLabel: 'PoE Ruijie' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 30, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 3, shortLabel: 'Patchcord' },
    { materialId: 'MAT-0517', familia: 'Señalización & Torre', variante: 'AFICHES NUEVO PROYECTO INTER Y EXTER', cantidad: 1, shortLabel: 'Afiches' }
  ],
  esc_traslado_obras: [
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 80, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 6, shortLabel: 'RJ45' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 2, shortLabel: 'Patchcord' },
    { materialId: 'MAT-0084', familia: 'Herrajes & Montaje', variante: 'BRAZOS EN C', cantidad: 1, shortLabel: 'Brazo en C' },
    { materialId: 'MAT-0101', familia: 'Cableado & Red', variante: 'CANALETA 20x12', cantidad: 2, shortLabel: 'Canaleta' },
    { materialId: 'MAT-0081', familia: 'Herrajes & Montaje', variante: 'CHAZOS PLASTICOS CON TORNILLO 5/16', cantidad: 6, shortLabel: 'Chazos' }
  ],
  esc_interventoria_afiches: [
    { materialId: 'MAT-0517', familia: 'Señalización & Torre', variante: 'AFICHES NUEVO PROYECTO INTER Y EXTER', cantidad: 1, shortLabel: 'Afiches' },
    { materialId: 'MAT-0081', familia: 'Herrajes & Montaje', variante: 'CHAZOS PLASTICOS CON TORNILLO 5/16', cantidad: 4, shortLabel: 'Chazos' },
    { materialId: 'MAT-0101', familia: 'Cableado & Red', variante: 'CANALETA 20x12', cantidad: 1, shortLabel: 'Canaleta' }
  ],
  esc_falla_starlink: [
    { materialId: 'MAT-0062', familia: 'Starlink', variante: 'STARLINK PLATO', cantidad: 1, shortLabel: 'Starlink Plato' },
    { materialId: 'MAT-0063', familia: 'Starlink', variante: 'STARLINK ROUTER', cantidad: 1, shortLabel: 'Starlink Router' },
    { materialId: 'MAT-0064', familia: 'Starlink', variante: 'STARLINK ADAPTADOR', cantidad: 1, shortLabel: 'Adaptador SLK' },
    { materialId: 'MAT-0037', familia: 'MikroTik', variante: 'ROUTER MICROTIK 941 2ND', cantidad: 1, shortLabel: 'MikroTik RB941' },
    { materialId: 'MAT-0400', familia: 'PoE & Energía', variante: 'ESTABILIZADOR PROPC1000', cantidad: 1, shortLabel: 'Estabilizador' }
  ],

  // --- CLIENTES ---
  cli_sin_servicio_poe: [
    { materialId: 'MAT-0006', familia: 'PoE & Energía', variante: 'POE ACTIVO  24-05A', cantidad: 1, shortLabel: 'PoE 24V' },
    { materialId: 'MAT-0522', familia: 'Routers Residenciales', variante: 'ROUTER NAVIGATOR R15', cantidad: 1, shortLabel: 'Router Navigator' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 30, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 4, shortLabel: 'RJ45' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 1, shortLabel: 'Patchcord' }
  ],
  cli_router_danado: [
    { materialId: 'MAT-0522', familia: 'Routers Residenciales', variante: 'ROUTER NAVIGATOR R15', cantidad: 1, shortLabel: 'Router Navigator' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 1, shortLabel: 'Patchcord' }
  ],
  cli_senial_poda: [
    { materialId: 'MAT-0002', familia: 'Antena CPE / WISP', variante: 'LITEBEAM 5AC GEN 2', cantidad: 1, shortLabel: 'LiteBeam 5AC' },
    { materialId: 'MAT-0084', familia: 'Herrajes & Montaje', variante: 'BRAZOS EN C', cantidad: 1, shortLabel: 'Brazo en C' },
    { materialId: 'MAT-0097', familia: 'Herrajes & Montaje', variante: 'CINTA BANDIT 3/8', cantidad: 2, shortLabel: 'Band-It' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 25, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 4, shortLabel: 'RJ45' }
  ],
  cli_cable_sin_lan: [
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 40, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 4, shortLabel: 'RJ45' },
    { materialId: 'MAT-0006', familia: 'PoE & Energía', variante: 'POE ACTIVO  24-05A', cantidad: 1, shortLabel: 'PoE 24V' },
    { materialId: 'MAT-0001', familia: 'Antena CPE / WISP', variante: 'LITEBEAM  M5 23', cantidad: 1, shortLabel: 'LiteBeam M5' }
  ],
  cli_instalacion_radio: [
    { materialId: 'MAT-0001', familia: 'Antena CPE / WISP', variante: 'LITEBEAM  M5 23', cantidad: 1, shortLabel: 'LiteBeam M5' },
    { materialId: 'MAT-0006', familia: 'PoE & Energía', variante: 'POE ACTIVO  24-05A', cantidad: 1, shortLabel: 'PoE 24V' },
    { materialId: 'MAT-0522', familia: 'Routers Residenciales', variante: 'ROUTER NAVIGATOR R15', cantidad: 1, shortLabel: 'Router Navigator' },
    { materialId: 'MAT-0084', familia: 'Herrajes & Montaje', variante: 'BRAZOS EN C', cantidad: 1, shortLabel: 'Brazo en C' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 80, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 1, shortLabel: 'Patchcord' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 4, shortLabel: 'RJ45' },
    { materialId: 'MAT-0080', familia: 'Herrajes & Montaje', variante: 'AMARRES PLASTICOS 30CM', cantidad: 10, shortLabel: 'Amarres' }
  ],
  cli_fibra_drop: [
    { materialId: 'MAT-0423', familia: 'Fibra Óptica', variante: 'cable drop Fibra Óptica 2 Hilos', cantidad: 80, shortLabel: 'Drop 2 Hilos' },
    { materialId: 'MAT-0492', familia: 'Routers Residenciales', variante: 'ONT HUAWEI', cantidad: 1, shortLabel: 'ONT Huawei' },
    { materialId: 'MAT-0424', familia: 'Fibra Óptica', variante: 'CAJA ROSETA TERMINAL FTTH', cantidad: 1, shortLabel: 'Roseta FTTH' },
    { materialId: 'MAT-0421', familia: 'Fibra Óptica', variante: 'PATCHCORD FIBRA SC/AP LC/UPS', cantidad: 1, shortLabel: 'Patchcord FO' }
  ],
  cli_traslado_mudanza: [
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 60, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 6, shortLabel: 'RJ45' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 1, shortLabel: 'Patchcord' },
    { materialId: 'MAT-0084', familia: 'Herrajes & Montaje', variante: 'BRAZOS EN C', cantidad: 1, shortLabel: 'Brazo en C' },
    { materialId: 'MAT-0522', familia: 'Routers Residenciales', variante: 'ROUTER NAVIGATOR R15', cantidad: 1, shortLabel: 'Router Navigator' }
  ],
  cli_upgrade_plan: [
    { materialId: 'MAT-0002', familia: 'Antena CPE / WISP', variante: 'LITEBEAM 5AC GEN 2', cantidad: 1, shortLabel: 'LiteBeam 5AC' },
    { materialId: 'MAT-0522', familia: 'Routers Residenciales', variante: 'ROUTER NAVIGATOR R15', cantidad: 1, shortLabel: 'Router Navigator' }
  ],

  // --- INFRAESTRUCTURA ---
  inf_sistema_solar_sfv: [
    { materialId: 'MAT-0050', familia: 'Sistema Solar SFV', variante: 'BATERIA LITIO 24V 100A', cantidad: 1, shortLabel: 'Batería 24V' },
    { materialId: 'MAT-0055', familia: 'Sistema Solar SFV', variante: 'CONTROLADOR MPPT 40A', cantidad: 1, shortLabel: 'Controlador MPPT' },
    { materialId: 'MAT-0061', familia: 'Sistema Solar SFV', variante: 'PANEL SOLAR 300W MONO', cantidad: 1, shortLabel: 'Panel 300W' },
    { materialId: 'MAT-0204', familia: 'Sistema Solar SFV', variante: 'CABLE SOLAR ROJO #4 MM', cantidad: 10, shortLabel: 'Cable Solar #4' },
    { materialId: 'MAT-0153', familia: 'Sistema Solar SFV', variante: 'BREAKER 250V 40A', cantidad: 1, shortLabel: 'Breaker 40A' }
  ],
  inf_nodo_caido_tormenta: [
    { materialId: 'MAT-0039', familia: 'MikroTik', variante: 'ROUTER 960 PGS', cantidad: 1, shortLabel: 'MikroTik 960PGS' },
    { materialId: 'MAT-0179', familia: 'PoE & Energía', variante: 'POE PASIVO 1 GBPS', cantidad: 1, shortLabel: 'PoE Pasivo Giga' },
    { materialId: 'MAT-0042', familia: 'Radio Troncal', variante: 'MIMOSA  C5C', cantidad: 1, shortLabel: 'Mimosa C5c' },
    { materialId: 'MAT-0386', familia: 'Radio Troncal', variante: 'PICO PROTECTOR MIMOSA C5c', cantidad: 1, shortLabel: 'Pico Protector' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 40, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 6, shortLabel: 'RJ45' }
  ],
  inf_mikrotik_switch_torre: [
    { materialId: 'MAT-0039', familia: 'MikroTik', variante: 'ROUTER 960 PGS', cantidad: 1, shortLabel: 'MikroTik 960PGS' },
    { materialId: 'MAT-0179', familia: 'PoE & Energía', variante: 'POE PASIVO 1 GBPS', cantidad: 1, shortLabel: 'PoE Pasivo Giga' },
    { materialId: 'MAT-0093', familia: 'Cableado & Red', variante: 'PATCHCORD CAT 6 1,5M', cantidad: 2, shortLabel: 'Patchcord' }
  ],
  inf_alineacion_ptp: [
    { materialId: 'MAT-0018', familia: 'Radio Troncal', variante: 'PLATO 30DBI Ubiquiti', cantidad: 1, shortLabel: 'Plato 30 dBi' },
    { materialId: 'MAT-0042', familia: 'Radio Troncal', variante: 'MIMOSA  C5C', cantidad: 1, shortLabel: 'Mimosa C5c' },
    { materialId: 'MAT-0155', familia: 'Radio Troncal', variante: 'JUMPER N-SMA', cantidad: 2, shortLabel: 'Jumper RF' },
    { materialId: 'MAT-0103', familia: 'Herrajes & Montaje', variante: 'CINTA AUTOFUNDENTE', cantidad: 1, shortLabel: 'Autofundente' },
    { materialId: 'MAT-0097', familia: 'Herrajes & Montaje', variante: 'CINTA BANDIT 3/8', cantidad: 2, shortLabel: 'Band-It' }
  ],
  inf_radio_sin_lan: [
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 60, shortLabel: 'UTP Cat6' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 6, shortLabel: 'RJ45' },
    { materialId: 'MAT-0074', familia: 'Radio Troncal', variante: 'PICOPROTECTOR', cantidad: 1, shortLabel: 'Picoprotector' },
    { materialId: 'MAT-0179', familia: 'PoE & Energía', variante: 'POE PASIVO 1 GBPS', cantidad: 1, shortLabel: 'PoE Pasivo Giga' }
  ],
  inf_independizacion_ap: [
    { materialId: 'MAT-0042', familia: 'Radio Troncal', variante: 'MIMOSA  C5C', cantidad: 1, shortLabel: 'Mimosa C5c' },
    { materialId: 'MAT-0019', familia: 'Radio Troncal', variante: 'PLATO 34DBI', cantidad: 1, shortLabel: 'Plato 34 dBi' },
    { materialId: 'MAT-0386', familia: 'Radio Troncal', variante: 'PICO PROTECTOR MIMOSA C5c', cantidad: 1, shortLabel: 'Pico Protector' },
    { materialId: 'MAT-0179', familia: 'PoE & Energía', variante: 'POE PASIVO 1 GBPS', cantidad: 1, shortLabel: 'PoE Pasivo Giga' },
    { materialId: 'MAT-0039', familia: 'MikroTik', variante: 'ROUTER 960 PGS', cantidad: 1, shortLabel: 'MikroTik 960PGS' },
    { materialId: 'MAT-0088', familia: 'Cableado & Red', variante: 'CABLE UTP CAT 6', cantidad: 60, shortLabel: 'UTP Cat6' }
  ],
  inf_preventivo_plagas: [
    { materialId: 'MAT-0322', familia: 'Señalización & Torre', variante: 'VENENO', cantidad: 1, shortLabel: 'Veneno Plagas' },
    { materialId: 'MAT-0315', familia: 'Señalización & Torre', variante: 'Naftalina Pepas', cantidad: 1, shortLabel: 'Naftalina' },
    { materialId: 'MAT-0103', familia: 'Herrajes & Montaje', variante: 'CINTA AUTOFUNDENTE', cantidad: 1, shortLabel: 'Autofundente' },
    { materialId: 'MAT-0090', familia: 'Cableado & Red', variante: 'RJ45 BLINDADO', cantidad: 4, shortLabel: 'RJ45' },
    { materialId: 'MAT-0215', familia: 'Señalización & Torre', variante: 'GUAYA 1/4 GAVANIZADA', cantidad: 10, shortLabel: 'Guaya 1/4' }
  ]
}

export const EQUIPOS_RETIRO_TEMPLATE: Record<DominioEntidad, EquipoRetiro[]> = {
  escuela: [
    { item: 'Cambium E510 (Zona WiFi)', serial: 'CAM-E510-3321', estado: 'bueno', desc: 'Desmontado con soporte' },
    { item: 'Gabinete Metálico', serial: 'GAB-MET-0837', estado: 'bueno', desc: 'Retirado con llaves' },
    { item: 'Inyector PoE', serial: 'POE-24V-4421', estado: 'bueno', desc: 'Con cable de poder' },
    { item: 'AP Ruijie Gigabit', serial: 'RUI-2260-1180', estado: 'bueno', desc: 'Desmontado en sede' },
    { item: 'Router MikroTik RB941', serial: 'MKT-8841-0129', estado: 'bueno', desc: 'Operativo' },
    { item: 'Antena CPE Ubiquiti', serial: 'UBQ-5AC-9812', estado: 'bueno', desc: 'Desmontada con plato' },
    { item: 'Brazo / Mástil', serial: 'HER-MAST-01', estado: 'bueno', desc: 'Desmontado con herrajes' }
  ],
  cliente: [
    { item: 'Antena CPE (PowerBeam/LiteBeam)', serial: 'CLI-CPE-0988', estado: 'bueno', desc: 'Recuperada de mástil' },
    { item: 'Inyector PoE 24V', serial: 'CLI-POE-1144', estado: 'bueno', desc: 'Con cable tricolor' },
    { item: 'Router Residencial (Navigator/TP-Link)', serial: 'CLI-RTR-7721', estado: 'bueno', desc: 'Con adaptador' },
    { item: 'Plato Reflector', serial: 'CLI-PLT-0312', estado: 'bueno', desc: 'Desmontado completo' }
  ],
  infraestructura: [
    { item: 'Radio Troncal Mimosa / Rocket', serial: 'TRK-RAD-0091', estado: 'bueno', desc: 'Bajado de torre' },
    { item: 'Plato 30/34 dBi', serial: 'PLT-34DBI-552', estado: 'bueno', desc: 'Con herrajes completos' },
    { item: 'MikroTik Torre (RB960/RB1100)', serial: 'SW-RACK-032', estado: 'bueno', desc: 'Retirado de gabinete' },
    { item: 'Inyector PoE Giga', serial: 'POE-GIGA-884', estado: 'bueno', desc: 'Con fuente original' },
    { item: 'Baterías / Controlador SFV', serial: 'SLR-CTRL-40A', estado: 'bueno', desc: 'Desconectado de banco' }
  ]
}
