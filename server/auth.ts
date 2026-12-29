import crypto from 'crypto'
import fs from 'fs'
import net from 'net'
import path from 'path'
import tls from 'tls'
import type { Request, Response, NextFunction } from 'express'
import { db } from './db'

export type RolTeleOps =
  | 'ADMIN'
  | 'JEFE_SOPORTE'
  | 'JEFE_NOC'
  | 'PROGRAMACION'
  | 'SOPORTE'
  | 'NOC'
  | 'TECNICO'
  | 'BODEGA'

export const ROLES_VALIDOS: RolTeleOps[] = [
  'ADMIN',
  'JEFE_SOPORTE',
  'JEFE_NOC',
  'PROGRAMACION',
  'SOPORTE',
  'NOC',
  'TECNICO',
  'BODEGA'
]

export interface PermisosRol {
  admin: boolean
  crear: boolean
  editar: boolean
  programar: boolean
  auditar: boolean
  aprobarAuditoria: boolean
  rechazarAuditoria: boolean
  subsanar: boolean
  flota: boolean
  bodega: boolean
  reportes: boolean
  frecuencias: boolean
  smarthub: boolean
  cancelar: boolean
}

export interface SessionUser {
  email: string
  nombre: string
  rolReal: RolTeleOps
  rol: RolTeleOps
  rolSim: RolTeleOps | null
  tecnicoId: string
  cedula: string
  permisos: PermisosRol
}

export interface AuthenticatedRequest extends Request {
  user?: SessionUser
  authToken?: string
}

export function permisosDeRol(rolInput: string): PermisosRol {
  const rol = String(rolInput || '').trim().toUpperCase() as RolTeleOps
  const esAdmin = rol === 'ADMIN'
  const esJefe = rol === 'JEFE_SOPORTE' || rol === 'JEFE_NOC'
  const esProg = rol === 'PROGRAMACION'
  const esSopNoc = rol === 'SOPORTE' || rol === 'NOC'
  return {
    admin: esAdmin,
    crear: esAdmin || esJefe || esProg || esSopNoc,
    editar: esAdmin || esJefe || esProg || esSopNoc,
    programar: esAdmin || esProg || esJefe,
    auditar: esAdmin || esJefe || esProg,
    aprobarAuditoria: esAdmin || esJefe || esProg,
    rechazarAuditoria: esAdmin || esJefe || esProg,
    subsanar: esAdmin || esJefe || esSopNoc || esProg,
    flota: esAdmin || rol === 'SOPORTE' || rol === 'JEFE_SOPORTE' || esProg,
    bodega: esAdmin || rol === 'BODEGA',
    reportes: esAdmin || esJefe || esProg,
    frecuencias: esAdmin || esJefe || esSopNoc || esProg,
    smarthub: true,
    cancelar: esAdmin
  }
}

function getAuthSecret(): string {
  if (process.env.AUTH_SECRET_KEY && process.env.AUTH_SECRET_KEY.trim().length >= 16) {
    return process.env.AUTH_SECRET_KEY.trim()
  }
  const dataDir = path.resolve(process.cwd(), 'data')
  if (!fs.existsSync(dataDir)) fs.mkdirSync(dataDir, { recursive: true })
  const secretFile = path.join(dataDir, '.auth_secret')
  if (fs.existsSync(secretFile)) {
    const existing = fs.readFileSync(secretFile, 'utf8').trim()
    if (existing.length >= 32) return existing
  }
  const generated = crypto.randomBytes(32).toString('hex')
  try {
    fs.writeFileSync(secretFile, generated, { encoding: 'utf8', mode: 0o600 })
  } catch {
    // Fallback en memoria si no es escribible
  }
  return generated
}

const AUTH_SECRET = getAuthSecret()

function safeEqualStr(a: string, b: string): boolean {
  const ha = crypto.createHash('sha256').update(String(a)).digest()
  const hb = crypto.createHash('sha256').update(String(b)).digest()
  return crypto.timingSafeEqual(ha, hb)
}

export function hashPin(plain: string, salt?: string): string {
  const s = salt || crypto.randomBytes(16).toString('hex')
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(`${s}:${plain}`).digest('hex')
  return `hmac$${s}$${sig}`
}

export function verifyPin(plain: string, stored: string): boolean {
  const cand = String(plain || '').trim()
  const ref = String(stored || '').trim()
  if (!cand || !ref) return false

  if (ref.startsWith('hmac$')) {
    const parts = ref.split('$')
    if (parts.length !== 3) return false
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(`${parts[1]}:${cand}`).digest('hex')
    return safeEqualStr(expected, parts[2])
  }
  if (ref.startsWith('sha256$')) {
    const parts = ref.split('$')
    if (parts.length !== 3) return false
    const expected = crypto.createHash('sha256').update(`${parts[1]}:${cand}`).digest('hex')
    return safeEqualStr(expected, parts[2])
  }
  // Fallback plano legacy en tiempo constante
  return safeEqualStr(cand, ref)
}

// Bloqueo temporal tras 5 intentos fallidos
const MAX_ATTEMPTS = 5
const LOCK_MS = 15 * 60 * 1000
const loginAttempts = new Map<string, { count: number; lockedUntil: number }>()
const revokedTokens = new Set<string>()

// Estado OTP por correo en memoria
const OTP_TTL_MS = 10 * 60 * 1000
const OTP_REQ_WINDOW_MS = 15 * 60 * 1000
const OTP_REQ_MAX = 5
const OTP_VERIFY_MAX_ATTEMPTS = 5

interface OtpRecord {
  hash: string
  expiresAt: number
  intentos: number
  usado: boolean
}

const otpStore = new Map<string, OtpRecord>()
const otpRateLimits = new Map<string, { count: number; resetAt: number }>()
let otpDeliveryHook: ((email: string, code: string) => void) | null = null

export function setOtpDeliveryHookForTests(fn: ((email: string, code: string) => void) | null) {
  otpDeliveryHook = fn
}

export function expireOtpForTests(email: string) {
  const key = String(email || '').trim().toLowerCase()
  const rec = otpStore.get(key)
  if (rec) rec.expiresAt = Date.now() - 1000
}

export function clearAuthStateForTests() {
  loginAttempts.clear()
  revokedTokens.clear()
  otpStore.clear()
  otpRateLimits.clear()
}

function checkLockout(key: string): string | null {
  const rec = loginAttempts.get(key)
  if (!rec) return null
  if (rec.lockedUntil > Date.now()) {
    const mins = Math.max(1, Math.ceil((rec.lockedUntil - Date.now()) / 60000))
    return `Demasiados intentos fallidos. Intenta de nuevo en ${mins} minuto(s).`
  }
  if (rec.lockedUntil > 0 && rec.lockedUntil <= Date.now()) {
    loginAttempts.delete(key)
  }
  return null
}

function recordFailedAttempt(key: string) {
  const cur = loginAttempts.get(key) || { count: 0, lockedUntil: 0 }
  cur.count += 1
  if (cur.count >= MAX_ATTEMPTS) {
    cur.lockedUntil = Date.now() + LOCK_MS
  }
  loginAttempts.set(key, cur)
}

function clearFailedAttempts(key: string) {
  loginAttempts.delete(key)
}

export interface TokenPayload {
  email: string
  nombre: string
  rolReal: RolTeleOps
  rolSim: RolTeleOps | null
  tecnicoId: string
  cedula: string
  exp: number
}

export function signSessionToken(payload: Omit<TokenPayload, 'exp'>, ttlSeconds = 86400): string {
  const full: TokenPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + ttlSeconds
  }
  const body = Buffer.from(JSON.stringify(full), 'utf8').toString('base64url')
  const sig = crypto.createHmac('sha256', AUTH_SECRET).update(body).digest('base64url')
  return `${body}.${sig}`
}

export function verifySessionToken(token: string): TokenPayload | null {
  if (!token || typeof token !== 'string') return null
  if (revokedTokens.has(token)) return null
  const parts = token.split('.')
  if (parts.length !== 2) return null
  const [body, sig] = parts
  const expectedSig = crypto.createHmac('sha256', AUTH_SECRET).update(body).digest('base64url')
  if (!safeEqualStr(sig, expectedSig)) return null
  try {
    const parsed = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as TokenPayload
    if (!parsed || !parsed.email || !parsed.rolReal) return null
    if (parsed.exp && parsed.exp < Math.floor(Date.now() / 1000)) return null
    if (!ROLES_VALIDOS.includes(parsed.rolReal)) return null
    if (parsed.rolSim && parsed.rolReal !== 'ADMIN') return null
    return parsed
  } catch {
    return null
  }
}

export function revokeSessionToken(token: string) {
  if (token) revokedTokens.add(token)
}

function isActivoUser(val: unknown): boolean {
  const s = String(val ?? 'SI').trim().toUpperCase()
  return !(s === 'NO' || s === '0' || s === 'FALSE' || s === 'INACTIVO')
}

export interface LoginResult {
  ok: boolean
  status: number
  error?: string
  token?: string
  usuario?: SessionUser
}

/**
 * Unifica identidad leyendo usuarios + tecnicos.
 * Respeta revocaciones si usuarios.activo = 'NO' y evita colision TEC-0007/TEC-0008 (inactivos).
 */
export async function autenticarUsuario(identificadorRaw: string, credencialRaw?: string): Promise<LoginResult> {
  const identificador = String(identificadorRaw || '').trim()
  const credencial = String(credencialRaw || '').trim()
  if (!identificador) {
    return { ok: false, status: 400, error: 'Ingresa tu correo electrónico o número de cédula.' }
  }

  const lockKey = identificador.toLowerCase()
  const lockMsg = checkLockout(lockKey)
  if (lockMsg) {
    return { ok: false, status: 429, error: lockMsg }
  }

  const esEmail = identificador.includes('@')
  const idLower = identificador.toLowerCase()

  // 1. Buscar en tabla usuarios (fuente de autoridad para revocaciones y roles)
  const uRes = esEmail
    ? await db.execute({ sql: 'SELECT * FROM usuarios WHERE LOWER(TRIM(email)) = ? LIMIT 1', args: [idLower] })
    : await db.execute({ sql: 'SELECT * FROM usuarios WHERE TRIM(cedula) = ? LIMIT 1', args: [identificador] })

  const uRow = uRes.rows[0] as Record<string, any> | undefined
  if (uRow && !isActivoUser(uRow.activo)) {
    recordFailedAttempt(lockKey)
    return { ok: false, status: 403, error: 'Usuario revocado o inactivo. Contacta al administrador.' }
  }

  // 2. Buscar en tabla tecnicos priorizando activos (evita colision TEC-0007 / TEC-0008 inactivos)
  const tRes = esEmail
    ? await db.execute({
        sql: 'SELECT * FROM tecnicos WHERE LOWER(TRIM(email)) = ? ORDER BY activo DESC, tecnico_id ASC',
        args: [idLower]
      })
    : await db.execute({
        sql: 'SELECT * FROM tecnicos WHERE TRIM(cedula) = ? ORDER BY activo DESC, tecnico_id ASC',
        args: [identificador]
      })

  const tActivos = (tRes.rows as Array<Record<string, any>>).filter(r => isActivoUser(r.activo))
  const tRow = tActivos[0] || (tRes.rows[0] as Record<string, any> | undefined)

  // Si no está en usuarios, debe estar activo en tecnicos
  if (!uRow) {
    if (!tRow) {
      recordFailedAttempt(lockKey)
      return { ok: false, status: 401, error: 'Credenciales inválidas o usuario no registrado.' }
    }
    if (!isActivoUser(tRow.activo)) {
      recordFailedAttempt(lockKey)
      return { ok: false, status: 403, error: 'Técnico inactivo en el sistema.' }
    }
    // Verificar si el email del técnico está revocado en usuarios
    if (tRow.email) {
      const revCheck = await db.execute({
        sql: 'SELECT activo FROM usuarios WHERE LOWER(TRIM(email)) = ? LIMIT 1',
        args: [String(tRow.email).trim().toLowerCase()]
      })
      if (revCheck.rows[0] && !isActivoUser((revCheck.rows[0] as any).activo)) {
        recordFailedAttempt(lockKey)
        return { ok: false, status: 403, error: 'Acceso revocado para este correo.' }
      }
    }
  }

  const storedPin = String(uRow?.pin || '').trim()
  const storedCedula = String(uRow?.cedula || tRow?.cedula || '').trim()

  // Regla de verificación:
  // - Si el usuario tiene PIN configurado, DEBE presentar el PIN válido (acceso solo por cédula rechazado).
  // - Si NO tiene PIN configurado, puede entrar con su cédula (o identificador == cédula).
  if (storedPin) {
    if (!credencial || !verifyPin(credencial, storedPin)) {
      recordFailedAttempt(lockKey)
      return { ok: false, status: 401, error: 'PIN incorrecto. Acceso denegado.' }
    }
  } else {
    const cedulaPresentada = credencial || (!esEmail ? identificador : '')
    if (storedCedula) {
      if (!cedulaPresentada || !safeEqualStr(cedulaPresentada, storedCedula)) {
        recordFailedAttempt(lockKey)
        return { ok: false, status: 401, error: 'Cédula requerida o incorrecta para iniciar sesión.' }
      }
    }
  }

  clearFailedAttempts(lockKey)

  const fallbackEmail = `${String(tRow?.tecnico_id || identificador).toLowerCase()}@tecnico.local`
  return emitirSesionUsuario(uRow, tRow, fallbackEmail, storedCedula)
}

function emitirSesionUsuario(
  uRow: Record<string, any> | undefined,
  tRow: Record<string, any> | undefined,
  fallbackEmail: string,
  cedulaOverride?: string
): LoginResult {
  const rolRaw = String(uRow?.rol || 'TECNICO').trim().toUpperCase()
  const rolReal: RolTeleOps = ROLES_VALIDOS.includes(rolRaw as RolTeleOps) ? (rolRaw as RolTeleOps) : 'TECNICO'
  const email = String(uRow?.email || tRow?.email || fallbackEmail).trim().toLowerCase()
  const nombre = String(uRow?.nombre || tRow?.nombre || email).trim()
  const tecnicoId = String(tRow?.tecnico_id || '').trim()
  const cedula = cedulaOverride !== undefined
    ? cedulaOverride
    : String(uRow?.cedula || tRow?.cedula || '').trim()

  const token = signSessionToken({
    email,
    nombre,
    rolReal,
    rolSim: null,
    tecnicoId,
    cedula
  })

  const usuario: SessionUser = {
    email,
    nombre,
    rolReal,
    rol: rolReal,
    rolSim: null,
    tecnicoId,
    cedula,
    permisos: permisosDeRol(rolReal)
  }

  return { ok: true, status: 200, token, usuario }
}

function normalizarYValidarEmail(emailRaw: string): string | null {
  const email = String(emailRaw || '').trim().toLowerCase()
  if (!email || email.length > 254 || /[\r\n]/.test(email)) return null
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return null
  return email
}

function hashOtpCode(code: string): string {
  return crypto.createHash('sha256').update(String(code)).digest('hex')
}

function sanitizeHeaderValue(val: string): string {
  return String(val || '').replace(/[\r\n]+/g, ' ').trim()
}

async function enviarCorreoSmtpNativo(to: string, subject: string, bodyText: string): Promise<void> {
  const host = String(process.env.SMTP_HOST || '').trim()
  const port = Number(process.env.SMTP_PORT || 587)
  const user = String(process.env.SMTP_USER || '').trim()
  const pass = String(process.env.SMTP_PASS || '').trim()
  const from = sanitizeHeaderValue(String(process.env.SMTP_FROM || user || 'no-reply@ocatics.com'))
  const cleanTo = sanitizeHeaderValue(to)
  const cleanSubject = sanitizeHeaderValue(subject)

  return new Promise((resolve, reject) => {
    let settled = false
    let socket: net.Socket | tls.TLSSocket = port === 465
      ? tls.connect({ host, port, servername: host })
      : net.createConnection({ host, port })

    const finish = (err?: Error) => {
      if (settled) return
      settled = true
      try { socket.destroy() } catch {}
      if (err) reject(err)
      else resolve()
    }

    socket.setTimeout(10000, () => finish(new Error('Tiempo de espera agotado conectando al servidor SMTP.')))
    socket.on('error', (err) => finish(err))

    let buffer = ''
    let lineResolver: ((resp: { code: number; lines: string[] }) => void) | null = null
    let currentLines: string[] = []

    const attachDataHandler = (sock: net.Socket | tls.TLSSocket) => {
      sock.on('data', (chunk: Buffer) => {
        buffer += chunk.toString('utf8')
        let idx: number
        while ((idx = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, idx).replace(/\r$/, '')
          buffer = buffer.slice(idx + 1)
          currentLines.push(line)
          if (/^\d{3} /.test(line)) {
            const code = Number(line.slice(0, 3))
            const lines = currentLines
            currentLines = []
            if (lineResolver) {
              const r = lineResolver
              lineResolver = null
              r({ code, lines })
            }
          }
        }
      })
    }

    const readResponse = (): Promise<{ code: number; lines: string[] }> =>
      new Promise((res) => {
        lineResolver = res
      })

    const sendCommand = async (cmd: string, expectedCodes: number[]): Promise<{ code: number; lines: string[] }> => {
      const respPromise = readResponse()
      socket.write(`${cmd}\r\n`)
      const resp = await respPromise
      if (!expectedCodes.includes(resp.code)) {
        throw new Error(`SMTP error ${resp.code}: ${resp.lines.join(' | ')}`)
      }
      return resp
    }

    attachDataHandler(socket)

    ;(async () => {
      const greeting = await readResponse()
      if (greeting.code !== 220) {
        throw new Error(`SMTP greeting inesperado: ${greeting.code}`)
      }

      const ehloResp = await sendCommand('EHLO teleops.local', [250])
      const supportsStartTls = ehloResp.lines.some((l) => /STARTTLS/i.test(l))

      if (port !== 465 && supportsStartTls) {
        await sendCommand('STARTTLS', [220])
        await new Promise<void>((res, rej) => {
          const tlsSock = tls.connect({ socket, servername: host }, () => {
            socket = tlsSock
            attachDataHandler(socket)
            socket.on('error', (err) => finish(err))
            res()
          })
          tlsSock.once('error', rej)
        })
        await sendCommand('EHLO teleops.local', [250])
      }

      if (user && pass) {
        await sendCommand('AUTH LOGIN', [334])
        await sendCommand(Buffer.from(user, 'utf8').toString('base64'), [334])
        await sendCommand(Buffer.from(pass, 'utf8').toString('base64'), [235])
      }

      await sendCommand(`MAIL FROM:<${from}>`, [250])
      await sendCommand(`RCPT TO:<${cleanTo}>`, [250, 251])
      await sendCommand('DATA', [354])

      const safeBody = bodyText
        .replace(/\r?\n/g, '\r\n')
        .split('\r\n')
        .map((line) => (line.startsWith('.') ? `.${line}` : line))
        .join('\r\n')

      const mimeMsg = [
        `From: TeleOps OCA TICS <${from}>`,
        `To: <${cleanTo}>`,
        `Subject: ${cleanSubject}`,
        'MIME-Version: 1.0',
        'Content-Type: text/plain; charset=utf-8',
        '',
        safeBody,
        '.'
      ].join('\r\n')

      await sendCommand(mimeMsg, [250])
      await sendCommand('QUIT', [221, 250]).catch(() => undefined)
      finish()
    })().catch((err) => finish(err instanceof Error ? err : new Error(String(err))))
  })
}

export interface OtpSolicitarResult {
  ok: boolean
  status: number
  mensaje?: string
  error?: string
}

export async function solicitarOtp(emailRaw: string): Promise<OtpSolicitarResult> {
  const email = normalizarYValidarEmail(emailRaw)
  if (!email) {
    return { ok: false, status: 400, error: 'Ingresa un correo electrónico válido.' }
  }

  const smtpHost = String(process.env.SMTP_HOST || '').trim()
  if (!smtpHost && process.env.NODE_ENV === 'production') {
    return {
      ok: false,
      status: 503,
      error: 'Servicio de correo OTP (SMTP) no configurado en producción.'
    }
  }

  const now = Date.now()
  const rl = otpRateLimits.get(email)
  if (rl && rl.resetAt > now) {
    if (rl.count >= OTP_REQ_MAX) {
      return {
        ok: false,
        status: 429,
        error: 'Demasiadas solicitudes de código OTP. Intenta de nuevo en unos minutos.'
      }
    }
    rl.count += 1
  } else {
    otpRateLimits.set(email, { count: 1, resetAt: now + OTP_REQ_WINDOW_MS })
  }

  const uRes = await db.execute({
    sql: 'SELECT * FROM usuarios WHERE LOWER(TRIM(email)) = ? LIMIT 1',
    args: [email]
  })
  const uRow = uRes.rows[0] as Record<string, any> | undefined

  if (uRow && isActivoUser(uRow.activo)) {
    const code = String(crypto.randomInt(100000, 1000000))
    otpStore.set(email, {
      hash: hashOtpCode(code),
      expiresAt: now + OTP_TTL_MS,
      intentos: 0,
      usado: false
    })

    if (otpDeliveryHook) {
      otpDeliveryHook(email, code)
    } else if (smtpHost) {
      try {
        await enviarCorreoSmtpNativo(
          email,
          'TeleOps - Código de verificación (OTP)',
          `Tu código de acceso a TeleOps es: ${code}\n\nEste código es válido por 10 minutos y es de un solo uso.`
        )
      } catch (err: any) {
        console.error('[OTP-SMTP] Error enviando correo OTP:', err?.message || err)
        return { ok: false, status: 502, error: 'No se pudo enviar el correo de verificación.' }
      }
    } else if (process.env.NODE_ENV !== 'production') {
      console.log(`[OTP-DEV] Código para ${email}: ${code}`)
    }
  }

  return {
    ok: true,
    status: 200,
    mensaje: 'Si el correo está registrado, se ha enviado un código de verificación válido por 10 minutos.'
  }
}

export async function verificarOtp(emailRaw: string, codigoRaw: string): Promise<LoginResult> {
  const email = normalizarYValidarEmail(emailRaw)
  const codigo = String(codigoRaw || '').trim()
  if (!email) {
    return { ok: false, status: 400, error: 'Ingresa un correo electrónico válido.' }
  }
  if (!codigo) {
    return { ok: false, status: 400, error: 'Ingresa el código de verificación de 6 dígitos.' }
  }

  const rec = otpStore.get(email)
  if (!rec) {
    return { ok: false, status: 401, error: 'Código de verificación inválido o expirado.' }
  }
  if (rec.usado) {
    return { ok: false, status: 401, error: 'Este código ya fue utilizado. Solicita uno nuevo.' }
  }
  if (Date.now() > rec.expiresAt) {
    otpStore.delete(email)
    return { ok: false, status: 401, error: 'El código de verificación ha expirado. Solicita uno nuevo.' }
  }
  if (rec.intentos >= OTP_VERIFY_MAX_ATTEMPTS) {
    return { ok: false, status: 429, error: 'Demasiados intentos fallidos. Solicita un nuevo código OTP.' }
  }

  const candBuf = Buffer.from(hashOtpCode(codigo), 'hex')
  const refBuf = Buffer.from(rec.hash, 'hex')
  const match = candBuf.length === refBuf.length && crypto.timingSafeEqual(candBuf, refBuf)

  if (!match) {
    rec.intentos += 1
    if (rec.intentos >= OTP_VERIFY_MAX_ATTEMPTS) {
      rec.hash = ''
      return {
        ok: false,
        status: 429,
        error: 'Límite de intentos fallidos alcanzado. Código invalidado, solicita uno nuevo.'
      }
    }
    return { ok: false, status: 401, error: 'Código de verificación incorrecto.' }
  }

  // Uso único: marcar como usado antes de emitir sesión
  rec.usado = true

  const uRes = await db.execute({
    sql: 'SELECT * FROM usuarios WHERE LOWER(TRIM(email)) = ? LIMIT 1',
    args: [email]
  })
  const uRow = uRes.rows[0] as Record<string, any> | undefined
  if (!uRow || !isActivoUser(uRow.activo)) {
    return { ok: false, status: 403, error: 'Usuario revocado o inactivo. Contacta al administrador.' }
  }

  const tRes = await db.execute({
    sql: 'SELECT * FROM tecnicos WHERE LOWER(TRIM(email)) = ? ORDER BY activo DESC, tecnico_id ASC',
    args: [email]
  })
  const tActivos = (tRes.rows as Array<Record<string, any>>).filter((r) => isActivoUser(r.activo))
  const tRow = tActivos[0] || (tRes.rows[0] as Record<string, any> | undefined)

  return emitirSesionUsuario(uRow, tRow, email)
}

export function extractBearerToken(req: Request): string {
  const authHeader = String(req.headers.authorization || '').trim()
  if (authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim()
  }
  const xTok = String(req.headers['x-auth-token'] || '').trim()
  return xTok
}

export function payloadToSessionUser(p: TokenPayload): SessionUser {
  const rolEfectivo = (p.rolReal === 'ADMIN' && p.rolSim && ROLES_VALIDOS.includes(p.rolSim))
    ? p.rolSim
    : p.rolReal
  return {
    email: p.email,
    nombre: p.nombre,
    rolReal: p.rolReal,
    rol: rolEfectivo,
    rolSim: p.rolReal === 'ADMIN' ? (p.rolSim || null) : null,
    tecnicoId: p.tecnicoId || '',
    cedula: p.cedula || '',
    permisos: permisosDeRol(rolEfectivo)
  }
}

export function isAuthRequired(): boolean {
  // Activo por defecto; solo se desactiva explícitamente en modo dev heredado con REQUIRE_AUTH=false
  return String(process.env.REQUIRE_AUTH ?? 'true').toLowerCase() !== 'false'
}

export function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const token = extractBearerToken(req)
  if (token) {
    const payload = verifySessionToken(token)
    if (!payload) {
      return res.status(401).json({ ok: false, error: 'Token de sesión inválido o expirado.' })
    }
    req.user = payloadToSessionUser(payload)
    req.authToken = token
    return next()
  }

  if (!isAuthRequired()) {
    req.user = {
      email: 'dev-admin@local',
      nombre: 'Admin Local (Dev)',
      rolReal: 'ADMIN',
      rol: 'ADMIN',
      rolSim: null,
      tecnicoId: '',
      cedula: '',
      permisos: permisosDeRol('ADMIN')
    }
    return next()
  }

  return res.status(401).json({ ok: false, error: 'Autenticación requerida.' })
}

export function requireRole(roles: RolTeleOps[]) {
  const permitidos = new Set<RolTeleOps>(roles)
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    if (!req.user) {
      return res.status(401).json({ ok: false, error: 'Autenticación requerida.' })
    }
    if (!permitidos.has(req.user.rol)) {
      return res.status(403).json({
        ok: false,
        error: `Acceso denegado: el rol ${req.user.rol} no tiene permiso para esta operación.`
      })
    }
    return next()
  }
}
