import fs from 'fs'
import path from 'path'
import { db, initDb } from './db'

export function loadPrincipalCatalogs(): Record<string, any[][]> | null {
  const candidates = [
    path.resolve(process.cwd(), '../../SistemaGestionTickets PRINCIPAL/scratch/catalogs_saneados.json'),
    path.resolve(process.cwd(), '../SistemaGestionTickets PRINCIPAL/scratch/catalogs_saneados.json'),
    path.resolve(process.cwd(), 'SistemaGestionTickets PRINCIPAL/scratch/catalogs_saneados.json')
  ]
  for (const p of candidates) {
    if (fs.existsSync(p)) {
      return JSON.parse(fs.readFileSync(p, 'utf-8'))
    }
  }
  return null
}

export async function seedDb() {
  await initDb()
  const existingUsers = await db.execute('SELECT COUNT(*) AS cnt FROM usuarios')
  const existingClients = await db.execute('SELECT COUNT(*) AS cnt FROM clientes')
  if (Number(existingUsers.rows[0]?.cnt ?? 0) > 0 || Number(existingClients.rows[0]?.cnt ?? 0) > 100) {
    console.log('✅ BD real importada detectada en SQLite; se omite seedDb() de demostración.')
    return
  }
  const catalogs = loadPrincipalCatalogs()

  // 1. Tecnicos (Alias operativos de tickets + 12 técnicos reales de PRINCIPAL)
  const tecnicos = [
    { id: 'TEC-01', nombre: 'DELBER EDILIO PARDO CORTE', cuadrilla: 'Cuadrilla 1', telefono: '3133765831' },
    { id: 'TEC-02', nombre: 'ALFER MAURICIO GONZALEZ B', cuadrilla: 'Cuadrilla 2', telefono: '3212459740' },
    { id: 'TEC-03', nombre: 'DEYVIS ALONSO CHACON GUAI', cuadrilla: 'Cuadrilla 3', telefono: '3103456789' },
    { id: 'TEC-04', nombre: 'MAICOL PINZON HIGUITA', cuadrilla: 'Cuadrilla 4', telefono: '3104567890' },
    { id: 'TEC-05', nombre: 'JUAN PABLO DUARTE', cuadrilla: 'Cuadrilla 5', telefono: '3105678901' },
  ]

  for (const t of tecnicos) {
    await db.execute({
      sql: 'INSERT OR REPLACE INTO tecnicos (tecnico_id, nombre, cuadrilla, telefono, activo) VALUES (?, ?, ?, ?, 1)',
      args: [t.id, t.nombre, t.cuadrilla, t.telefono]
    })
  }

  if (catalogs && Array.isArray(catalogs.Tecnicos) && catalogs.Tecnicos.length > 1) {
    const tecStmts = catalogs.Tecnicos.slice(1).map((r) => ({
      sql: 'INSERT OR REPLACE INTO tecnicos (tecnico_id, nombre, cuadrilla, telefono, activo) VALUES (?, ?, ?, ?, ?)',
      args: [
        String(r[0] || ''),
        String(r[2] || '').trim().toUpperCase(),
        String(r[5] || 'GENERAL').trim().toUpperCase(),
        String(r[4] || ''),
        String(r[7] || 'SI').toUpperCase() === 'SI' ? 1 : 0
      ]
    }))
    await db.batch(tecStmts, 'write')
  }

  // 2. Materiales (Stock operativo + catálogo completo de PRINCIPAL)
  const materiales = [
    { id: 'MAT-01', codigo: 'CBL-UTP-01', nombre: 'Cable UTP Cat 6 Exterior 100% Cobre', cat: 'CABLEADO', stock: 1500, unidad: 'MTS' },
    { id: 'MAT-02', codigo: 'CON-RJ45-01', nombre: 'Conectores RJ45 Blindados', cat: 'CONECTORES', stock: 350, unidad: 'UND' },
    { id: 'MAT-03', codigo: 'POE-24V-01', nombre: 'Adaptador POE Gigabit 24V 0.5A', cat: 'ENERGIA', stock: 45, unidad: 'UND' },
    { id: 'MAT-04', codigo: 'ANT-LH5-01', nombre: 'Antena MikroTik LHG 5 AC', cat: 'EQUIPOS', stock: 18, unidad: 'UND' },
  ]

  for (const m of materiales) {
    await db.execute({
      sql: 'INSERT OR REPLACE INTO bodega_materiales (material_id, codigo_item, nombre, categoria, stock_actual, unidad) VALUES (?, ?, ?, ?, ?, ?)',
      args: [m.id, m.codigo, m.nombre, m.cat, m.stock, m.unidad]
    })
  }

  if (catalogs && Array.isArray(catalogs.Materiales) && catalogs.Materiales.length > 1) {
    const matStmts = catalogs.Materiales.slice(1)
      .filter((r) => String(r[0] || '').trim() && String(r[1] || '').trim())
      .map((r) => ({
        sql: 'INSERT OR REPLACE INTO bodega_materiales (material_id, codigo_item, nombre, categoria, stock_actual, unidad) VALUES (?, ?, ?, ?, ?, ?)',
        args: [
          String(r[0]).trim(),
          String(r[0]).trim(),
          String(r[1]).trim(),
          String(r[2] || 'GENERAL').trim(),
          25,
          String(r[6] || 'UND').trim() || 'UND'
        ]
      }))
    await db.batch(matStmts, 'write')
  }

  // 3. Tickets canónicos de producción (Exactamente los 14 de la captura)
  await db.execute('DELETE FROM tickets')

  const tickets: Array<Record<string, any>> = [
    {
      id: 'TK-INT-0010',
      numero: 'INT-0010',
      cliente: 'INTERNO',
      tipo: 'INTERNO',
      actividad: 'CITA MEDICA',
      estado: 'Creado',
      prioridad: 'Baja',
      zona: 'INTERNA',
      direccion: 'Sede Administrativa',
      telefono: null,
      coordenadas: null,
      tecnico_id: null,
      tecnico_nombre: null,
      fecha_creacion: '2026-10-18 08:00:00',
      sla_dias: 29,
      puntos: 0,
      evidencias: null
    },
    {
      id: 'TK-OR-0009',
      numero: 'OR-0009',
      cliente: 'ESCUELA RURAL SAN JOAQUIN',
      tipo: 'ESCUELA',
      actividad: 'MANTENIMIENTO CORRECTIVO ESCUELA',
      estado: 'Auditar',
      prioridad: 'Media',
      zona: 'BARBOSA',
      direccion: 'Vereda San Joaquin',
      telefono: '3133765831',
      coordenadas: JSON.stringify({ lat: 6.2894, lng: -73.5422 }),
      tecnico_id: 'TEC-01',
      tecnico_nombre: 'DELBER EDILIO PARDO CORTE',
      fecha_creacion: '2026-10-18 09:30:00',
      fecha_programada: '2026-10-22',
      hora_programada: '08:00',
      sla_dias: 29,
      puntos: 1,
      evidencias: null
    },
    {
      id: 'TK-OR-0006',
      numero: 'OR-0006',
      cliente: 'NODO BARBOSA',
      tipo: 'INFRA',
      actividad: 'MANTENIMIENTO PREVENTIVO INFRAESTRUCTURA',
      estado: 'Auditar',
      prioridad: 'Alta',
      zona: 'BARBOSA',
      direccion: 'Cerro La Cruz Barbosa',
      telefono: '3212459740',
      coordenadas: JSON.stringify({ lat: 5.9386, lng: -73.6143 }),
      tecnico_id: 'TEC-02',
      tecnico_nombre: 'ALFER MAURICIO GONZALEZ B',
      fecha_creacion: '2026-10-17 11:00:00',
      fecha_programada: '2026-10-31',
      hora_programada: '08:00',
      sla_dias: 30,
      puntos: 1,
      evidencias: null
    },
    {
      id: 'TK-OR-0001',
      numero: 'OR-0001',
      cliente: 'OSNALDER ARTURO',
      tipo: 'CLIENTE',
      actividad: 'MANTENIMIENTO CORRECTIVO CLIENTE',
      estado: 'Asignado',
      prioridad: 'Media',
      zona: 'BARBOSA',
      direccion: 'Cra 5 # 10-20',
      telefono: '3109876543',
      coordenadas: JSON.stringify({ lat: 5.9369, lng: -73.8120 }),
      tecnico_id: 'TEC-03',
      tecnico_nombre: 'DEYVIS ALONSO CHACON GUAI',
      fecha_creacion: '2026-10-14 14:00:00',
      fecha_programada: '2026-10-15',
      hora_programada: '10:30',
      sla_dias: 33,
      puntos: 1,
      evidencias: JSON.stringify(['https://images.unsplash.com/photo-1544717305-2782549b5136?w=100'])
    },
    {
      id: 'TK-OR-0002',
      numero: 'OR-0002',
      cliente: 'DIEGO ADRIEL GALVIS HERNANDEZ',
      tipo: 'CLIENTE',
      actividad: 'MANTENIMIENTO CORRECTIVO CLIENTE',
      estado: 'Auditar',
      prioridad: 'Alta',
      zona: 'CIMITARRA',
      direccion: 'Sector Comercio Cimitarra',
      telefono: '3158765432',
      coordenadas: JSON.stringify({ lat: 6.2721, lng: -73.9861 }),
      tecnico_id: 'TEC-04',
      tecnico_nombre: 'MAICOL PINZON HIGUITA',
      fecha_creacion: '2026-10-03 16:00:00',
      fecha_programada: '2026-10-17',
      hora_programada: '08:00',
      sla_dias: 44,
      puntos: 1,
      evidencias: JSON.stringify([
        'https://images.unsplash.com/photo-1544717305-2782549b5136?w=100',
        'https://images.unsplash.com/photo-1558494949-ef010cbdcc31?w=100'
      ])
    }
  ]

  // Agregar 9 tickets cerrados para completar exactamente los 14 de producción
  for (let i = 1; i <= 9; i++) {
    tickets.push({
      id: `TK-CERRADO-0${i}`,
      numero: `OR-010${i}`,
      cliente: `CLIENTE AUDITADO HISTORICO ${i}`,
      tipo: 'CLIENTE',
      actividad: 'REPARACION FIBRA OPTICA',
      estado: 'Cerrado',
      prioridad: 'Media',
      zona: 'BUCARAMANGA',
      direccion: `Calle ${i} # 12-30`,
      telefono: `311000000${i}`,
      coordenadas: null,
      tecnico_id: 'TEC-01',
      tecnico_nombre: 'DELBER EDILIO PARDO CORTE',
      fecha_creacion: `2026-10-0${i} 08:00:00`,
      fecha_programada: `2026-10-0${i}`,
      hora_programada: '10:00',
      sla_dias: 0,
      puntos: 1,
      evidencias: null
    })
  }

  for (const tk of tickets) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO tickets (
        ticket_id, numero_ticket, cliente_nombre, tipo_servicio, actividad, estado, prioridad, 
        zona, direccion, telefono, coordenadas, tecnico_id, tecnico_nombre, fecha_creacion, 
        fecha_programada, puntos, motivo_falla
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [
        tk.id, tk.numero, tk.cliente, tk.tipo, tk.actividad, tk.estado, tk.prioridad,
        tk.zona, tk.direccion ?? null, tk.telefono ?? null, tk.coordenadas ?? null, 
        tk.tecnico_id ?? null, tk.tecnico_nombre ?? null, tk.fecha_creacion, 
        tk.fecha_programada ?? null, tk.puntos, (tk as any).evidencias ?? null
      ]
    })
  }

  // 4. Torres / Nodos RF y Radios Canónicos desde catalogs_saneados.json (399 Nodos + 226 Radios)
  await db.execute('DELETE FROM rf_nodos')
  await db.execute('DELETE FROM rf_radios')

  const calcularUnii = (frec: number) => {
    if (frec >= 5050 && frec < 5350) return 'UNII-1/2A'
    if (frec >= 5350 && frec <= 5725) return 'UNII-2C DFS'
    if (frec > 5725 && frec <= 5850) return 'UNII-3'
    return 'UNII-5 / 6G'
  }

  let seededNodosCount = 0
  let seededRadiosCount = 0

  if (catalogs && Array.isArray(catalogs.Frecuencias_Nodos) && catalogs.Frecuencias_Nodos.length > 1) {
    const nodosMap = new Map<string, { id: string; nombre: string; municipio: string; tipo: string }>()

    if (catalogs.Infraestructura && Array.isArray(catalogs.Infraestructura) && catalogs.Infraestructura.length > 1) {
      for (const inf of catalogs.Infraestructura.slice(1)) {
        const activo = String(inf[14] || 'SI').toUpperCase() === 'SI'
        const nombre = String(inf[2] || '').trim().toUpperCase()
        if (!activo || !nombre) continue
        if (!nodosMap.has(nombre)) {
          nodosMap.set(nombre, {
            id: String(inf[0] || `INF-${nodosMap.size + 1}`).trim(),
            nombre,
            municipio: String(inf[1] || 'SANTANDER').trim().toUpperCase(),
            tipo: String(inf[4] || 'TORRE').trim().toUpperCase() || 'TORRE'
          })
        }
      }
    }

    const radioStmts: Array<{ sql: string; args: any[] }> = []
    for (const r of catalogs.Frecuencias_Nodos.slice(1)) {
      const radioId = String(r[0] || '').trim()
      const nodoNombre = String(r[1] || '').trim().toUpperCase()
      const apNombre = String(r[2] || '').trim().toUpperCase()
      const ancho = Number(r[3] || 20)
      const frec = Number(r[4] || 5180)
      const ref = String(r[7] || '').trim() || 'Estándar'
      const estadoRow = String(r[9] || 'ACTIVO').toUpperCase()
      const activo = String(r[10] || 'SI').toUpperCase() === 'NO' || estadoRow === 'INACTIVO' ? 'NO' : 'SI'
      if (!radioId || !nodoNombre || !apNombre || estadoRow === 'ELIMINADO') continue

      if (!nodosMap.has(nodoNombre)) {
        nodosMap.set(nodoNombre, {
          id: `NODO-${nodoNombre.replace(/[^A-Z0-9]/g, '_')}`,
          nombre: nodoNombre,
          municipio: 'SANTANDER',
          tipo: 'TORRE'
        })
      }

      const nodoInfo = nodosMap.get(nodoNombre)!
      radioStmts.push({
        sql: `INSERT OR REPLACE INTO rf_radios (
          radio_id, nodo_id, nodo_nombre, ap_ptp_nombre, frecuencia_mhz, ancho_mhz, banda_unii, tecnologia, activo
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        args: [radioId, nodoInfo.id, nodoNombre, apNombre, frec, ancho, calcularUnii(frec), ref, activo]
      })
    }

    const nodoStmts = Array.from(nodosMap.values()).map((n) => ({
      sql: 'INSERT OR IGNORE INTO rf_nodos (nodo_id, nombre, municipio, tipo) VALUES (?, ?, ?, ?)',
      args: [n.id, n.nombre, n.municipio, n.tipo]
    }))

    if (nodoStmts.length) await db.batch(nodoStmts, 'write')
    if (radioStmts.length) await db.batch(radioStmts, 'write')
    seededNodosCount = nodoStmts.length
    seededRadiosCount = radioStmts.length
  } else {
    const nodosSeed = [
      { id: 'NODO-PLAYON', nombre: 'TORRE PLAYON', municipio: 'EL PLAYON', tipo: 'TORRE' },
      { id: 'NODO-BARBOSA', nombre: 'NODO BARBOSA', municipio: 'BARBOSA', tipo: 'NODO-OFICINA' }
    ]
    for (const n of nodosSeed) {
      await db.execute({
        sql: 'INSERT OR REPLACE INTO rf_nodos (nodo_id, nombre, municipio, tipo) VALUES (?, ?, ?, ?)',
        args: [n.id, n.nombre, n.municipio, n.tipo]
      })
    }
    seededNodosCount = nodosSeed.length
  }

  // 5. Flota de Vehículos (Esquema Canónico OCA TICS: Motos, Camionetas y En Reserva)
  await db.execute('DELETE FROM flota_jornadas')
  await db.execute('DELETE FROM flota_tanqueadas')
  await db.execute('DELETE FROM flota_vehiculos')

  const vehiculos = [
    {
      id: 'VEH-01', placa: 'WXC-345', nombre: 'CAMIONETA FIBRA BARBOSA', modelo: 'Toyota Hilux 4x4 Diésel',
      tipo: 'CAMIONETA', zona: 'BARBOSA', tecId: 'TEC-01', tecNom: 'DELBER EDILIO PARDO CORTE',
      tecSecId: 'TEC-02', tecSecNom: 'ALFER MAURICIO GONZALEZ B', kmIni: 142000, kmAct: 142580
    },
    {
      id: 'VEH-02', placa: 'OPK-892', nombre: 'CAMIONETA NOC SAN GIL', modelo: 'Renault Duster 4x4',
      tipo: 'CAMIONETA', zona: 'SAN GIL', tecId: 'TEC-03', tecNom: 'DEYVIS ALONSO CHACON GUAI',
      tecSecId: null, tecSecNom: null, kmIni: 89100, kmAct: 89420
    },
    {
      id: 'VEH-03', placa: 'TTR-901', nombre: 'MOTO SOPORTE 01', modelo: 'Yamaha XTZ 150',
      tipo: 'MOTO', zona: 'BARBOSA', tecId: 'TEC-04', tecNom: 'MAICOL PINZON HIGUITA',
      tecSecId: null, tecSecNom: null, kmIni: 30800, kmAct: 31240
    },
    {
      id: 'VEH-04', placa: 'KLY-56D', nombre: 'MOTO SOPORTE 02', modelo: 'Honda XR 190L',
      tipo: 'MOTO', zona: 'CIMITARRA', tecId: 'TEC-02', tecNom: 'ALFER MAURICIO GONZALEZ B',
      tecSecId: null, tecSecNom: null, kmIni: 18200, kmAct: 18510
    },
    {
      id: 'VEH-05', placa: 'SMR-112', nombre: 'MOTO RESERVA BODEGA', modelo: 'Yamaha XTZ 125',
      tipo: 'MOTO', zona: 'BUCARAMANGA', tecId: 'SIN_ASIGNAR', tecNom: 'Sin Asignar',
      tecSecId: null, tecSecNom: null, kmIni: 25400, kmAct: 25400
    }
  ]

  for (const v of vehiculos) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO flota_vehiculos (
        vehiculo_id, placa, nombre_identificador, marca_modelo, tipo, zona_base,
        tecnico_id, tecnico_nombre, tecnico_secundario_id, tecnico_secundario_nombre,
        kilometraje_inicial, kilometraje_actual, activo
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      args: [
        v.id, v.placa, v.nombre, v.modelo, v.tipo, v.zona,
        v.tecId, v.tecNom, v.tecSecId, v.tecSecNom, v.kmIni, v.kmAct
      ]
    })
  }

  // Fecha de hoy en formato YYYY-MM-DD (Colombia)
  const hoy = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date())
  const mesPrefix = hoy.slice(0, 7)

  const jornadasSeed = [
    { id: 'JOR-001', veh: 'VEH-01', fecha: `${mesPrefix}-05`, tecId: 'TEC-01', tecNom: 'DELBER EDILIO PARDO CORTE', ini: 142000, fin: 142290, rec: 290, obs: 'Mantenimiento troncal Barbosa', est: 'CERRADA' },
    { id: 'JOR-002', veh: 'VEH-01', fecha: hoy, tecId: 'TEC-01', tecNom: 'DELBER EDILIO PARDO CORTE', ini: 142290, fin: 142580, rec: 290, obs: 'Ruta escuelas rurales', est: 'CERRADA' },
    { id: 'JOR-003', veh: 'VEH-02', fecha: `${mesPrefix}-08`, tecId: 'TEC-03', tecNom: 'DEYVIS ALONSO CHACON GUAI', ini: 89100, fin: 89420, rec: 320, obs: 'Soporte clientes San Gil', est: 'CERRADA' },
    { id: 'JOR-004', veh: 'VEH-03', fecha: `${mesPrefix}-10`, tecId: 'TEC-04', tecNom: 'MAICOL PINZON HIGUITA', ini: 30800, fin: 31150, rec: 350, obs: 'Instalaciones clientes Barbosa', est: 'CERRADA' },
    { id: 'JOR-005', veh: 'VEH-03', fecha: hoy, tecId: 'TEC-04', tecNom: 'MAICOL PINZON HIGUITA', ini: 31150, fin: null, rec: 0, obs: 'Salida a soporte en curso', est: 'ABIERTA' },
    { id: 'JOR-006', veh: 'VEH-04', fecha: `${mesPrefix}-12`, tecId: 'TEC-02', tecNom: 'ALFER MAURICIO GONZALEZ B', ini: 18200, fin: 18510, rec: 310, obs: 'Inspección nodo Cimitarra', est: 'CERRADA' }
  ]
  for (const j of jornadasSeed) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO flota_jornadas (
        jornada_id, vehiculo_id, fecha, tecnico_id, tecnico_nombre, km_inicial, km_final, recorrido, observaciones, estado
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      args: [j.id, j.veh, j.fecha, j.tecId, j.tecNom, j.ini, j.fin, j.rec, j.obs, j.est]
    })
  }

  const tanqueadasSeed = [
    { id: 'TAN-001', veh: 'VEH-01', fecha: `${mesPrefix}-05`, val: 180000, gal: 15.0, pgal: 12000, obs: 'EDS Terpel Barbosa' },
    { id: 'TAN-002', veh: 'VEH-02', fecha: `${mesPrefix}-08`, val: 145000, gal: 9.2, pgal: 15761, obs: 'EDS Primax San Gil' },
    { id: 'TAN-003', veh: 'VEH-03', fecha: `${mesPrefix}-10`, val: 55000, gal: 3.5, pgal: 15714, obs: 'EDS Biomax Barbosa' },
    { id: 'TAN-004', veh: 'VEH-04', fecha: `${mesPrefix}-12`, val: 48000, gal: 3.0, pgal: 16000, obs: 'EDS Cimitarra' }
  ]
  for (const t of tanqueadasSeed) {
    await db.execute({
      sql: `INSERT OR REPLACE INTO flota_tanqueadas (
        tanqueada_id, vehiculo_id, fecha, valor_cop, galones, precio_galon, observaciones
      ) VALUES (?, ?, ?, ?, ?, ?, ?)`,
      args: [t.id, t.veh, t.fecha, t.val, t.gal, t.pgal, t.obs]
    })
  }

  console.log(`✅ Base de datos sembrada con 14 tickets, ${seededNodosCount} nodos RF, ${seededRadiosCount} radios y 5 vehículos con bitácora`)
}

if (process.argv[1] && process.argv[1].endsWith('seed.ts')) {
  seedDb().catch(console.error)
}
