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

      <div class="px-6 pt-5 pb-0">
        <div class="grid grid-cols-2 gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/80" role="tablist">
          <button
            type="button"
            role="tab"
            :aria-selected="modoLogin === 'pin'"
            :disabled="cargando"
            class="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            :class="modoLogin === 'pin' ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-600 hover:text-slate-900'"
            @click="cambiarModo('pin')"
          >
            PIN / Cédula
          </button>
          <button
            type="button"
            role="tab"
            :aria-selected="modoLogin === 'otp'"
            :disabled="cargando"
            class="min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer"
            :class="modoLogin === 'otp' ? 'bg-white text-[#0B132B] shadow-sm' : 'text-slate-600 hover:text-slate-900'"
            @click="cambiarModo('otp')"
          >
            Código por correo (OTP)
          </button>
        </div>
      </div>

      <form v-if="modoLogin === 'pin'" class="p-6 space-y-4" @submit.prevent="enviarLogin">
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

      <form v-else class="p-6 space-y-4" @submit.prevent="otpPaso === 1 ? solicitarCodigoOtp() : verificarCodigoOtp()">
        <div>
          <div class="flex items-center justify-between mb-1.5">
            <label for="otp-email" class="block text-xs font-bold text-slate-700 uppercase tracking-wider">
              Correo corporativo
            </label>
            <button
              v-if="otpPaso === 2"
              type="button"
              :disabled="cargando"
              class="text-[11px] font-semibold text-[#00A8E8] hover:underline cursor-pointer"
              @click="reiniciarPasoOtp"
            >
              Cambiar correo
            </button>
          </div>
          <input
            id="otp-email"
            v-model.trim="otpEmail"
            type="email"
            autocomplete="email"
            required
            :disabled="cargando || otpPaso === 2"
            placeholder="usuario@ocatics.com"
            class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00A8E8]/40 focus:border-[#00A8E8] disabled:bg-slate-100"
          />
        </div>

        <div
          v-if="infoMsg"
          role="status"
          class="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900 flex items-start gap-2"
        >
          <span class="material-symbols-outlined text-[16px] shrink-0 mt-0.5 text-[#00A8E8]">mark_email_read</span>
          <span>{{ infoMsg }}</span>
        </div>

        <div v-if="otpPaso === 2">
          <label for="otp-codigo" class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
            Código de verificación (6 dígitos)
          </label>
          <input
            id="otp-codigo"
            v-model.trim="otpCodigo"
            type="text"
            inputmode="numeric"
            autocomplete="one-time-code"
            maxlength="6"
            required
            :disabled="cargando"
            placeholder="000000"
            class="w-full min-h-[44px] px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm tracking-[0.25em] font-mono text-center text-slate-900 focus:outline-none focus:ring-2 focus:ring-[#00A8E8]/40 focus:border-[#00A8E8] disabled:bg-slate-100"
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
          v-if="otpPaso === 1"
          type="submit"
          :disabled="cargando || !otpEmail"
          class="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#00A8E8] hover:bg-[#0092cc] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
        >
          <span v-if="cargando" class="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
          <span v-else class="material-symbols-outlined text-[18px]">mail</span>
          <span>{{ cargando ? 'Enviando código...' : 'Enviar código' }}</span>
        </button>

        <div v-else class="space-y-2">
          <button
            type="submit"
            :disabled="cargando || !otpCodigo"
            class="w-full min-h-[44px] py-2.5 px-4 rounded-xl bg-[#FF5E14] hover:bg-[#e5520e] disabled:opacity-60 disabled:cursor-not-allowed text-white text-sm font-bold shadow-md transition-colors flex items-center justify-center gap-2 cursor-pointer"
          >
            <span v-if="cargando" class="material-symbols-outlined text-[18px] animate-spin">progress_activity</span>
            <span v-else class="material-symbols-outlined text-[18px]">verified_user</span>
            <span>{{ cargando ? 'Verificando código...' : 'Verificar e ingresar' }}</span>
          </button>

          <button
            type="button"
            :disabled="cargando"
            class="w-full min-h-[38px] py-2 px-3 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold transition-colors cursor-pointer"
            @click="solicitarCodigoOtp"
          >
            Reenviar código
          </button>
        </div>
      </form>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/services/api'
import { OCATICS_LOGO_SRC } from '@/constants/brand'

const emit = defineEmits<{ (e: 'autenticado'): void }>()
const authStore = useAuthStore()

const modoLogin = ref<'pin' | 'otp'>('pin')
const identificador = ref('')
const credencial = ref('')
const otpEmail = ref('')
const otpCodigo = ref('')
const otpPaso = ref<1 | 2>(1)
const cargando = ref(false)
const errorMsg = ref('')
const infoMsg = ref('')

function cambiarModo(modo: 'pin' | 'otp') {
  if (cargando.value) return
  modoLogin.value = modo
  errorMsg.value = ''
  infoMsg.value = ''
}

function reiniciarPasoOtp() {
  if (cargando.value) return
  otpPaso.value = 1
  otpCodigo.value = ''
  errorMsg.value = ''
  infoMsg.value = ''
}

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
    errorMsg.value = String(err?.message || 'Error al iniciar sesión.')
  } finally {
    cargando.value = false
  }
}

async function solicitarCodigoOtp() {
  if (cargando.value || !otpEmail.value) return
  errorMsg.value = ''
  infoMsg.value = ''
  cargando.value = true
  try {
    const res = await api.solicitarOtp(otpEmail.value)
    if (!res.ok) {
      errorMsg.value = res.error || 'No se pudo solicitar el código.'
      return
    }
    infoMsg.value =
      res.mensaje ||
      'Si el correo está registrado, se ha enviado un código de verificación válido por 10 minutos.'
    otpPaso.value = 2
  } catch (err: any) {
    errorMsg.value = String(err?.message || 'No se pudo solicitar el código de verificación.')
  } finally {
    cargando.value = false
  }
}

async function verificarCodigoOtp() {
  if (cargando.value || !otpEmail.value || !otpCodigo.value) return
  errorMsg.value = ''
  cargando.value = true
  try {
    const res = await api.verificarOtp(otpEmail.value, otpCodigo.value)
    if (!res.ok || !res.token || !res.usuario) {
      errorMsg.value = res.error || 'Código inválido o expirado.'
      return
    }
    authStore.aplicarSesion(res.usuario, res.token)
    emit('autenticado')
  } catch (err: any) {
    errorMsg.value = String(err?.message || 'Código inválido o expirado.')
  } finally {
    cargando.value = false
  }
}
</script>
