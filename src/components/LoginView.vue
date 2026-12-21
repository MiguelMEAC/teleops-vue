<template>
  <div class="min-h-screen bg-[#0B132B] flex items-center justify-center p-4 font-sans relative overflow-hidden">
    <div class="absolute inset-0 bg-[radial-gradient(circle_at_top_right,rgba(0,168,232,0.18),transparent_45%),radial-gradient(circle_at_bottom_left,rgba(255,94,20,0.16),transparent_45%)] pointer-events-none"></div>

    <div class="relative w-full max-w-md bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden">
      <div class="px-6 pt-7 pb-5 bg-gradient-to-br from-[#0B132B] to-[#131A33] text-white text-center">
        <img
          :src="OCATICS_LOGO_SRC"
          alt="OCA TICS S.A.S."
          class="h-12 mx-auto mb-3 object-contain drop-shadow"
        />
        <h1 class="text-lg font-bold tracking-tight font-['Space_Grotesk',sans-serif]">
          TeleOps Command Interface
        </h1>
        <p class="text-xs text-slate-300 mt-1">
          Sistema de Gestión de Tickets &amp; Operaciones de Campo
        </p>
      </div>

      <form class="p-6 space-y-4" @submit.prevent="enviarLogin">
        <div>
          <label for="login-identificador" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Correo corporativo o Cédula
          </label>
          <input
            id="login-identificador"
            v-model.trim="identificador"
            type="text"
            autocomplete="username"
            required
            :disabled="cargando"
            placeholder="usuario@ocatics.com o número de cédula"
            class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00A8E8]/40 focus:border-[#00A8E8] disabled:bg-slate-100"
          />
        </div>

        <div>
          <label for="login-credencial" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            PIN de acceso <span class="text-[10px] font-normal text-slate-400 normal-case">(opcional si técnico sin PIN)</span>
          </label>
          <input
            id="login-credencial"
            v-model="credencial"
            type="password"
            autocomplete="current-password"
            :disabled="cargando"
            placeholder="••••••"
            class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00A8E8]/40 focus:border-[#00A8E8] disabled:bg-slate-100"
          />
        </div>

        <div
          v-if="errorMsg"
          role="alert"
          class="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2"
        >
          <span class="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
          <span>{{ errorMsg }}</span>
        </div>

        <button
          type="submit"
          :disabled="cargando || !identificador"
          class="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#FF5E14] hover:bg-[#e5520e] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <span v-if="cargando" class="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
          <span v-else class="material-symbols-outlined text-[18px]">login</span>
          <span>{{ cargando ? 'Verificando acceso...' : 'Iniciar Sesión' }}</span>
        </button>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { OCATICS_LOGO_SRC } from '@/constants/brand'

const emit = defineEmits<{ (e: 'autenticado'): void }>()
const authStore = useAuthStore()

const identificador = ref('')
const credencial = ref('')
const cargando = ref(false)
const errorMsg = ref('')

async function enviarLogin() {
  if (cargando.value || !identificador.value) return
  errorMsg.value = ''
  cargando.value = true
  try {
    const res = await authStore.login(identificador.value, credencial.value || undefined)
    if (!res.ok) {
      errorMsg.value = res.error || 'Credenciales inválidas.'
      return
    }
    emit('autenticado')
  } catch (err: any) {
    const msg = String(err?.message || 'Error al iniciar sesión.')
    if (msg.includes('429') || msg.toLowerCase().includes('intentos')) {
      errorMsg.value = msg
    } else if (msg.includes('403') || msg.toLowerCase().includes('revocado') || msg.toLowerCase().includes('inactivo')) {
      errorMsg.value = msg
    } else {
      errorMsg.value = msg
    }
  } finally {
    cargando.value = false
  }
}
</script>
