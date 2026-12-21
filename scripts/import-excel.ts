import fs from 'fs'
import path from 'path'
import { execFileSync } from 'child_process'
import { db, initDb } from '../server/db.ts'

type RowObj = Record<string, string | number | null>
type ParsedWorkbook = Record<string, RowObj[]>

const PY_READER = `
import sys, json, datetime, openpyxl

excel_path = sys.argv[1]
wb = openpyxl.load_workbook(excel_path, read_only=True, data_only=True)
out = {}

def norm_val(v):
    if v is None:
        return ''
    if isinstance(v, datetime.datetime):
        if v.hour == 0 and v.minute == 0 and v.second == 0:
            return v.strftime('%Y-%m-%d')
        return v.strftime('%Y-%m-%d %H:%M:%S')
    if isinstance(v, datetime.date):
        return v.strftime('%Y-%m-%d')
    if isinstance(v, datetime.time):
        return v.strftime('%H:%M')
    if isinstance(v, bool):
        return 'SI' if v else 'NO'
    if isinstance(v, (int, float)):
        return v
    return str(v).strip()

for name in wb.sheetnames:
    ws = wb[name]
    rows_iter = ws.iter_rows(values_only=True)
    header_raw = next(rows_iter, None)
    if not header_raw:
        out[name] = []
        continue
    headers = [str(h).strip() if h is not None else '' for h in header_raw]
    while headers and not headers[-1]:
        headers.pop()
    col_len = len(headers)
    items = []
    for row in rows_iter:
        if not row:
            continue
        trimmed = row[:col_len]
        if not any(v is not None and str(v).strip() != '' for v in trimmed):
            continue
        obj = {}
        for i in range(col_len):
            h = headers[i]
            if not h:
                continue
            v = trimmed[i] if i < len(trimmed) else None
            obj[h] = norm_val(v)
        items.append(obj)
    out[name] = items

sys.stdout.write(json.dumps(out, ensure_ascii=False))
`

const str = (v: unknown, def = ''): string => {
  if (v === undefined || v === null) return def
  const s = String(v).trim()
  return s === '' ? def : s
}

const num = (v: unknown, def = 0): number => {
  if (v === undefined || v === null || v === '') return def
  const n = Number(String(v).replace(',', '.'))
  return Number.isFinite(n) ? n : def
}

const isActivoInt = (v: unknown): number => {
  const s = str(v, 'SI').toUpperCase()
  return (s === 'NO' || s === '0' || s === 'FALSE' || s === 'INACTIVO') ? 0 : 1
}

function readExcelSheets(excelPath: string): ParsedWorkbook {
  const raw = execFileSync('python', ['-X', 'utf8', '-c', PY_READER, excelPath], {
    encoding: 'utf8',
    maxBuffer: 128 * 1024 * 1024
  })
  return JSON.parse(raw) as ParsedWorkbook
}

async function main() {
  const cwd = process.cwd()
  const excelPath = path.resolve(cwd, process.argv[2] || 'data/BD_TICKETS_ACTUAL.xlsx')
  if (!fs.existsSync(excelPath)) {
    console.error(`❌ No se encontró el archivo Excel: ${excelPath}`)
    process.exit(1)
  }

  const dbPath = path.resolve(cwd, 'data/teleops_vue.db')
  if (fs.existsSync(dbPath)) {
    const bakPath = `${dbPath}.bak`
    fs.copyFileSync(dbPath, bakPath)
    console.log(`📦 Backup creado: ${bakPath}`)
  }

  console.log(`📖 Leyendo ${excelPath}...`)
  const wb = readExcelSheets(excelPath)
  const sheetNames = Object.keys(wb)
  console.log(`📑 Hojas detectadas: ${sheetNames.length}`)

  await initDb()

  // Advertencia sobre correos duplicados en Tecnicos (sin fallar)
  const tecRows = wb['Tecnicos'] || []
  const emailMap = new Map<string, string[]>()
  for (const t of tecRows) {
    const em = str(t.email).toLowerCase()
    if (!em) continue
    const arr = emailMap.get(em) || []
    arr.push(str(t.tecnico_id))
    emailMap.set(em, arr)
  }
  for (const [em, ids] of emailMap.entries()) {
    if (ids.length > 1) {
      console.warn(`⚠️  Aviso Tecnicos: correo duplicado "${em}" compartido por ${ids.join(', ')} (permitido sin UNIQUE).`)
    }
  }

  // Mapa auxiliar para enriquecer tickets (zona, telefono, coordenadas, asignacion)
  const entGeoMap = new Map<string, { zona: string; tel: string; coords: string; dir: string }>()
  for (const c of (wb['Clientes'] || [])) {
    const id = str(c.cliente_id)
    if (!id) continue
    const lat = str(c.latitud), lng = str(c.longitud)
    entGeoMap.set(id, {
      zona: str(c.zona || c.municipio),
      tel: str(c.telefono),
      coords: lat && lng ? `${lat}, ${lng}` : '',
      dir: str(c.direccion)
    })
  }
  for (const e of (wb['Escuelas'] || [])) {
    const id = str(e.escuela_id)
    if (!id) continue
    const lat = str(e.latitud), lng = str(e.longitud)
    entGeoMap.set(id, {
      zona: str(e.zona || e.municipio),
      tel: str(e.telefono),
      coords: lat && lng ? `${lat}, ${lng}` : '',
      dir: str(e.sede || e.municipio)
    })
  }
  for (const inf of (wb['Infraestructura'] || [])) {
    const id = str(inf.infra_id)
    if (!id) continue
    const lat = str(inf.latitud), lng = str(inf.longitud)
    entGeoMap.set(id, {
      zona: str(inf.zona || inf.municipio),
      tel: str(inf.telefono_contacto),
      coords: lat && lng ? `${lat}, ${lng}` : '',
      dir: str(inf.municipio)
    })
  }

  const lastAsigByTicket = new Map<string, RowObj>()
  for (const a of (wb['Asignaciones'] || [])) {
    const tid = str(a.ticket_id)
    if (tid) lastAsigByTicket.set(tid, a)
  }

  await db.execute('PRAGMA foreign_keys = OFF')

  const tablesToClear = [
    'despachos_materiales', 'tickets', 'asignaciones', 'registro_cambios',
    'liquidacion_puntos', 'notificaciones_log', 'config_notificaciones', 'config_bodega',
    'tickets_historico', 'asignaciones_historico', 'registro_cambios_historico',
    'usuarios', 'tecnicos', 'clientes', 'escuelas', 'infraestructura', 'actividades',
    'bodega_materiales', 'rf_radios', 'rf_nodos',
    'flota_jornadas', 'flota_tanqueadas', 'flota_vehiculos'
  ]

  const tx = await db.transaction('write')
  try {
    for (const tbl of tablesToClear) {
      await tx.execute(`DELETE FROM ${tbl}`)
    }

    // 1. Usuarios
    for (const r of (wb['Usuarios'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, alerta_material_email, cedula, pin)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.email).toLowerCase(),
          str(r.nombre),
          str(r.rol, 'SOPORTE'),
          str(r.activo, 'SI'),
          str(r.fecha_creacion),
          str(r.alerta_material_email),
          str(r.cedula),
          str(r.pin, '')
        ]
      })
    }

    // 2. Tecnicos (sin UNIQUE en email)
    for (const r of tecRows) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO tecnicos (tecnico_id, nombre, cuadrilla, telefono, rol, activo, cedula, email, celular, zona_cobertura, especialidad)
              VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.tecnico_id),
          str(r.nombre),
          str(r.zona_cobertura),
          str(r.celular),
          'TECNICO',
          isActivoInt(r.activo),
          str(r.cedula),
          str(r.email),
          str(r.celular),
          str(r.zona_cobertura),
          str(r.especialidad)
        ]
      })
    }

    // 3. Clientes
    for (const r of (wb['Clientes'] || [])) {
      const lat = str(r.latitud), lng = str(r.longitud)
      await tx.execute({
        sql: `INSERT OR REPLACE INTO clientes (
                cliente_id, codigo, nombre, tipo, zona, direccion, telefono, coordenadas,
                municipio, tecnologia, ancho_banda, nodo, latitud, longitud, documento,
                numero_abonado, ip_wan, telefono_respaldo, contacto_respaldo_nombre,
                contacto_respaldo_cargo, fallas, activo, fecha_creacion
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.cliente_id), str(r.cliente_id), str(r.nombre_completo, 'SIN NOMBRE'), 'CLIENTE',
          str(r.zona || r.municipio), str(r.direccion), str(r.telefono),
          lat && lng ? `${lat}, ${lng}` : '',
          str(r.municipio), str(r.tecnologia), str(r.ancho_banda), str(r.nodo),
          lat, lng, str(r.documento), str(r.numero_abonado), str(r.ip_wan),
          str(r.telefono_respaldo), str(r.contacto_respaldo_nombre),
          str(r.contacto_respaldo_cargo), str(r.fallas), str(r.activo, 'SI'), str(r.fecha_creacion)
        ]
      })
    }

    // 4. Escuelas
    for (const r of (wb['Escuelas'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO escuelas (
                escuela_id, codigo_dane, establecimiento, sede, municipio, tecnologia, ancho_banda,
                nodo, latitud, longitud, telefono, contacto_docente, zona_sede, zona, fallas,
                activo, fecha_creacion, telefono_respaldo, contacto_respaldo_nombre,
                contacto_respaldo_cargo, proveedor_red
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.escuela_id), str(r.codigo_dane), str(r.establecimiento), str(r.sede),
          str(r.municipio), str(r.tecnologia), str(r.ancho_banda), str(r.nodo),
          str(r.latitud), str(r.longitud), str(r.telefono), str(r.contacto_docente),
          str(r.zona_sede), str(r.zona), str(r.fallas), str(r.activo, 'SI'),
          str(r.fecha_creacion), str(r.telefono_respaldo), str(r.contacto_respaldo_nombre),
          str(r.contacto_respaldo_cargo), str(r.proveedor_red)
        ]
      })
    }

    // 5. Infraestructura
    for (const r of (wb['Infraestructura'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO infraestructura (
                infra_id, nombre, municipio, infraestructura, contratista, altura,
                tipo_sistema_energia, latitud, longitud, depende_de, nombre_contacto,
                telefono_contacto, zona, fallas, activo, fecha_creacion,
                telefono_respaldo, contacto_respaldo_nombre, contacto_respaldo_cargo
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.infra_id), str(r.nombre), str(r.municipio), str(r.infraestructura),
          str(r.contratista), str(r.altura), str(r.tipo_sistema_energia),
          str(r.latitud), str(r.longitud), str(r.depende_de), str(r.nombre_contacto),
          str(r.telefono_contacto), str(r.zona), str(r.fallas), str(r.activo, 'SI'),
          str(r.fecha_creacion), str(r.telefono_respaldo), str(r.contacto_respaldo_nombre),
          str(r.contacto_respaldo_cargo)
        ]
      })
    }

    // 6. Actividades
    for (const r of (wb['Actividades'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO actividades (actividad_id, nombre_actividad, descripcion, valor, horas, tipo_entidad, activo)
              VALUES (?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.actividad_id), str(r.nombre_actividad), str(r.descripcion),
          num(r.valor, 0), num(r.horas, 0), str(r.tipo_entidad), str(r.activo, 'SI')
        ]
      })
    }

    // 7. Materiales -> bodega_materiales
    for (const r of (wb['Materiales'] || [])) {
      const mid = str(r.material_id)
      await tx.execute({
        sql: `INSERT OR REPLACE INTO bodega_materiales (
                material_id, codigo_item, nombre, categoria, stock_actual, unidad, stock_minimo,
                tipo, referencia, marca, tecnologia, activo
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          mid, mid, str(r.nombre, mid), str(r.tipo || 'GENERAL'), 0, str(r.unidad, 'UND'), 5,
          str(r.tipo), str(r.referencia), str(r.marca), str(r.tecnologia), str(r.activo, 'SI')
        ]
      })
    }

    // 8. Frecuencias_Nodos -> rf_nodos + rf_radios
    const nodosMap = new Map<string, string>()
    let nodoSeq = 1
    for (const r of (wb['Frecuencias_Nodos'] || [])) {
      const nodoNom = str(r.nodo_nombre, 'SIN_NODO')
      let nodoId = nodosMap.get(nodoNom)
      if (!nodoId) {
        nodoId = `NODO-${String(nodoSeq++).padStart(3, '0')}`
        nodosMap.set(nodoNom, nodoId)
        await tx.execute({
          sql: `INSERT OR REPLACE INTO rf_nodos (nodo_id, nombre, municipio, tipo) VALUES (?, ?, ?, ?)`,
          args: [nodoId, nodoNom, 'SANTANDER', 'TORRES']
        })
      }
      const freq = num(r.frecuencia_mhz, 5800)
      const banda = freq < 5250 ? 'UNII-1' : (freq < 5470 ? 'UNII-2A' : (freq < 5725 ? 'UNII-2C' : 'UNII-3'))
      await tx.execute({
        sql: `INSERT OR REPLACE INTO rf_radios (
                radio_id, nodo_id, nodo_nombre, ap_ptp_nombre, frecuencia_mhz, ancho_mhz,
                banda_unii, tecnologia, azimuth, activo, min_mhz, max_mhz, referencia_equipo,
                estado, actualizado_por, fecha_actualizacion, ip_antena
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.frecuencia_id), nodoId, nodoNom, str(r.ap_nombre, 'AP'),
          freq, num(r.canal_mhz, 20), banda, str(r.referencia_equipo), 0,
          str(r.activo, 'SI'), num(r.min_mhz, 0), num(r.max_mhz, 0),
          str(r.referencia_equipo), str(r.estado, 'ACTIVO'),
          str(r.actualizado_por), str(r.fecha_actualizacion), str(r.ip_antena)
        ]
      })
    }

    // 9. Vehiculos -> flota_vehiculos
    for (const r of (wb['Vehiculos'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO flota_vehiculos (
                vehiculo_id, placa, nombre_identificador, marca_modelo, tipo, zona_base,
                tecnico_id, tecnico_nombre, tecnico_secundario_id, tecnico_secundario_nombre,
                kilometraje_inicial, kilometraje_actual, activo, fecha_creacion
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.vehiculo_id), str(r.placa), str(r.nombre_identificador || r.placa),
          str(r.marca_modelo || 'VEHICULO'), str(r.tipo, 'MOTO'), str(r.zona_base, 'BUCARAMANGA'),
          str(r.tecnico_id, 'SIN_ASIGNAR'), str(r.tecnico_nombre, 'Sin Asignar'),
          str(r.tecnico_secundario_id), str(r.tecnico_secundario_nombre),
          num(r.kilometraje_inicial, 0), num(r.kilometraje_actual, 0),
          isActivoInt(r.activo), str(r.fecha_creacion)
        ]
      })
    }

    // 10. Control_Kilometraje -> flota_jornadas
    for (const r of (wb['Control_Kilometraje'] || [])) {
      const hasFinal = str(r.km_final) !== ''
      await tx.execute({
        sql: `INSERT OR REPLACE INTO flota_jornadas (
                jornada_id, vehiculo_id, fecha, tecnico_id, tecnico_nombre,
                km_inicial, km_final, recorrido, observaciones, estado,
                placa, tipo_vehiculo, registrado_por, fecha_registro
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.registro_id), str(r.vehiculo_id), str(r.fecha),
          str(r.tecnico_id), str(r.tecnico_nombre),
          num(r.km_inicial, 0), hasFinal ? num(r.km_final, 0) : null,
          num(r.km_recorridos, 0), str(r.observaciones), hasFinal ? 'CERRADA' : 'ABIERTA',
          str(r.placa), str(r.tipo_vehiculo), str(r.registrado_por), str(r.fecha_registro)
        ]
      })
    }

    // 11. Control_Combustible -> flota_tanqueadas
    for (const r of (wb['Control_Combustible'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO flota_tanqueadas (
                tanqueada_id, vehiculo_id, fecha, valor_cop, galones, precio_galon, observaciones,
                placa, tipo_vehiculo, tecnico_id, tecnico_nombre, km_odometro,
                estacion_servicio, registrado_por, fecha_registro
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.tanqueada_id), str(r.vehiculo_id), str(r.fecha),
          num(r.valor_total, 0), num(r.galones, 0), num(r.valor_galon, 0),
          str(r.observaciones), str(r.placa), str(r.tipo_vehiculo),
          str(r.tecnico_id), str(r.tecnico_nombre), num(r.km_odometro, 0),
          str(r.estacion_servicio), str(r.registrado_por), str(r.fecha_registro)
        ]
      })
    }

    // 12. Config_Notificaciones -> config_notificaciones + sync config_bodega
    let destBodega = ''
    let activasBodega = 1
    for (const r of (wb['Config_Notificaciones'] || [])) {
      const clave = str(r.clave)
      const val = str(r.valor)
      await tx.execute({
        sql: `INSERT OR REPLACE INTO config_notificaciones (clave, valor, fecha_actualizacion, actualizado_por)
              VALUES (?, ?, ?, ?)`,
        args: [clave, val, str(r.fecha_actualizacion), str(r.actualizado_por)]
      })
      if (clave.toUpperCase().includes('DESTINATARIO') || clave.toUpperCase().includes('EMAIL')) destBodega = val
      if (clave.toUpperCase().includes('ACTIV') || clave.toUpperCase().includes('ALERTA')) {
        activasBodega = isActivoInt(val)
      }
    }
    await tx.execute({
      sql: `INSERT OR REPLACE INTO config_bodega (id, destinatarios_alerta, alertas_activas) VALUES ('default', ?, ?)`,
      args: [destBodega, activasBodega]
    })

    // 13. Tickets -> tickets
    for (const r of (wb['Tickets'] || [])) {
      const tid = str(r.ticket_id)
      const eid = str(r.entidad_id)
      const geo = entGeoMap.get(eid)
      const asig = lastAsigByTicket.get(tid)
      await tx.execute({
        sql: `INSERT OR REPLACE INTO tickets (
                ticket_id, numero_ticket, cliente_id, cliente_nombre, tipo_servicio, actividad,
                estado, prioridad, zona, direccion, telefono, coordenadas,
                tecnico_id, tecnico_nombre, fecha_creacion, fecha_programada, hora_programada,
                sla_dias, puntos, motivo_falla, evidencias_urls,
                tipo_ticket, tipo_entidad, entidad_id, entidad_nombre, actividad_id, actividad_nombre,
                descripcion, direccion_servicio, puntos_otorgados, materiales, evidencias_url,
                creado_por, actualizado_por, fecha_actualizacion, personal_requerido
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          tid, tid, eid, str(r.entidad_nombre, 'SIN ENTIDAD'),
          str(r.tipo_ticket || r.tipo_entidad, 'CLIENTE'), str(r.actividad_nombre),
          str(r.estado, 'Creado'), str(r.prioridad, 'Media'),
          geo?.zona || '', str(r.direccion_servicio) || geo?.dir || '', geo?.tel || '', geo?.coords || '',
          str(asig?.tecnico_id), str(asig?.tecnico_nombre),
          str(r.fecha_creacion), str(asig?.fecha_programada), str(asig?.hora_programada),
          0, num(r.puntos_otorgados, 0), str(r.descripcion), str(r.evidencias_url),
          str(r.tipo_ticket), str(r.tipo_entidad), eid, str(r.entidad_nombre),
          str(r.actividad_id), str(r.actividad_nombre), str(r.descripcion),
          str(r.direccion_servicio), num(r.puntos_otorgados, 0), str(r.materiales),
          str(r.evidencias_url), str(r.creado_por), str(r.actualizado_por),
          str(r.fecha_actualizacion), num(r.personal_requerido, 1)
        ]
      })
    }

    // 14. Asignaciones
    for (const r of (wb['Asignaciones'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO asignaciones (
                asignacion_id, ticket_id, evento, fecha_programada, hora_programada,
                tecnico_id, tecnico_nombre, estado_visita, observacion, puntos_otorgados,
                evidencias_url, creado_por, fecha_registro
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.asignacion_id), str(r.ticket_id), str(r.evento), str(r.fecha_programada),
          str(r.hora_programada), str(r.tecnico_id), str(r.tecnico_nombre),
          str(r.estado_visita), str(r.observacion), num(r.puntos_otorgados, 0),
          str(r.evidencias_url), str(r.creado_por), str(r.fecha_registro)
        ]
      })
    }

    // 15. Registro_Cambios
    for (const r of (wb['Registro_Cambios'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO registro_cambios (
                cambio_id, fecha, usuario_email, entidad, entidad_id, accion,
                campo, valor_anterior, valor_nuevo, detalle
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.cambio_id), str(r.fecha), str(r.usuario_email), str(r.entidad),
          str(r.entidad_id), str(r.accion), str(r.campo),
          str(r.valor_anterior), str(r.valor_nuevo), str(r.detalle)
        ]
      })
    }

    // 16. Liquidacion_Puntos
    for (const r of (wb['Liquidacion_Puntos'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO liquidacion_puntos (
                liquidacion_id, ticket_id, fecha_cierre, mes, tecnico_id, tecnico_nombre,
                puntos, actividad_nombre, tipo_ticket, entidad_nombre, zona, operador
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.liquidacion_id), str(r.ticket_id), str(r.fecha_cierre), str(r.mes),
          str(r.tecnico_id), str(r.tecnico_nombre), num(r.puntos, 0),
          str(r.actividad_nombre), str(r.tipo_ticket), str(r.entidad_nombre),
          str(r.zona), str(r.operador)
        ]
      })
    }

    // 17. Notificaciones_Log
    for (const r of (wb['Notificaciones_Log'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO notificaciones_log (
                notif_id, tipo, clave, ticket_id, destinatarios, estado, detalle, fecha_registro
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.notif_id), str(r.tipo), str(r.clave), str(r.ticket_id),
          str(r.destinatarios), str(r.estado), str(r.detalle), str(r.fecha_registro)
        ]
      })
    }

    // 18-20. Históricos
    for (const r of (wb['Tickets_Historico'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO tickets_historico (
                ticket_id, tipo_ticket, fecha_creacion, tipo_entidad, entidad_id, entidad_nombre,
                actividad_id, actividad_nombre, descripcion, direccion_servicio, prioridad, estado,
                puntos_otorgados, materiales, evidencias_url, creado_por, actualizado_por,
                fecha_actualizacion, personal_requerido
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.ticket_id), str(r.tipo_ticket), str(r.fecha_creacion), str(r.tipo_entidad),
          str(r.entidad_id), str(r.entidad_nombre), str(r.actividad_id), str(r.actividad_nombre),
          str(r.descripcion), str(r.direccion_servicio), str(r.prioridad), str(r.estado),
          num(r.puntos_otorgados, 0), str(r.materiales), str(r.evidencias_url),
          str(r.creado_por), str(r.actualizado_por), str(r.fecha_actualizacion),
          num(r.personal_requerido, 1)
        ]
      })
    }

    for (const r of (wb['Asignaciones_Historico'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO asignaciones_historico (
                asignacion_id, ticket_id, evento, fecha_programada, hora_programada,
                tecnico_id, tecnico_nombre, estado_visita, observacion, puntos_otorgados,
                evidencias_url, creado_por, fecha_registro
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.asignacion_id), str(r.ticket_id), str(r.evento), str(r.fecha_programada),
          str(r.hora_programada), str(r.tecnico_id), str(r.tecnico_nombre),
          str(r.estado_visita), str(r.observacion), num(r.puntos_otorgados, 0),
          str(r.evidencias_url), str(r.creado_por), str(r.fecha_registro)
        ]
      })
    }

    for (const r of (wb['Registro_Cambios_Historico'] || [])) {
      await tx.execute({
        sql: `INSERT OR REPLACE INTO registro_cambios_historico (
                cambio_id, fecha, usuario_email, entidad, entidad_id, accion,
                campo, valor_anterior, valor_nuevo, detalle
              ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [
          str(r.cambio_id), str(r.fecha), str(r.usuario_email), str(r.entidad),
          str(r.entidad_id), str(r.accion), str(r.campo),
          str(r.valor_anterior), str(r.valor_nuevo), str(r.detalle)
        ]
      })
    }

    await tx.commit()
  } catch (err) {
    await tx.rollback()
    throw err
  } finally {
    await db.execute('PRAGMA foreign_keys = ON')
  }

  // Verificación de conteos 20/20
  const mapping: Array<[string, string]> = [
    ['Usuarios', 'usuarios'],
    ['Tecnicos', 'tecnicos'],
    ['Clientes', 'clientes'],
    ['Escuelas', 'escuelas'],
    ['Infraestructura', 'infraestructura'],
    ['Actividades', 'actividades'],
    ['Materiales', 'bodega_materiales'],
    ['Frecuencias_Nodos', 'rf_radios'],
    ['Vehiculos', 'flota_vehiculos'],
    ['Control_Kilometraje', 'flota_jornadas'],
    ['Control_Combustible', 'flota_tanqueadas'],
    ['Config_Notificaciones', 'config_notificaciones'],
    ['Tickets', 'tickets'],
    ['Asignaciones', 'asignaciones'],
    ['Registro_Cambios', 'registro_cambios'],
    ['Liquidacion_Puntos', 'liquidacion_puntos'],
    ['Notificaciones_Log', 'notificaciones_log'],
    ['Tickets_Historico', 'tickets_historico'],
    ['Asignaciones_Historico', 'asignaciones_historico'],
    ['Registro_Cambios_Historico', 'registro_cambios_historico']
  ]

  let totalExcel = 0
  let totalSqlite = 0
  let mismatch = false

  console.log('\n| Hoja Excel | Tabla SQLite | Filas Excel | Filas SQLite | Estado |')
  console.log('| :--- | :--- | ---: | ---: | :---: |')
  for (const [hoja, tabla] of mapping) {
    const cExcel = (wb[hoja] || []).length
    const res = await db.execute(`SELECT COUNT(*) AS cnt FROM ${tabla}`)
    const cSql = Number(res.rows[0]?.cnt ?? 0)
    totalExcel += cExcel
    totalSqlite += cSql
    const ok = cExcel === cSql
    if (!ok) mismatch = true
    console.log(`| ${hoja} | ${tabla} | ${cExcel} | ${cSql} | ${ok ? 'OK' : 'MISMATCH'} |`)
  }
  const nodosRes = await db.execute('SELECT COUNT(*) AS cnt FROM rf_nodos')
  console.log(`| **TOTAL (20 hojas)** | *(+ ${nodosRes.rows[0]?.cnt ?? 0} rf_nodos)* | **${totalExcel}** | **${totalSqlite}** | **${mismatch ? 'FAIL' : 'PASS'}** |`)

  if (mismatch) {
    console.error('❌ Error: Uno o más conteos no cuadran.')
    process.exit(1)
  }
}

main().catch((err) => {
  console.error('❌ Error en import-excel.ts:', err)
  process.exit(1)
})
