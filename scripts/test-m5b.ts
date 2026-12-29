import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import {
  EVENTOS_DESPACHO,
  obtenerBadgeEvento,
  sanitizarUrlEvidencia,
  extraerListaEvidencias
} from '../src/utils/eventDisplay'

const ROOT = path.resolve(process.cwd())

function testEventosYBadges() {
  assert.equal(EVENTOS_DESPACHO.length, 18, 'Deben existir los 18 eventos canónicos de despacho')

  const realesBackend = [
    'CREACION',
    'PROGRAMADO',
    'REPROGRAMADO',
    'VISITA_CONFIRMADA',
    'VISITA_NOVEDAD',
    'POSPOSICION_PREVENTIVA',
    'VISITA_PARCIAL_PENDIENTE',
    'FALTA_MATERIAL',
    'AUDITORIA_SOLICITADA',
    'RECHAZO_DOCUMENTAL',
    'RECHAZO_REPROGRAMAR',
    'SUBSANACION_EVIDENCIAS',
    'AUDITORIA_APROBADA',
    'CIERRE_AUDITADO',
    'CIERRE',
    'CIERRE_JORNADA_7PM',
    'CANCELACION_ADMIN',
    'CAMBIO_ESTADO_ADMIN'
  ]

  for (const ev of realesBackend) {
    const b = obtenerBadgeEvento(ev)
    assert.ok(b.etiqueta.length > 2, `Etiqueta vacía para ${ev}`)
    assert.ok(!b.etiqueta.includes('_'), `Etiqueta con guion bajo crudo en ${ev}: ${b.etiqueta}`)
    assert.ok(b.clases.includes('bg-') && b.clases.includes('text-'), `Clases inválidas en ${ev}`)
  }

  // Aliases heredados
  assert.equal(obtenerBadgeEvento('CONFIRMACION_VISITA').codigo, 'VISITA_CONFIRMADA')
  assert.equal(obtenerBadgeEvento('RECHAZO_ACTIVIDAD_INCOMPLETA').codigo, 'RECHAZO_REPROGRAMAR')
  assert.equal(obtenerBadgeEvento('CANCELAR_TICKET').codigo, 'CANCELACION_ADMIN')

  // Fallback seguro sin guiones bajos
  const fb = obtenerBadgeEvento('EVENTO_DESCONOCIDO_CAMPO')
  assert.ok(!fb.etiqueta.includes('_'), `Fallback no debe mostrar guiones bajos: ${fb.etiqueta}`)
  assert.equal(fb.etiqueta, 'Evento desconocido campo')

  const vacio = obtenerBadgeEvento('')
  assert.equal(vacio.etiqueta, 'Evento operativo')

  console.log('  [PASS] 1. obtenerBadgeEvento (18 eventos reales, aliases y fallback sin guiones bajos)')
}

function testSanitizacionUrls() {
  assert.equal(sanitizarUrlEvidencia('/uploads/a.png'), '/uploads/a.png')
  assert.equal(sanitizarUrlEvidencia('https://cdn.ocatics.com/foto.jpg'), 'https://cdn.ocatics.com/foto.jpg')
  assert.equal(sanitizarUrlEvidencia('http://localhost:3001/uploads/acta.pdf'), 'http://localhost:3001/uploads/acta.pdf')

  // Bloqueos de seguridad
  assert.equal(sanitizarUrlEvidencia('javascript:alert(1)'), null)
  assert.equal(sanitizarUrlEvidencia('JAVASCRIPT:void(0)'), null)
  assert.equal(sanitizarUrlEvidencia('data:image/svg+xml;base64,PHN2Zz4='), null)
  assert.equal(sanitizarUrlEvidencia('vbscript:msgbox(1)'), null)
  assert.equal(sanitizarUrlEvidencia('/uploads/../../etc/passwd'), null)
  assert.equal(sanitizarUrlEvidencia(''), null)
  assert.equal(sanitizarUrlEvidencia(null), null)

  console.log('  [PASS] 2. sanitizarUrlEvidencia (permite /uploads y http/https; bloquea javascript:/data:/traversal)')
}

function testExtraerListaEvidencias() {
  // CSV + filtrado de maliciosos + deduplicación
  const csv = '/uploads/foto1.png, https://example.com/acta.PDF?v=2, javascript:alert(1), /uploads/foto1.png'
  const resCsv = extraerListaEvidencias(csv)
  assert.equal(resCsv.length, 2)
  assert.equal(resCsv[0].tipo, 'imagen')
  assert.equal(resCsv[0].url, '/uploads/foto1.png')
  assert.equal(resCsv[1].tipo, 'pdf')

  // JSON array
  const jsonStr = JSON.stringify(['/uploads/img.webp', 'https://example.com/doc.pdf', 'data:text/html,xss'])
  const resJson = extraerListaEvidencias(jsonStr)
  assert.equal(resJson.length, 2)
  assert.equal(resJson[0].tipo, 'imagen')
  assert.equal(resJson[1].tipo, 'pdf')

  // Array directo
  const resArr = extraerListaEvidencias(['/uploads/ev.jpg', '/uploads/reporte.pdf'])
  assert.equal(resArr.length, 2)
  assert.equal(resArr[0].nombre, 'ev.jpg')
  assert.equal(resArr[1].nombre, 'reporte.pdf')

  // Vacío
  assert.deepEqual(extraerListaEvidencias(''), [])
  assert.deepEqual(extraerListaEvidencias(null), [])
  assert.deepEqual(extraerListaEvidencias(undefined), [])

  console.log('  [PASS] 3. extraerListaEvidencias (CSV, JSON array, Array, PDF vs imagen y vacío)')
}

function listarArchivosRecursivo(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) {
      listarArchivosRecursivo(full, acc)
    } else if (/\.(vue|ts)$/.test(entry.name)) {
      acc.push(full)
    }
  }
  return acc
}

function testEscaneoPromptConfirm() {
  const rxDialogoNativo = /\b(?:window\.)?(?:prompt|confirm)\s*\(/g
  const objetivosM5B = [
    'src/components/modals/SmartHubModal.vue',
    'src/components/modals/EvidenceGallery.vue',
    'src/views/AuditoriaView.vue',
    'src/views/CatalogosView.vue',
    'src/components/catalogos/CatalogEntityModal.vue',
    'src/views/ProgramacionView.vue'
  ]

  for (const rel of objetivosM5B) {
    const full = path.join(ROOT, rel)
    assert.ok(fs.existsSync(full), `Falta archivo objetivo: ${rel}`)
    const contenido = fs.readFileSync(full, 'utf8')
    const matches = contenido.match(rxDialogoNativo) || []
    assert.equal(
      matches.length,
      0,
      `Se encontraron ${matches.length} usos de prompt/confirm en ${rel}: ${matches.join(', ')}`
    )
  }

  // Reporte informativo de otras vistas para M5C
  const todosSrc = listarArchivosRecursivo(path.join(ROOT, 'src'))
  const residuales: string[] = []
  for (const full of todosSrc) {
    const rel = path.relative(ROOT, full).replace(/\\/g, '/')
    if (objetivosM5B.includes(rel)) continue
    const lineas = fs.readFileSync(full, 'utf8').split(/\r?\n/)
    lineas.forEach((linea, idx) => {
      if (/\b(?:window\.)?(?:prompt|confirm)\s*\(/.test(linea)) {
        residuales.push(`${rel}:${idx + 1}`)
      }
    })
  }

  console.log('  [PASS] 4. Escaneo estático M5B: 0 usos de window.prompt / window.confirm en los 6 archivos objetivo')
  console.log(`  [INFO] Residuales en otras vistas (para M5C): ${residuales.length}${residuales.length ? ' -> ' + residuales.join(', ') : ''}`)
}

function run() {
  console.log('=== Suite M5B (Modales Estructurados, Evidencias UI y Bitácora Global) ===')
  testEventosYBadges()
  testSanitizacionUrls()
  testExtraerListaEvidencias()
  testEscaneoPromptConfirm()
  console.log('=== RESULTADO M5B: 4/4 PASS ===')
}

run()
