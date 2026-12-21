import fs from 'fs'
import path from 'path'
import { validarCoordenadas, extraerCoordenadas, esIpv4ValidaOVacia } from '../src/utils/geoCoords.ts'

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`)
}

const results: Array<{ name: string; pass: boolean; detail?: string; error?: string }> = []
function test(name: string, fn: () => string | void) {
  try {
    const detail = fn()
    results.push({ name, pass: true, detail: detail || 'ok' })
  } catch (err: any) {
    results.push({ name, pass: false, error: err?.message || String(err) })
  }
}

// 1. Validación estricta de coordenadas del Mini-Mapa
test('1. geoCoords: Santander válidas, 0/-73.1 válida, rechaza (0,0), NaN, vacíos y fuera de rango', () => {
  const sant = validarCoordenadas(6.9306, -73.6177)
  assert(sant && sant.lat === 6.9306 && sant.lng === -73.6177, 'Coordenadas Santander válidas')

  const ecuador = validarCoordenadas(0, -73.1)
  assert(ecuador && ecuador.lat === 0 && ecuador.lng === -73.1, 'lat=0 con lng=-73.1 debe ser válida (no falsy)')

  const strCoords = extraerCoordenadas('6.21, -73.54')
  assert(strCoords && strCoords.lat === 6.21 && strCoords.lng === -73.54, 'String "lat, lng" válido')

  const objCoords = extraerCoordenadas({ lat: 0, lng: -73.1 })
  assert(objCoords && objCoords.lat === 0 && objCoords.lng === -73.1, 'Objeto {lat:0, lng:-73.1} válido')

  assert(validarCoordenadas(0, 0) === null, '(0, 0) debe rechazarse')
  assert(validarCoordenadas(NaN, -73.1) === null, 'NaN debe rechazarse')
  assert(validarCoordenadas('', '') === null, 'Vacíos deben rechazarse')
  assert(validarCoordenadas(null, undefined) === null, 'null/undefined deben rechazarse')
  assert(validarCoordenadas(95, -73.1) === null, 'lat > 90 debe rechazarse')
  assert(validarCoordenadas(6.2, -190) === null, 'lng < -180 debe rechazarse')
  assert(validarCoordenadas(999, 999) === null, '999, 999 debe rechazarse')

  return '11/11 casos límite de coordenadas OK'
})

// 2. Validación IPv4 para RF ip_antena
test('2. esIpv4ValidaOVacia valida IPv4 y vacío correctamente', () => {
  assert(esIpv4ValidaOVacia('') === true, 'Vacío permitido')
  assert(esIpv4ValidaOVacia('10.10.1.25') === true, 'IPv4 válida')
  assert(esIpv4ValidaOVacia('192.168.0.1') === true, 'IPv4 privada válida')
  assert(esIpv4ValidaOVacia('999.1.1.1') === false, 'Octeto > 255 rechazado')
  assert(esIpv4ValidaOVacia('abc.def') === false, 'Texto no IP rechazado')
  return '5/5 validaciones IPv4 OK'
})

// 3. Escaneo estático en templates de src/views/*.vue y src/components/**/*.vue: 0 códigos crudos impresos
test('3. Escaneo estático en templates .vue: cero códigos internos con guión bajo impresos al usuario', () => {
  const srcRoot = path.resolve(process.cwd(), 'src')
  const vueFiles: string[] = []
  const walk = (dir: string) => {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const full = path.join(dir, entry.name)
      if (entry.isDirectory()) walk(full)
      else if (entry.name.endsWith('.vue')) vueFiles.push(full)
    }
  }
  walk(srcRoot)

  const RAW_VISIBLE_RE = />\s*[^<{]*\b(PENDIENTE_REPROGRAMACION|REVISOR_SOPORTE|DEBUILT_PENDIENTE|EN_ESPERA)\b/
  const violations: string[] = []
  for (const f of vueFiles) {
    const raw = fs.readFileSync(f, 'utf8')
    const tplMatch = raw.match(/<template>([\s\S]*?)<\/template>/)
    if (!tplMatch) continue
    const tplLines = tplMatch[1].split(/\r?\n/)
    tplLines.forEach((ln, idx) => {
      if (RAW_VISIBLE_RE.test(ln)) {
        violations.push(`${path.relative(srcRoot, f)}:L${idx + 1}: ${ln.trim()}`)
      }
    })
  }
  assert(violations.length === 0, `Estados crudos en template: ${violations.join(' | ')}`)
  return `${vueFiles.length} archivos .vue escaneados, 0 estados crudos visibles`
})

const passed = results.filter(r => r.pass).length
const failed = results.filter(r => !r.pass).length
console.log(JSON.stringify({ passed, failed, results }, null, 2))
if (failed > 0) process.exit(1)
