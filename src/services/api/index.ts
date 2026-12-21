import type { ApiClient } from './ApiClient'
import { LocalApiAdapter } from './LocalApiAdapter'
import { GasApiAdapter } from './GasApiAdapter'

let clientInstance: ApiClient | null = null

export function getApiClient(): ApiClient {
  if (!clientInstance) {
    const isGasEnvironment = typeof window !== 'undefined' && 
      typeof (window as any).google !== 'undefined' && 
      Boolean((window as any).google?.script?.run)

    if (isGasEnvironment) {
      console.log('🌐 Ejecutando en entorno Google Apps Script (GasApiAdapter)')
      clientInstance = new GasApiAdapter()
    } else {
      console.log('💻 Ejecutando en entorno Local/Vite (LocalApiAdapter - SQLite)')
      clientInstance = new LocalApiAdapter()
    }
  }
  return clientInstance
}

export const api = getApiClient()
