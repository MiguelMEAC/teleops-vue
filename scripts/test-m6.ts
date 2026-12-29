import fs from 'fs'
import os from 'os'
import path from 'path'
import {
  getQueueStorageKey,
  esErrorDeRed,
  listarColaOffline,
  encolarAccionOffline,
  sincronizarColaOffline,
  setOfflineQueueStorage,
  type OfflineActionItem,
  type StorageLike
} from '../src/services/offlineQueue.ts'

const realDbPath = path.resolve(process.cwd(), 'data/teleops_vue.db')
if (!fs.existsSync(realDbPath)) {
  console.error('❌ No existe data/teleops_vue.db.')
  process.exit(1)
}

const ts = Date.now()
const tmpDbPath = path.join(os.tmpdir(), `teleops_m6_test_${ts}.db`)
fs.copyFileSync(realDbPath, tmpDbPath)

process.env.TELEOPS_DB_PATH = tmpDbPath
process.env.TELEOPS_NO_AUTOSTART = '1'
process.env.REQUIRE_AUTH = 'true'
delete process.env.SMTP_HOST
delete process.env.SMTP_PORT
delete process.env.SMTP_USER
delete process.env.SMTP_PASS
delete process.env.SMTP_FROM

const { db } = await import('../server/db.ts')
const {
  hashPin,
  clearAuthStateForTests,
  setOtpDeliveryHookForTests,
  expireOtpForTests
} = await import('../server/auth.ts')
const { startServer } = await import('../server/index.ts')

const srv = await startServer(0)
const port = (srv.address() as any).port
const BASE = `http://127.0.0.1:${port}`

async function apiReq(method: string, urlPath: string, token?: string, body?: any) {
  const headers: Record<string, string> = { 'Content-Type': 'application/json' }
  if (token) headers['Authorization'] = `Bearer ${token}`
  const res = await fetch(`${BASE}${urlPath}`, {
    method,
    headers,
    body: body !== undefined ? JSON.stringify(body) : undefined
  })
  const text = await res.text()
  let json: any = null
  try { json = JSON.parse(text) } catch { json = { raw: text } }
  return { status: res.status, data: json, raw: text }
}

function assert(cond: unknown, msg: string) {
  if (!cond) throw new Error(`ASSERT FAIL: ${msg}`)
}

function listarVues(dir: string, acc: string[] = []): string[] {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name)
    if (entry.isDirectory()) listarVues(full, acc)
    else if (entry.name.endsWith('.vue')) acc.push(full)
  }
  return acc
}

const results: Array<{ name: string; pass: boolean; detail?: string; error?: string }> = []
async function runTest(name: string, fn: () => Promise<string | void>) {
  try {
    const detail = await fn()
    results.push({ name, pass: true, detail: detail || 'ok' })
  } catch (err: any) {
    results.push({ name, pass: false, error: err?.message || String(err) })
  }
}

try {
  // 1. Cola Offline multi-usuario y manejo 4xx vs fallo de red
  await runTest('1. offlineQueue.ts (aislamiento por email, esErrorDeRed 4xx vs red, sync FIFO sin bucle)', async () => {
    const mem = new Map<string, string>()
    const mockStorage: StorageLike = {
      getItem: k => mem.get(k) ?? null,
      setItem: (k, v) => { mem.set(k, v) },
      removeItem: k => { mem.delete(k) }
    }
    setOfflineQueueStorage(mockStorage)

    const keyA = getQueueStorageKey('TecA@OcaTics.com')
    const keyB = getQueueStorageKey('tecb@ocatics.com')
    assert(keyA === 'teleops_offline_queue_teca@ocatics.com', `Clave A inesperada: ${keyA}`)
    assert(keyA !== keyB, 'Las claves de cola por usuario deben estar aisladas')

    // Clasificación 4xx vs fallo de red
    assert(esErrorDeRed(new TypeError('Failed to fetch')) === true, 'TypeError Failed to fetch debe ser error de red')
    assert(esErrorDeRed({ status: 400, message: 'Bad Request' }) === false, 'HTTP 400 NO es error de red')
    assert(esErrorDeRed({ status: 401, message: 'Unauthorized' }) === false, 'HTTP 401 NO es error de red')
    assert(esErrorDeRed({ status: 403, message: 'Forbidden' }) === false, 'HTTP 403 NO es error de red')

    // Encolar acciones para A y B
    encolarAccionOffline('TecA@OcaTics.com', {
      tipo: 'confirmarVisita',
      ticketId: 'OR-1001',
      payload: { observacion: 'En sitio' }
    })
    encolarAccionOffline('TecA@OcaTics.com', {
      tipo: 'registrarNovedadVisita',
      ticketId: 'OR-1002',
      payload: { motivo: 'Sin acceso' }
    })
    encolarAccionOffline('TecA@OcaTics.com', {
      tipo: 'marcarAuditar',
      ticketId: 'OR-1003',
      payload: { solucion: 'OK' }
    })
    encolarAccionOffline('tecb@ocatics.com', {
      tipo: 'posponerTicket',
      ticketId: 'OR-2001',
      payload: { estadoDestino: 'POSPONER', motivoPendiente: 'Lluvia' }
    })

    assert(listarColaOffline('teca@ocatics.com').length === 3, 'Cola A debe tener 3 ítems')
    assert(listarColaOffline('tecb@ocatics.com').length === 1, 'Cola B debe tener 1 ítem')

    // Sync de A: 1º OK (2xx), 2º conflicto 403 (removido y reportado), 3º error de red (queda pendiente y detiene)
    const ejecutados: string[] = []
    const resSync = await sincronizarColaOffline('teca@ocatics.com', async (item: OfflineActionItem) => {
      ejecutados.push(item.ticketId)
      if (item.ticketId === 'OR-1001') return
      if (item.ticketId === 'OR-1002') {
        const err: any = new Error('Sin permiso 403')
        err.status = 403
        throw err
      }
      throw new TypeError('Failed to fetch')
    })

    assert(resSync.sincronizados === 1, `Esperado 1 sincronizado, llegó ${resSync.sincronizados}`)
    assert(resSync.conflictos.length === 1, `Esperado 1 conflicto 4xx, llegó ${resSync.conflictos.length}`)
    assert(resSync.pendientes === 1, `Esperado 1 pendiente tras corte de red, llegó ${resSync.pendientes}`)
    assert(listarColaOffline('teca@ocatics.com').length === 1 && listarColaOffline('teca@ocatics.com')[0].ticketId === 'OR-1003',
      'Solo OR-1003 debe permanecer pendiente en cola A')
    assert(listarColaOffline('tecb@ocatics.com').length === 1 && listarColaOffline('tecb@ocatics.com')[0].ticketId === 'OR-2001',
      'Cola B no debe verse afectada al sincronizar A')

    setOfflineQueueStorage(null)
    return `aislamiento A/B ok, sync=${resSync.sincronizados}, conflictos4xx=${resSync.conflictos.length}, pendientesRed=${resSync.pendientes}`
  })

  // Semilla de usuario OTP en copia temporal
  clearAuthStateForTests()
  const otpEmail = 'otp.m6@ocatics.test'
  await db.execute({
    sql: `INSERT OR REPLACE INTO usuarios (email, nombre, rol, activo, fecha_creacion, pin)
          VALUES (?, 'Usuario OTP M6', 'ADMIN', 'SI', datetime('now'), ?)`,
    args: [otpEmail, hashPin('123456')]
  })

  // 2. Ciclo OTP feliz + respuesta neutra sin código + uso único
  await runTest('2. OTP solicitud neutra (sin código en HTTP), verificación exitosa y uso único', async () => {
    let capturedCode = ''
    setOtpDeliveryHookForTests((email, code) => {
      if (email === otpEmail) capturedCode = code
    })

    const rSol = await apiReq('POST', '/api/auth/otp/solicitar', undefined, { email: otpEmail })
    assert(rSol.status === 200 && rSol.data?.ok === true, `Solicitud OTP falló: ${rSol.status} ${rSol.raw}`)
    assert(/^\d{6}$/.test(capturedCode), `Código capturado inválido: ${capturedCode}`)
    assert(!rSol.raw.includes(capturedCode), 'SEGURIDAD: El código OTP apareció en la respuesta HTTP!')

    const rVer = await apiReq('POST', '/api/auth/otp/verificar', undefined, { email: otpEmail, codigo: capturedCode })
    assert(rVer.status === 200 && rVer.data?.ok && rVer.data?.token, `Verificación OTP falló: ${rVer.status} ${rVer.raw}`)

    const rMe = await apiReq('GET', '/api/auth/me', rVer.data.token)
    assert(rMe.status === 200 && rMe.data?.usuario?.email === otpEmail, 'Token HMAC emitido por OTP no autenticó /auth/me')

    // Reintento del mismo código (uso único)
    const rReuse = await apiReq('POST', '/api/auth/otp/verificar', undefined, { email: otpEmail, codigo: capturedCode })
    assert(rReuse.status === 401, `Reuso de OTP debió fallar con 401, llegó ${rReuse.status}`)

    return `OTP 6 dígitos oculto en HTTP, sesión HMAC válida y reuso bloqueado (401)`
  })

  // 3. Expiración OTP y bloqueo por intentos fallidos (429)
  await runTest('3. OTP expiración (401) y bloqueo por 5 intentos fallidos (429)', async () => {
    let codeExp = ''
    setOtpDeliveryHookForTests((_e, c) => { codeExp = c })

    const r1 = await apiReq('POST', '/api/auth/otp/solicitar', undefined, { email: otpEmail })
    assert(r1.status === 200 && /^\d{6}$/.test(codeExp), 'No se generó OTP para test expiración')
    expireOtpForTests(otpEmail)

    const rExp = await apiReq('POST', '/api/auth/otp/verificar', undefined, { email: otpEmail, codigo: codeExp })
    assert(rExp.status === 401, `OTP expirado debió devolver 401, llegó ${rExp.status}`)

    // Bloqueo por 5 intentos erróneos
    clearAuthStateForTests()
    let codeLock = ''
    setOtpDeliveryHookForTests((_e, c) => { codeLock = c })
    const r2 = await apiReq('POST', '/api/auth/otp/solicitar', undefined, { email: otpEmail })
    assert(r2.status === 200 && /^\d{6}$/.test(codeLock), 'No se generó OTP para test bloqueo')

    const wrongCode = codeLock === '000000' ? '999999' : '000000'
    let got429 = false
    for (let i = 0; i < 6; i++) {
      const rw = await apiReq('POST', '/api/auth/otp/verificar', undefined, { email: otpEmail, codigo: wrongCode })
      if (rw.status === 429) {
        got429 = true
        break
      }
    }
    assert(got429, 'Debió responder 429 tras exceder intentos fallidos de OTP')

    // Incluso con el código original ya debe estar invalidado
    const rAfterLock = await apiReq('POST', '/api/auth/otp/verificar', undefined, { email: otpEmail, codigo: codeLock })
    assert(rAfterLock.status === 401 || rAfterLock.status === 429, `OTP bloqueado debió rechazar código original, llegó ${rAfterLock.status}`)

    return `expiración 401 + bloqueo 429 e invalidación verificados`
  })

  // 4. Modo producción sin SMTP responde 503
  await runTest('4. OTP en NODE_ENV=production sin SMTP responde 503', async () => {
    clearAuthStateForTests()
    setOtpDeliveryHookForTests(null)
    const prevEnv = process.env.NODE_ENV
    process.env.NODE_ENV = 'production'
    try {
      const r503 = await apiReq('POST', '/api/auth/otp/solicitar', undefined, { email: otpEmail })
      assert(r503.status === 503, `Esperado 503 en production sin SMTP, llegó ${r503.status} (${r503.raw})`)
      return `503 en NODE_ENV=production sin SMTP verificado`
    } finally {
      if (prevEnv === undefined) delete process.env.NODE_ENV
      else process.env.NODE_ENV = prevEnv
    }
  })

  // 5. Escaneo global 0 prompt/confirm en src/**/*.vue
  await runTest('5. Escaneo estático global src/**/*.vue: 0 usos de window.prompt / window.confirm', async () => {
    const vues = listarVues(path.resolve(process.cwd(), 'src'))
    const rx = /\b(?:window\.)?(?:prompt|confirm)\s*\(/
    const hallazgos: string[] = []
    for (const full of vues) {
      const rel = path.relative(process.cwd(), full).replace(/\\/g, '/')
      const lines = fs.readFileSync(full, 'utf8').split(/\r?\n/)
      lines.forEach((line, idx) => {
        if (rx.test(line)) hallazgos.push(`${rel}:${idx + 1}`)
      })
    }
    assert(hallazgos.length === 0, `Hallazgos prompt/confirm en src/**/*.vue: ${hallazgos.join(', ')}`)
    return `0 usos de prompt/confirm en ${vues.length} archivos .vue`
  })

  const passed = results.filter(r => r.pass).length
  const failed = results.length - passed
  console.log(`\n=== RESULTADOS SUITE M6 (${passed}/${results.length} PASS) ===`)
  for (const r of results) {
    console.log(`${r.pass ? '✅ PASS' : '❌ FAIL'} | ${r.name} — ${r.pass ? r.detail : r.error}`)
  }
  if (failed > 0) process.exitCode = 1
} finally {
  setOtpDeliveryHookForTests(null)
  srv.close()
  try { fs.unlinkSync(tmpDbPath) } catch {}
}
