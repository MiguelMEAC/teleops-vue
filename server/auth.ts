import crypto from 'crypto'
import fs from 'fs'
import path from 'path'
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

export function clearAuthStateForTests() {
  loginAttempts.clear()
  revokedTokens.clear()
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

  const rolRaw = String(uRow?.rol || 'TECNICO').trim().toUpperCase()
  const rolReal: RolTeleOps = ROLES_VALIDOS.includes(rolRaw as RolTeleOps) ? (rolRaw as RolTeleOps) : 'TECNICO'
  const email = String(uRow?.email || tRow?.email || `${String(tRow?.tecnico_id || identificador).toLowerCase()}@tecnico.local`).trim().toLowerCase()
  const nombre = String(uRow?.nombre || tRow?.nombre || email).trim()
  const tecnicoId = String(tRow?.tecnico_id || '').trim()

  const token = signSessionToken({
    email,
    nombre,
    rolReal,
    rolSim: null,
    tecnicoId,
    cedula: storedCedula
  })

  const usuario: SessionUser = {
    email,
    nombre,
    rolReal,
    rol: rolReal,
    rolSim: null,
    tecnicoId,
    cedula: storedCedula,
    permisos: permisosDeRol(rolReal)
  }

  return { ok: true, status: 200, token, usuario }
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
