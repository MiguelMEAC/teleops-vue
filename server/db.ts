import { createClient } from '@libsql/client'
import path from 'path'
import fs from 'fs'

const dataDir = path.resolve(process.cwd(), 'data')
if (!fs.existsSync(dataDir)) {
  fs.mkdirSync(dataDir, { recursive: true })
}

const dbPath = process.env.TELEOPS_DB_PATH
  ? path.resolve(process.env.TELEOPS_DB_PATH)
  : path.join(dataDir, 'teleops_vue.db')

export const db = createClient({
  url: `file:${dbPath}`
})

export async function initDb() {
  await db.executeMultiple(`
    CREATE TABLE IF NOT EXISTS tecnicos (
      tecnico_id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL,
      cuadrilla TEXT,
      telefono TEXT,
      rol TEXT DEFAULT 'TECNICO',
      activo INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS clientes (
      cliente_id TEXT PRIMARY KEY,
      codigo TEXT,
      nombre TEXT NOT NULL,
      tipo TEXT DEFAULT 'CLIENTE',
      zona TEXT,
      direccion TEXT,
      telefono TEXT,
      coordenadas TEXT
    );

    CREATE TABLE IF NOT EXISTS tickets (
      ticket_id TEXT PRIMARY KEY,
      numero_ticket TEXT NOT NULL UNIQUE,
      cliente_id TEXT,
      cliente_nombre TEXT NOT NULL,
      tipo_servicio TEXT DEFAULT 'CLIENTE',
      actividad TEXT,
      estado TEXT DEFAULT 'Creado',
      prioridad TEXT DEFAULT 'Media',
      zona TEXT,
      direccion TEXT,
      telefono TEXT,
      coordenadas TEXT,
      tecnico_id TEXT,
      tecnico_nombre TEXT,
      fecha_creacion TEXT,
      fecha_programada TEXT,
      hora_programada TEXT,
      sla_dias INTEGER DEFAULT 0,
      puntos REAL DEFAULT 1,
      motivo_falla TEXT,
      diagnostico TEXT,
      procedimiento TEXT,
      solucion TEXT,
      evidencias_urls TEXT,
      FOREIGN KEY (tecnico_id) REFERENCES tecnicos(tecnico_id)
    );

    CREATE TABLE IF NOT EXISTS bodega_materiales (
      material_id TEXT PRIMARY KEY,
      codigo_item TEXT NOT NULL UNIQUE,
      nombre TEXT NOT NULL,
      categoria TEXT,
      stock_actual REAL DEFAULT 0,
      unidad TEXT DEFAULT 'UND',
      stock_minimo REAL DEFAULT 5
    );

    CREATE TABLE IF NOT EXISTS despachos_materiales (
      despacho_id TEXT PRIMARY KEY,
      ticket_id TEXT NOT NULL,
      material_id TEXT NOT NULL,
      cantidad_solicitada REAL NOT NULL,
      cantidad_entregada REAL DEFAULT 0,
      fecha_despacho TEXT,
      FOREIGN KEY (ticket_id) REFERENCES tickets(ticket_id),
      FOREIGN KEY (material_id) REFERENCES bodega_materiales(material_id)
    );

    CREATE TABLE IF NOT EXISTS rf_nodos (
      nodo_id TEXT PRIMARY KEY,
      nombre TEXT NOT NULL UNIQUE,
      municipio TEXT DEFAULT 'SANTANDER',
      tipo TEXT DEFAULT 'TORRES'
    );

    CREATE TABLE IF NOT EXISTS rf_radios (
      radio_id TEXT PRIMARY KEY,
      nodo_id TEXT,
      nodo_nombre TEXT,
      ap_ptp_nombre TEXT NOT NULL,
      frecuencia_mhz REAL NOT NULL,
      ancho_mhz REAL NOT NULL,
      banda_unii TEXT,
      tecnologia TEXT,
      azimuth REAL,
      activo TEXT DEFAULT 'SI'
    );

    CREATE TABLE IF NOT EXISTS flota_vehiculos (
      vehiculo_id TEXT PRIMARY KEY,
      placa TEXT NOT NULL UNIQUE,
      nombre_identificador TEXT NOT NULL,
      marca_modelo TEXT NOT NULL,
      tipo TEXT DEFAULT 'MOTO',
      zona_base TEXT DEFAULT 'BUCARAMANGA',
      tecnico_id TEXT DEFAULT 'SIN_ASIGNAR',
      tecnico_nombre TEXT DEFAULT 'Sin Asignar',
      tecnico_secundario_id TEXT,
      tecnico_secundario_nombre TEXT,
      kilometraje_inicial REAL DEFAULT 0,
      kilometraje_actual REAL DEFAULT 0,
      activo INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS flota_jornadas (
      jornada_id TEXT PRIMARY KEY,
      vehiculo_id TEXT NOT NULL,
      fecha TEXT NOT NULL,
      tecnico_id TEXT,
      tecnico_nombre TEXT,
      km_inicial REAL NOT NULL,
      km_final REAL,
      recorrido REAL DEFAULT 0,
      observaciones TEXT,
      estado TEXT DEFAULT 'ABIERTA',
      FOREIGN KEY (vehiculo_id) REFERENCES flota_vehiculos(vehiculo_id)
    );

    CREATE TABLE IF NOT EXISTS flota_tanqueadas (
      tanqueada_id TEXT PRIMARY KEY,
      vehiculo_id TEXT NOT NULL,
      fecha TEXT NOT NULL,
      valor_cop REAL NOT NULL,
      galones REAL DEFAULT 0,
      precio_galon REAL DEFAULT 0,
      observaciones TEXT,
      FOREIGN KEY (vehiculo_id) REFERENCES flota_vehiculos(vehiculo_id)
    );

    CREATE TABLE IF NOT EXISTS config_bodega (
      id TEXT PRIMARY KEY,
      destinatarios_alerta TEXT,
      alertas_activas INTEGER DEFAULT 1
    );

    -- ===== ESQUEMA v2 (PARIDAD 20 HOJAS PRINCIPAL @196) =====
    CREATE TABLE IF NOT EXISTS usuarios (
      email TEXT PRIMARY KEY UNIQUE,
      nombre TEXT,
      rol TEXT DEFAULT 'SOPORTE',
      activo TEXT DEFAULT 'SI',
      fecha_creacion TEXT,
      alerta_material_email TEXT,
      cedula TEXT,
      pin TEXT DEFAULT ''
    );

    CREATE TABLE IF NOT EXISTS escuelas (
      escuela_id TEXT PRIMARY KEY,
      codigo_dane TEXT,
      establecimiento TEXT,
      sede TEXT,
      municipio TEXT,
      tecnologia TEXT,
      ancho_banda TEXT,
      nodo TEXT,
      latitud TEXT,
      longitud TEXT,
      telefono TEXT,
      contacto_docente TEXT,
      zona_sede TEXT,
      zona TEXT,
      fallas TEXT,
      activo TEXT DEFAULT 'SI',
      fecha_creacion TEXT,
      telefono_respaldo TEXT,
      contacto_respaldo_nombre TEXT,
      contacto_respaldo_cargo TEXT,
      proveedor_red TEXT
    );

    CREATE TABLE IF NOT EXISTS infraestructura (
      infra_id TEXT PRIMARY KEY,
      nombre TEXT,
      municipio TEXT,
      infraestructura TEXT,
      contratista TEXT,
      altura TEXT,
      tipo_sistema_energia TEXT,
      latitud TEXT,
      longitud TEXT,
      depende_de TEXT,
      nombre_contacto TEXT,
      telefono_contacto TEXT,
      zona TEXT,
      fallas TEXT,
      activo TEXT DEFAULT 'SI',
      fecha_creacion TEXT,
      telefono_respaldo TEXT,
      contacto_respaldo_nombre TEXT,
      contacto_respaldo_cargo TEXT
    );

    CREATE TABLE IF NOT EXISTS actividades (
      actividad_id TEXT PRIMARY KEY,
      nombre_actividad TEXT,
      descripcion TEXT,
      valor REAL DEFAULT 0,
      horas REAL DEFAULT 0,
      tipo_entidad TEXT,
      activo TEXT DEFAULT 'SI'
    );

    CREATE TABLE IF NOT EXISTS asignaciones (
      asignacion_id TEXT PRIMARY KEY,
      ticket_id TEXT,
      evento TEXT,
      fecha_programada TEXT,
      hora_programada TEXT,
      tecnico_id TEXT,
      tecnico_nombre TEXT,
      estado_visita TEXT,
      observacion TEXT,
      puntos_otorgados REAL DEFAULT 0,
      evidencias_url TEXT,
      creado_por TEXT,
      fecha_registro TEXT
    );

    CREATE TABLE IF NOT EXISTS registro_cambios (
      cambio_id TEXT PRIMARY KEY,
      fecha TEXT,
      usuario_email TEXT,
      entidad TEXT,
      entidad_id TEXT,
      accion TEXT,
      campo TEXT,
      valor_anterior TEXT,
      valor_nuevo TEXT,
      detalle TEXT
    );

    CREATE TABLE IF NOT EXISTS liquidacion_puntos (
      liquidacion_id TEXT PRIMARY KEY,
      ticket_id TEXT,
      fecha_cierre TEXT,
      mes TEXT,
      tecnico_id TEXT,
      tecnico_nombre TEXT,
      puntos REAL DEFAULT 0,
      actividad_nombre TEXT,
      tipo_ticket TEXT,
      entidad_nombre TEXT,
      zona TEXT,
      operador TEXT
    );

    CREATE TABLE IF NOT EXISTS notificaciones_log (
      notif_id TEXT PRIMARY KEY,
      tipo TEXT,
      clave TEXT,
      ticket_id TEXT,
      destinatarios TEXT,
      estado TEXT,
      detalle TEXT,
      fecha_registro TEXT
    );

    CREATE TABLE IF NOT EXISTS config_notificaciones (
      clave TEXT PRIMARY KEY,
      valor TEXT,
      fecha_actualizacion TEXT,
      actualizado_por TEXT
    );

    CREATE TABLE IF NOT EXISTS tickets_historico (
      ticket_id TEXT PRIMARY KEY,
      tipo_ticket TEXT,
      fecha_creacion TEXT,
      tipo_entidad TEXT,
      entidad_id TEXT,
      entidad_nombre TEXT,
      actividad_id TEXT,
      actividad_nombre TEXT,
      descripcion TEXT,
      direccion_servicio TEXT,
      prioridad TEXT,
      estado TEXT,
      puntos_otorgados REAL DEFAULT 0,
      materiales TEXT,
      evidencias_url TEXT,
      creado_por TEXT,
      actualizado_por TEXT,
      fecha_actualizacion TEXT,
      personal_requerido INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS asignaciones_historico (
      asignacion_id TEXT PRIMARY KEY,
      ticket_id TEXT,
      evento TEXT,
      fecha_programada TEXT,
      hora_programada TEXT,
      tecnico_id TEXT,
      tecnico_nombre TEXT,
      estado_visita TEXT,
      observacion TEXT,
      puntos_otorgados REAL DEFAULT 0,
      evidencias_url TEXT,
      creado_por TEXT,
      fecha_registro TEXT
    );

    CREATE TABLE IF NOT EXISTS registro_cambios_historico (
      cambio_id TEXT PRIMARY KEY,
      fecha TEXT,
      usuario_email TEXT,
      entidad TEXT,
      entidad_id TEXT,
      accion TEXT,
      campo TEXT,
      valor_anterior TEXT,
      valor_nuevo TEXT,
      detalle TEXT
    );

    -- Indices operativos
    CREATE INDEX IF NOT EXISTS idx_asignaciones_ticket ON asignaciones(ticket_id);
    CREATE INDEX IF NOT EXISTS idx_tickets_estado ON tickets(estado);
    CREATE INDEX IF NOT EXISTS idx_liquidacion_mes_tec ON liquidacion_puntos(mes, tecnico_id);
    CREATE INDEX IF NOT EXISTS idx_clientes_zona ON clientes(zona);
    CREATE INDEX IF NOT EXISTS idx_escuelas_zona ON escuelas(zona);
    CREATE INDEX IF NOT EXISTS idx_registro_cambios_entidad ON registro_cambios(entidad, entidad_id);
  `)

  const asegurarColumnas = async (tabla: string, cols: Array<[string, string]>) => {
    for (const [col, tipo] of cols) {
      try {
        await db.execute(`ALTER TABLE ${tabla} ADD COLUMN ${col} ${tipo}`)
      } catch {
        // Columna ya existente en el esquema local
      }
    }
  }

  // Migraciones idempotentes sobre tablas previas (sin UNIQUE en tecnicos.email)
  await asegurarColumnas('tecnicos', [
    ['cedula', 'TEXT'],
    ['email', 'TEXT'],
    ['celular', 'TEXT'],
    ['zona_cobertura', 'TEXT'],
    ['especialidad', 'TEXT']
  ])

  await asegurarColumnas('clientes', [
    ['municipio', 'TEXT'],
    ['tecnologia', 'TEXT'],
    ['ancho_banda', 'TEXT'],
    ['nodo', 'TEXT'],
    ['latitud', 'TEXT'],
    ['longitud', 'TEXT'],
    ['documento', 'TEXT'],
    ['numero_abonado', 'TEXT'],
    ['ip_wan', 'TEXT'],
    ['telefono_respaldo', 'TEXT'],
    ['contacto_respaldo_nombre', 'TEXT'],
    ['contacto_respaldo_cargo', 'TEXT'],
    ['fallas', 'TEXT'],
    ['activo', 'TEXT'],
    ['motivo', 'TEXT'],
    ['fecha_creacion', 'TEXT']
  ])

  await asegurarColumnas('tickets', [
    ['diagnostico', 'TEXT'],
    ['procedimiento', 'TEXT'],
    ['solucion', 'TEXT'],
    ['evidencias_urls', 'TEXT'],
    ['tipo_ticket', 'TEXT'],
    ['tipo_entidad', 'TEXT'],
    ['entidad_id', 'TEXT'],
    ['entidad_nombre', 'TEXT'],
    ['actividad_id', 'TEXT'],
    ['actividad_nombre', 'TEXT'],
    ['descripcion', 'TEXT'],
    ['direccion_servicio', 'TEXT'],
    ['puntos_otorgados', 'REAL'],
    ['materiales', 'TEXT'],
    ['evidencias_url', 'TEXT'],
    ['creado_por', 'TEXT'],
    ['actualizado_por', 'TEXT'],
    ['fecha_actualizacion', 'TEXT'],
    ['personal_requerido', 'INTEGER']
  ])

  await asegurarColumnas('bodega_materiales', [
    ['tipo', 'TEXT'],
    ['referencia', 'TEXT'],
    ['marca', 'TEXT'],
    ['tecnologia', 'TEXT'],
    ['activo', 'TEXT']
  ])

  await asegurarColumnas('rf_radios', [
    ['min_mhz', 'REAL'],
    ['max_mhz', 'REAL'],
    ['referencia_equipo', 'TEXT'],
    ['estado', 'TEXT'],
    ['actualizado_por', 'TEXT'],
    ['fecha_actualizacion', 'TEXT'],
    ['ip_antena', 'TEXT']
  ])

  await asegurarColumnas('flota_vehiculos', [
    ['tecnico_secundario_id', 'TEXT'],
    ['tecnico_secundario_nombre', 'TEXT'],
    ['fecha_creacion', 'TEXT']
  ])

  await asegurarColumnas('flota_jornadas', [
    ['placa', 'TEXT'],
    ['tipo_vehiculo', 'TEXT'],
    ['registrado_por', 'TEXT'],
    ['fecha_registro', 'TEXT']
  ])

  await asegurarColumnas('flota_tanqueadas', [
    ['placa', 'TEXT'],
    ['tipo_vehiculo', 'TEXT'],
    ['tecnico_id', 'TEXT'],
    ['tecnico_nombre', 'TEXT'],
    ['km_odometro', 'REAL'],
    ['estacion_servicio', 'TEXT'],
    ['registrado_por', 'TEXT'],
    ['fecha_registro', 'TEXT']
  ])

  console.log('✅ Base de datos SQLite relacional v2 inicializada correctamente')
}
