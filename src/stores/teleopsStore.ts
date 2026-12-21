import { defineStore } from 'pinia'
import type { Ticket } from '@/types'

const STORAGE_TICKETS_KEY = 'teleops_vue_store_tickets_v1'
const STORAGE_DOMAINS_KEY = 'teleops_vue_store_domains_v1'

export interface OptimisticMutateOpts {
  fn: () => Promise<any>
  ticketId?: string
  patch?: Partial<Ticket> & Record<string, any>
  domain?: string
  domainListField?: string
  domainPk?: string
  domainId?: string | number
  onOptimistic?: (dom: any) => void
  onRollback?: (prevTicket: Ticket | null, prevDom: any) => void
}

class TeleOpsReactiveStore {
  ticketsMap = new Map<string, Ticket>()
  domains = new Map<string, any>()
  catalogs: Record<string, any[]> = {}

  constructor() {
    this._hydrateFromStorage()
  }

  private _hydrateFromStorage() {
    try {
      const rawTk = localStorage.getItem(STORAGE_TICKETS_KEY)
      if (rawTk) {
        const parsed = JSON.parse(rawTk)
        if (Array.isArray(parsed)) {
          parsed.forEach((t: Ticket) => {
            if (t?.ticket_id) this.ticketsMap.set(String(t.ticket_id), t)
          })
        }
      }
      const rawDom = localStorage.getItem(STORAGE_DOMAINS_KEY)
      if (rawDom) {
        const obj = JSON.parse(rawDom)
        if (obj && typeof obj === 'object') {
          Object.entries(obj).forEach(([k, v]) => this.domains.set(k, v))
        }
      }
    } catch {
      // Ignorar localStorage corrupto o restringido
    }
  }

  private _persistTickets() {
    try {
      localStorage.setItem(STORAGE_TICKETS_KEY, JSON.stringify(Array.from(this.ticketsMap.values()).slice(0, 400)))
    } catch {
      // Silenciar quota error
    }
  }

  private _persistDomains() {
    try {
      const out: Record<string, any> = {}
      this.domains.forEach((v, k) => {
        if (!k.startsWith('rep_drill:')) out[k] = v
      })
      localStorage.setItem(STORAGE_DOMAINS_KEY, JSON.stringify(out))
    } catch {
      // Silenciar quota error
    }
  }

  getTicket(ticketId: string): Ticket | null {
    return this.ticketsMap.get(String(ticketId)) || null
  }

  upsertTickets(lista: Ticket[], replaceAll = false): Ticket[] {
    if (replaceAll) this.ticketsMap.clear()
    if (Array.isArray(lista)) {
      lista.forEach((t) => {
        if (t?.ticket_id) this.ticketsMap.set(String(t.ticket_id), Object.assign({}, this.ticketsMap.get(String(t.ticket_id)) || {}, t))
      })
    }
    this._persistTickets()
    return Array.from(this.ticketsMap.values())
  }

  queryTickets(filterFn?: (t: Ticket) => boolean): Ticket[] {
    const all = Array.from(this.ticketsMap.values())
    return typeof filterFn === 'function' ? all.filter(filterFn) : all
  }

  getDomain<T = any>(name: string): T | null {
    return (this.domains.get(name) as T) ?? null
  }

  setDomain(name: string, data: any, persistLocal = true): void {
    this.domains.set(name, data)
    if (persistLocal) this._persistDomains()
  }

  invalidateDomain(prefix: string): void {
    Array.from(this.domains.keys()).forEach((k) => {
      if (k.startsWith(prefix)) this.domains.delete(k)
    })
    this._persistDomains()
  }

  getCatalog(name: string): any[] {
    return Array.isArray(this.catalogs[name]) ? this.catalogs[name] : []
  }

  setCatalog(name: string, items: any[]): void {
    this.catalogs[name] = Array.isArray(items) ? items : []
  }

  async optimisticMutate(opts: OptimisticMutateOpts): Promise<any> {
    const prevTicket = opts.ticketId ? this.getTicket(opts.ticketId) : null
    const prevTicketClone = prevTicket ? JSON.parse(JSON.stringify(prevTicket)) : null
    const prevDom = opts.domain ? this.getDomain(opts.domain) : null
    const prevDomClone = prevDom ? JSON.parse(JSON.stringify(prevDom)) : null

    if (opts.ticketId && opts.patch && prevTicket) {
      this.ticketsMap.set(String(opts.ticketId), Object.assign({}, prevTicket, opts.patch))
      this._persistTickets()
    }

    if (opts.domain && prevDom) {
      const nextDom = JSON.parse(JSON.stringify(prevDom))
      if (opts.domainListField && Array.isArray(nextDom[opts.domainListField]) && opts.domainPk && opts.domainId !== undefined) {
        nextDom[opts.domainListField] = nextDom[opts.domainListField].map((row: any) =>
          String(row?.[opts.domainPk!]) === String(opts.domainId)
            ? Object.assign({}, row, opts.patch || {})
            : row
        )
      }
      if (typeof opts.onOptimistic === 'function') opts.onOptimistic(nextDom)
      this.setDomain(opts.domain, nextDom, true)
    }

    try {
      return await opts.fn()
    } catch (err) {
      if (opts.ticketId && prevTicketClone) {
        this.ticketsMap.set(String(opts.ticketId), prevTicketClone)
        this._persistTickets()
      }
      if (opts.domain && prevDomClone) {
        this.setDomain(opts.domain, prevDomClone, true)
      }
      if (typeof opts.onRollback === 'function') opts.onRollback(prevTicketClone, prevDomClone)
      throw err
    }
  }
}

export const teleOpsStoreSingleton = new TeleOpsReactiveStore()

if (typeof window !== 'undefined') {
  ;(window as any).TeleOpsStore = teleOpsStoreSingleton
}

export const useTeleOpsStore = defineStore('teleops', () => ({
  store: teleOpsStoreSingleton,
  getTicket: (id: string) => teleOpsStoreSingleton.getTicket(id),
  upsertTickets: (lista: Ticket[], replaceAll = false) => teleOpsStoreSingleton.upsertTickets(lista, replaceAll),
  queryTickets: (fn?: (t: Ticket) => boolean) => teleOpsStoreSingleton.queryTickets(fn),
  getDomain: <T = any>(name: string) => teleOpsStoreSingleton.getDomain<T>(name),
  setDomain: (name: string, data: any, persist = true) => teleOpsStoreSingleton.setDomain(name, data, persist),
  invalidateDomain: (prefix: string) => teleOpsStoreSingleton.invalidateDomain(prefix),
  getCatalog: (name: string) => teleOpsStoreSingleton.getCatalog(name),
  setCatalog: (name: string, items: any[]) => teleOpsStoreSingleton.setCatalog(name, items),
  optimisticMutate: (opts: OptimisticMutateOpts) => teleOpsStoreSingleton.optimisticMutate(opts),
}))
