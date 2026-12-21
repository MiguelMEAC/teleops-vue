import fs from 'fs'
import path from 'path'

const distGasDir = path.resolve(process.cwd(), 'dist-gas')

if (!fs.existsSync(distGasDir)) {
  fs.mkdirSync(distGasDir, { recursive: true })
}

// Rename dist-gas/index.html to dist-gas/Index.html (GAS standard casing)
const indexLower = path.join(distGasDir, 'index.html')
const indexUpper = path.join(distGasDir, 'Index.html')
if (fs.existsSync(indexLower)) {
  fs.renameSync(indexLower, indexUpper)
}

// 1. Create Code.gs entrypoint for GAS web app
const codeGsContent = `// TeleOps OCA TICS - Entrada Google Apps Script WebApp
function doGet(e) {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle('TeleOps · OCA TICS S.A.S.')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL)
    .addMetaTag('viewport', 'width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no');
}

function teleopsCall_(fnName, args) {
  var g = typeof globalThis !== 'undefined' ? globalThis : this;
  var fn = g && g[fnName];
  if (typeof fn !== 'function') {
    throw new Error('Funcion de backend GAS no disponible: ' + fnName);
  }
  return fn.apply(null, args || []);
}

function obtenerCatalogosCompletos_() {
  var keys = ['Clientes', 'Escuelas', 'Infraestructura', 'Actividades', 'Materiales', 'Tecnicos', 'Usuarios'];
  var out = {};
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i];
    try {
      out[k] = typeof tableCachedO1_ === 'function' ? (tableCachedO1_(k, 300) || []) : teleopsCall_('obtenerCatalogo', [k]);
    } catch (_) {
      out[k] = [];
    }
  }
  return { ok: true, catalogos: out };
}

// Endpoint puente para API en Apps Script (Paridad completa GasApiAdapter)
function ejecutarApi(modulo, accion, payloadJson) {
  try {
    var payload = payloadJson ? (typeof payloadJson === 'string' ? JSON.parse(payloadJson) : payloadJson) : {};
    var p = payload || {};
    var g = typeof globalThis !== 'undefined' ? globalThis : this;

    if (modulo === 'tickets') {
      if (accion === 'obtenerMesa') {
        if (typeof g.listarTicketsPaginado === 'function') {
          var pg = g.listarTicketsPaginado({ pagina: 1, limite: 250 });
          return JSON.stringify(pg && pg.tickets ? pg.tickets : []);
        }
        return JSON.stringify(teleopsCall_('obtenerDatosMesaTickets', []));
      }
      if (accion === 'crearTicket') return JSON.stringify(teleopsCall_('crearTicket', [p]));
      if (accion === 'programar') {
        if (typeof g.programarTicket === 'function') {
          return JSON.stringify(g.programarTicket({
            ticketId: p.ticketId,
            tecnicoIds: p.tecnicoIds || (p.tecnicoId ? [p.tecnicoId] : []),
            fecha: p.fecha,
            hora: p.hora || '08:00'
          }));
        }
        return JSON.stringify(teleopsCall_('programarVisitaTicket', [p.ticketId, p.tecnicoId, p.fecha]));
      }
      if (accion === 'cerrar') return JSON.stringify(teleopsCall_('cerrarTicket', [p]));
      if (accion === 'rechazar') return JSON.stringify(teleopsCall_('rechazarTicketJefe', [p.ticketId, p.motivo || '', p.evidenciasUrl || '', p.tipoRechazo || '', p.archivos || []]));
      if (accion === 'auditar') return JSON.stringify(teleopsCall_('marcarComoAuditar', [p.ticketId, p]));
      if (accion === 'actualizarPrioridadLote') return JSON.stringify(teleopsCall_('actualizarPrioridadTicketsLote', [p.ticketIds || [], p.prioridad]));
    }

    if (modulo === 'bodega') {
      if (accion === 'obtenerResumen') {
        if (typeof g.obtenerResumenBodega_ === 'function') return JSON.stringify(g.obtenerResumenBodega_(p));
        return JSON.stringify(teleopsCall_('listarDespachosBodega', [p]));
      }
      if (accion === 'listarDespachos') return JSON.stringify(teleopsCall_('listarDespachosBodega', [p]));
      if (accion === 'reportarFaltaMaterial') return JSON.stringify(teleopsCall_('reportarFaltaMaterial', [p.ticketId, p.motivo || 'Falta material en bodega']));
      if (accion === 'guardarConfig') {
        if (typeof g.guardarConfigNotificacionesBodega === 'function') return JSON.stringify(g.guardarConfigNotificacionesBodega(p));
        return JSON.stringify(teleopsCall_('guardarConfigBodega_', [p]));
      }
    }

    if (modulo === 'frecuencias') {
      if (accion === 'obtenerTorres') {
        if (typeof g.obtenerResumenNodosFrecuencias === 'function') return JSON.stringify(g.obtenerResumenNodosFrecuencias());
        return JSON.stringify(teleopsCall_('obtenerNodosInfraestructura', []));
      }
      if (accion === 'crearNodoInfraestructuraRF') return JSON.stringify(teleopsCall_('crearNodoInfraestructuraRF', [p]));
      if (accion === 'obtenerEspectro') {
        if (typeof g.obtenerFrecuenciasPorNodo === 'function') return JSON.stringify(g.obtenerFrecuenciasPorNodo(p.torreId || p.torre || p.nodo_nombre || ''));
        return JSON.stringify(teleopsCall_('obtenerDatosFrecuenciasNodos', []));
      }
      if (accion === 'guardarFrecuenciaNodo' || accion === 'guardarRadio') return JSON.stringify(teleopsCall_('guardarFrecuenciaNodo', [p]));
      if (accion === 'cambiarEstadoRadioAP') return JSON.stringify(teleopsCall_('cambiarEstadoRadioAP', [p.radioId || p.frecuencia_id]));
      if (accion === 'eliminarFrecuenciaNodo') return JSON.stringify(teleopsCall_('eliminarRadioAP', [p.radioId || p.frecuencia_id]));
    }

    if (modulo === 'flota') {
      if (accion === 'obtenerVehiculos') {
        if (typeof g.listarVehiculosFlota === 'function') return JSON.stringify(g.listarVehiculosFlota());
        return JSON.stringify(teleopsCall_('obtenerVehiculosFlota', []));
      }
      if (accion === 'guardarVehiculo') return JSON.stringify(teleopsCall_('guardarVehiculoFlota', [p]));
      if (accion === 'darDeBajaVehiculo') return JSON.stringify(teleopsCall_('desactivarVehiculoFlota', [p.vehiculoId || p.vehiculo_id]));
      if (accion === 'registrarKmInicial') return JSON.stringify(teleopsCall_('registrarKmInicialFlota', [p]));
      if (accion === 'registrarKmFinal') return JSON.stringify(teleopsCall_('registrarKmFinalFlota', [p]));
      if (accion === 'registrarTanqueada') return JSON.stringify(teleopsCall_('registrarTanqueadaFlota', [p]));
      if (accion === 'obtenerHistorialVehiculo') return JSON.stringify(teleopsCall_('obtenerHistorialVehiculoFlota', [p.vehiculoId || p.vehiculo_id]));
      if (accion === 'eliminarJornada') return JSON.stringify(teleopsCall_('eliminarJornadaKmFlota', [p.jornadaId || p.registroId]));
      if (accion === 'eliminarTanqueada') return JSON.stringify(teleopsCall_('eliminarTanqueadaFlota', [p.tanqueadaId || p.id]));
      if (accion === 'obtenerReporteGlobal') return JSON.stringify(teleopsCall_('obtenerResumenFlotaCombustible', [p.desde, p.hasta]));
    }

    if (modulo === 'catalogos') {
      if (accion === 'obtenerTecnicos') return JSON.stringify(teleopsCall_('obtenerTecnicosParaFlota', []));
      if (accion === 'obtenerCatalogos' || accion === 'obtenerTodos') return JSON.stringify(obtenerCatalogosCompletos_());
      if (accion === 'crearCliente') {
        if (typeof g.guardarEntidadAdmin === 'function') return JSON.stringify(g.guardarEntidadAdmin('Clientes', p));
        return JSON.stringify(teleopsCall_('registrarNuevoCliente', [p]));
      }
    }

    if (modulo === 'reportes') {
      if (accion === 'reportePuntosTecnicos') {
        var ranking = teleopsCall_('reportePuntosTecnicos', [p]);
        return JSON.stringify({ ok: true, ranking: ranking, totalTecnicos: Array.isArray(ranking) ? ranking.length : 0 });
      }
    }

    throw new Error('Ruta de API no soportada: ' + modulo + ':' + accion);
  } catch (err) {
    return JSON.stringify({ ok: false, error: err && err.message ? err.message : String(err) });
  }
}
`
fs.writeFileSync(path.join(distGasDir, 'Code.gs'), codeGsContent, 'utf-8')

// 2. Write appsscript.json
const appsscriptJson = {
  timeZone: "America/Bogota",
  dependencies: {},
  exceptionLogging: "STACKDRIVER",
  runtimeVersion: "V8",
  webapp: {
    executeAs: "USER_DEPLOYING",
    access: "ANYONE"
  }
}
fs.writeFileSync(path.join(distGasDir, 'appsscript.json'), JSON.stringify(appsscriptJson, null, 2), 'utf-8')

// 3. Write .clasp.json pointing strictly to Sandbox
const claspJson = {
  scriptId: "1ApC-fnN4QJZ8NESP6xLl5_GsdpgczCaEl8SClOaWIJ9k0YAcgiWikfTB",
  rootDir: "",
  scriptExtensions: [".js", ".gs"],
  htmlExtensions: [".html"],
  jsonExtensions: [".json"],
  filePushOrder: [],
  skipSubdirectories: false
}
fs.writeFileSync(path.join(distGasDir, '.clasp.json'), JSON.stringify(claspJson, null, 2), 'utf-8')

console.log('✅ Archivos GAS listos en dist-gas (Index.html, Code.gs, appsscript.json, .clasp.json)')
