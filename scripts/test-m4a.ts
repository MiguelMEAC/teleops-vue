import {
  formatearEstadoLegible,
  obtenerBadgeEstado,
  normalizarPrioridad,
  obtenerPasoStepper,
  type EstadoTicketCanonico
} from '../src/utils/ticketDisplay.ts'

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`)
}

const ESTADOS_11: EstadoTicketCanonico[] = [
  'Creado',
  'Programado',
  'Pendiente',
  'POSPONER',
  'EN_ESPERA',
  'PENDIENTE_REPROGRAMACION',
  'REVISOR_SOPORTE',
  'DEBUILT_PENDIENTE',
  'Auditar',
  'Cerrado',
  'Cancelado'
]

const RAW_UNDERSCORE_RE = /_/

const results: Array<{ name: string; pass: boolean; detail?: string; error?: string }> = []
function test(name: string, fn: () => string | void) {
  try {
    const detail = fn()
    results.push({ name, pass: true, detail: detail || 'ok' })
  } catch (err: any) {
    results.push({ name, pass: false, error: err?.message || String(err) })
  }
}

test('1. formatearEstadoLegible cubre los 11 estados sin guiones bajos ni vacíos', () => {
  for (const est of ESTADOS_11) {
    const out = formatearEstadoLegible(est)
    assert(out.length > 0, `Vacío para ${est}`)
    assert(!RAW_UNDERSCORE_RE.test(out), `Contiene guión bajo para ${est}: "${out}"`)
    assert(out !== 'POSPONER', `POSPONER quedó crudo: "${out}"`)
  }
  return '11/11 estados legibles'
})

test('2. obtenerBadgeEstado devuelve etiqueta legible y clases Tailwind válidas', () => {
  for (const est of ESTADOS_11) {
    const b = obtenerBadgeEstado(est)
    assert(b.etiqueta.length > 0 && !RAW_UNDERSCORE_RE.test(b.etiqueta), `Etiqueta badge inválida en ${est}`)
    assert(b.clases.includes('bg-') && b.clases.includes('text-'), `Clases inválidas en ${est}: ${b.clases}`)
    assert(b.punto.includes('bg-'), `Punto inválido en ${est}: ${b.punto}`)
  }
  return '11/11 badges OK'
})

test('3. obtenerPasoStepper posiciona los 11 estados sin colapsar extendidos a Creado (paso 1)', () => {
  assert(obtenerPasoStepper('Creado').paso === 1, 'Creado debe ser paso 1')
  for (const est of ['Programado', 'Pendiente', 'POSPONER', 'EN_ESPERA', 'PENDIENTE_REPROGRAMACION'] as const) {
    const s = obtenerPasoStepper(est)
    assert(s.paso === 2, `${est} debe mapear a paso 2, fue ${s.paso}`)
  }
  for (const est of ['Auditar', 'REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'] as const) {
    const s = obtenerPasoStepper(est)
    assert(s.paso === 3, `${est} debe mapear a paso 3, fue ${s.paso}`)
  }
  assert(obtenerPasoStepper('Cerrado').paso === 4 && obtenerPasoStepper('Cerrado').esFinal, 'Cerrado -> paso 4 final')
  assert(obtenerPasoStepper('Cancelado').paso === 4 && obtenerPasoStepper('Cancelado').esCancelado, 'Cancelado -> paso 4 cancelado')
  return '11/11 pasos de stepper verificados'
})

test('4. normalizarPrioridad unifica mayúsculas, tildes y defaults', () => {
  const casos: Array<[string, string]> = [
    ['CRITICA', 'Crítica'],
    ['Crítica', 'Crítica'],
    ['critica', 'Crítica'],
    ['ALTA', 'Alta'],
    ['Alta', 'Alta'],
    ['media', 'Media'],
    ['MEDIA', 'Media'],
    ['baja', 'Baja'],
    ['BAJA', 'Baja'],
    ['', 'Media']
  ]
  for (const [inp, expected] of casos) {
    const p = normalizarPrioridad(inp)
    assert(p.etiqueta === expected, `Prioridad "${inp}" -> "${p.etiqueta}", esperado "${expected}"`)
    assert(p.clases.includes('bg-') && p.punto.includes('bg-'), `Estilos incompletos para "${inp}"`)
  }
  assert(normalizarPrioridad('CRITICA').punto.includes('animate-pulse'), 'Crítica debe tener punto pulsante')
  return `${casos.length}/${casos.length} variantes de prioridad normalizadas`
})

const passed = results.filter(r => r.pass).length
const failed = results.filter(r => !r.pass).length
console.log(JSON.stringify({ passed, failed, results }, null, 2))
if (failed > 0) process.exit(1)
