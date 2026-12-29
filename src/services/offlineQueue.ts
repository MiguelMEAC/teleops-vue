import { getCurrentInstance, onMounted, onUnmounted, ref } from 'vue'

export type OfflineActionType =
  | 'confirmarVisita'
  | 'registrarNovedadVisita'
  | 'posponerTicket'
  | 'marcarAuditar'

export interface OfflineActionItem<TPayload = any> {
  id: string
  email: string
  tipo: OfflineActionType
  ticketId: string
  numeroTicket?: string
  payload: TPayload
  createdAt: string
  intentos?: number
}

export interface OfflineSyncConflict {
  id: string
  error: string
}

export interface OfflineSyncResult {
  sincronizados: number
  pendientes: number
  conflictos: OfflineSyncConflict[]
}

export type StorageLike = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>

const STORAGE_PREFIX = 'teleops_offline_queue_'
const SUPPORTED_TYPES: ReadonlySet<OfflineActionType> = new Set([
  'confirmarVisita',
  'registrarNovedadVisita',
  'posponerTicket',
  'marcarAuditar',
])

const memoryFallbackMap = new Map<string, string>()
const memoryFallbackStorage: StorageLike = {
  getItem: (key: string) => memoryFallbackMap.get(key) ?? null,
  setItem: (key: string, value: string) => {
    memoryFallbackMap.set(key, value)
  },
  removeItem: (key: string) => {
    memoryFallbackMap.delete(key)
  },
}

let customStorage: StorageLike | null = null

export function setOfflineQueueStorage(storage: StorageLike | null): void {
  customStorage = storage
}

function resolveStorage(explicit?: StorageLike): StorageLike {
  if (explicit) return explicit
  if (customStorage) return customStorage
  if (typeof localStorage !== 'undefined') return localStorage
  return memoryFallbackStorage
}

function normalizeEmail(email: string): string {
  return String(email || '').trim().toLowerCase()
}

export function getQueueStorageKey(email: string): string {
  return `${STORAGE_PREFIX}${normalizeEmail(email)}`
}

function extractHttpStatus(err: unknown): number | null {
  if (!err || typeof err !== 'object') {
    const msg = typeof err === 'string' ? err : ''
    const match = msg.match(/\b(?:Error|HTTP)\s+([45]\d{2})\b/i)
    return match ? Number(match[1]) : null
  }
  const anyErr = err as Record<string, any>
  const direct = anyErr.status ?? anyErr.statusCode ?? anyErr.response?.status
  if (typeof direct === 'number' && Number.isFinite(direct) && direct >= 100 && direct < 600) {
    return direct
  }
  const msg = String(anyErr.message || '')
  const match =
    msg.match(/^(?:Error|HTTP)\s+([45]\d{2})\b/i) ||
    msg.match(/\bstatus\s*[:=]?\s*([45]\d{2})\b/i) ||
    msg.match(/\b([45]\d{2})\s+(?:Bad Request|Unauthorized|Forbidden|Not Found|Conflict|Unprocessable|Too Many Requests|Internal Server Error|Bad Gateway|Service Unavailable)\b/i)
  return match ? Number(match[1]) : null
}

export function esErrorDeRed(err: unknown): boolean {
  const httpStatus = extractHttpStatus(err)
  if (httpStatus !== null && httpStatus >= 400) {
    return false
  }

  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return true
  }

  if (!err || typeof err !== 'object') {
    const msg = String(err || '')
    return /failed to fetch|networkerror|network request failed|load failed|fetch failed|err_internet_disconnected|network is offline|sin conexi[oó]n/i.test(msg)
  }

  const anyErr = err as Record<string, any>
  const name = String(anyErr.name || '')
  const code = String(anyErr.code || '').toUpperCase()
  const message = String(anyErr.message || '')

  if (name === 'NetworkError') return true
  if (['ECONNREFUSED', 'ENOTFOUND', 'ETIMEDOUT', 'ECONNRESET', 'ERR_NETWORK', 'ENETUNREACH', 'EAI_AGAIN'].includes(code)) {
    return true
  }

  if (err instanceof TypeError) {
    return !message || /failed to fetch|networkerror|network|load failed|fetch failed|internet|offline/i.test(message)
  }

  return /failed to fetch|networkerror|network request failed|load failed|fetch failed|err_internet_disconnected|err_network|network is offline|sin conexi[oó]n/i.test(message)
}

function writeQueue(email: string, items: OfflineActionItem[], storage?: StorageLike): void {
  const store = resolveStorage(storage)
  const key = getQueueStorageKey(email)
  try {
    if (items.length === 0) {
      store.removeItem(key)
    } else {
      store.setItem(key, JSON.stringify(items))
    }
  } catch {
    // Ignorar error de cuota si localStorage está lleno
  }
}

export function listarColaOffline(email: string, storage?: StorageLike): OfflineActionItem[] {
  const norm = normalizeEmail(email)
  if (!norm) return []
  const store = resolveStorage(storage)
  const key = getQueueStorageKey(norm)
  try {
    const raw = store.getItem(key)
    if (!raw) return []
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (item): item is OfflineActionItem =>
        Boolean(item) &&
        typeof item === 'object' &&
        normalizeEmail(item.email) === norm &&
        SUPPORTED_TYPES.has(item.tipo) &&
        typeof item.ticketId === 'string' &&
        item.ticketId.trim().length > 0
    )
  } catch {
    return []
  }
}

export function encolarAccionOffline(
  email: string,
  item: Omit<OfflineActionItem, 'id' | 'createdAt' | 'email'>,
  storage?: StorageLike
): OfflineActionItem {
  const norm = normalizeEmail(email)
  if (!norm) {
    throw new Error('Se requiere email de usuario para encolar acciones offline.')
  }
  if (!SUPPORTED_TYPES.has(item.tipo)) {
    throw new Error(`Tipo de acción offline no soportado: ${String(item.tipo)}`)
  }
  const actual = listarColaOffline(norm, storage)
  const nuevoItem: OfflineActionItem = {
    ...item,
    id: `off_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    email: norm,
    createdAt: new Date().toISOString(),
    intentos: item.intentos ?? 0,
  }
  const siguiente = [...actual, nuevoItem]
  writeQueue(norm, siguiente, storage)
  if (norm === activeEmail.value) {
    pendientesCount.value = siguiente.length
  }
  return nuevoItem
}

async function defaultExecutor(item: OfflineActionItem): Promise<void> {
  const { api } = await import('@/services/api')
  let res: { ok?: boolean; error?: string } | undefined
  if (item.tipo === 'confirmarVisita') {
    res = await api.confirmarVisita(item.ticketId, item.payload?.observacion)
  } else if (item.tipo === 'registrarNovedadVisita') {
    res = await api.registrarNovedadVisita(item.ticketId, item.payload?.motivo)
  } else if (item.tipo === 'posponerTicket') {
    res = await api.posponerTicket(item.ticketId, item.payload || {})
  } else if (item.tipo === 'marcarAuditar') {
    res = await api.marcarAuditar(item.ticketId, item.payload || {})
  }
  if (res && res.ok === false) {
    throw new Error(res.error || 'La operación offline fue rechazada por el servidor.')
  }
}

export async function sincronizarColaOffline(
  email: string,
  executor?: (item: OfflineActionItem) => Promise<void>,
  storage?: StorageLike
): Promise<OfflineSyncResult> {
  const norm = normalizeEmail(email)
  if (!norm) {
    return { sincronizados: 0, pendientes: 0, conflictos: [] }
  }

  const cola = listarColaOffline(norm, storage)
  if (cola.length === 0) {
    if (norm === activeEmail.value) pendientesCount.value = 0
    return { sincronizados: 0, pendientes: 0, conflictos: [] }
  }

  const exec = executor || defaultExecutor
  const remaining = [...cola]
  const conflictos: OfflineSyncConflict[] = []
  let sincronizados = 0

  while (remaining.length > 0) {
    const item = remaining[0]
    try {
      await exec(item)
      remaining.shift()
      sincronizados += 1
      writeQueue(norm, remaining, storage)
    } catch (err: any) {
      if (esErrorDeRed(err)) {
        // Fallo de conectividad: conservar FIFO intacto y detener este lote
        break
      }
      const status = extractHttpStatus(err)
      if (status !== null && status >= 500) {
        // Error 5xx transitorio del servidor: conservar ítem y detener lote actual
        break
      }
      // Error 4xx (conflicto, permiso, validación) u otro rechazo definitivo:
      // remover de la cola para evitar bucles infinitos y reportar conflicto.
      remaining.shift()
      writeQueue(norm, remaining, storage)
      conflictos.push({
        id: item.id,
        error: String(err?.message || err || 'Conflicto al sincronizar acción'),
      })
    }
  }

  if (norm === activeEmail.value) {
    pendientesCount.value = remaining.length
  }

  return {
    sincronizados,
    pendientes: remaining.length,
    conflictos,
  }
}

// Estado reactivo singleton
const isOnline = ref<boolean>(typeof navigator !== 'undefined' ? navigator.onLine !== false : true)
const pendientesCount = ref<number>(0)
const sincronizando = ref<boolean>(false)
const ultimoErrorSync = ref<string>('')
const activeEmail = ref<string>('')

let listenerRefCount = 0

function handleWindowOnline() {
  isOnline.value = true
  if (activeEmail.value && pendientesCount.value > 0 && !sincronizando.value) {
    void syncNow(activeEmail.value).then((res) => {
      if (typeof window !== 'undefined' && res.sincronizados > 0) {
        window.dispatchEvent(
          new CustomEvent('teleops:toast', {
            detail: { mensaje: `Conexión restablecida: ${res.sincronizados} acción(es) sincronizada(s).` },
          })
        )
        window.dispatchEvent(new CustomEvent('teleops:refrescar'))
      }
    })
  }
}

function handleWindowOffline() {
  isOnline.value = false
}

export function attachOfflineListeners(): void {
  if (typeof window === 'undefined' || typeof window.addEventListener !== 'function') return
  if (listenerRefCount === 0) {
    window.addEventListener('online', handleWindowOnline)
    window.addEventListener('offline', handleWindowOffline)
    if (typeof navigator !== 'undefined') {
      isOnline.value = navigator.onLine !== false
    }
  }
  listenerRefCount += 1
}

export function detachOfflineListeners(): void {
  if (listenerRefCount <= 0) return
  listenerRefCount -= 1
  if (listenerRefCount === 0 && typeof window !== 'undefined' && typeof window.removeEventListener === 'function') {
    window.removeEventListener('online', handleWindowOnline)
    window.removeEventListener('offline', handleWindowOffline)
  }
}

function refreshForUser(email: string): number {
  const norm = normalizeEmail(email)
  activeEmail.value = norm
  const count = norm ? listarColaOffline(norm).length : 0
  pendientesCount.value = count
  return count
}

async function syncNow(email: string): Promise<OfflineSyncResult> {
  const norm = normalizeEmail(email)
  activeEmail.value = norm
  if (!norm) {
    pendientesCount.value = 0
    return { sincronizados: 0, pendientes: 0, conflictos: [] }
  }
  if (sincronizando.value) {
    return { sincronizados: 0, pendientes: pendientesCount.value, conflictos: [] }
  }
  sincronizando.value = true
  ultimoErrorSync.value = ''
  try {
    const res = await sincronizarColaOffline(norm)
    pendientesCount.value = res.pendientes
    if (res.conflictos.length > 0) {
      ultimoErrorSync.value = res.conflictos.map((c) => c.error).join(' | ')
    }
    return res
  } catch (err: any) {
    ultimoErrorSync.value = String(err?.message || 'Error inesperado al sincronizar')
    return { sincronizados: 0, pendientes: listarColaOffline(norm).length, conflictos: [] }
  } finally {
    sincronizando.value = false
  }
}

export function useOfflineQueue() {
  if (getCurrentInstance()) {
    onMounted(() => attachOfflineListeners())
    onUnmounted(() => detachOfflineListeners())
  }

  return {
    isOnline,
    pendientesCount,
    sincronizando,
    ultimoErrorSync,
    refreshForUser,
    syncNow,
  }
}
