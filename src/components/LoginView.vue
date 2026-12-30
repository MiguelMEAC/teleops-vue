<template>
  <div class="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 overflow-y-auto select-none font-sans">
    <div class="w-full max-w-md bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-8 shadow-2xl shadow-slate-200/60 my-auto">
      <!-- HEADER CORPORATIVO -->
      <div class="text-center mb-6">
        <img
          :src="OCATICS_LOGO_SRC"
          alt="OCA TICS S.A.S."
          class="h-12 w-auto max-w-[170px] mx-auto mb-3 object-contain drop-shadow-xs"
        />
        <div class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-orange-50 border border-orange-200 text-[#FF5E14] text-[11px] font-bold uppercase tracking-wider mb-3">
          <span class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
          OCA TICS · Portal de Tickets
        </div>
        <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight font-['Space_Grotesk',sans-serif]">
          Iniciar Sesión
        </h1>
        <p class="text-slate-500 text-xs sm:text-sm mt-1.5">
          Ingresa con tu correo corporativo o cédula y tu contraseña o PIN.
        </p>
      </div>

      <!-- FORMULARIO DE ACCESO -->
      <form class="space-y-4" @submit.prevent="enviarLogin">
        <div>
          <label
            for="login-identificador"
            class="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5"
          >
            Correo Electrónico o Cédula
          </label>
          <div class="relative">
            <span class="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
              badge
            </span>
            <input
              id="login-identificador"
              v-model.trim="identificador"
              type="text"
              autocomplete="username"
              required
              :disabled="cargando || enviandoOtp"
              placeholder="Digita tu correo o número de cédula"
              class="w-full min-h-[44px] pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5E14] focus:bg-white transition-all font-medium text-slate-800 disabled:opacity-60"
            />
          </div>
        </div>

        <div>
          <div class="flex items-center justify-between gap-2 mb-1.5">
            <label
              for="login-credencial"
              class="block text-xs font-bold text-slate-700 uppercase tracking-wider"
            >
              {{ modoOtp ? 'Código OTP (6 dígitos)' : 'Cédula o Contraseña' }}
            </label>
            <button
              type="button"
              :disabled="cargando || enviandoOtp"
              class="text-[11px] font-semibold text-[#FF5E14] hover:text-[#ea580c] disabled:opacity-60 transition-colors inline-flex items-center gap-1 cursor-pointer"
              @click="solicitarCodigoOtp"
            >
              <span class="material-symbols-outlined text-[14px]" :class="enviandoOtp ? 'animate-spin' : ''">
                {{ enviandoOtp ? 'progress_activity' : 'send' }}
              </span>
              <span>
                {{ enviandoOtp ? 'Enviando código...' : (modoOtp ? 'Reenviar código' : 'Solicitar código al correo') }}
              </span>
            </button>
          </div>

          <div class="relative">
            <span class="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-[18px]">
              {{ modoOtp ? 'pin' : 'key' }}
            </span>
            <input
              id="login-credencial"
              ref="credencialInputRef"
              v-model="credencial"
              :type="mostrarCredencial || modoOtp ? 'text' : 'password'"
              :inputmode="modoOtp ? 'numeric' : 'text'"
              :maxlength="modoOtp ? 6 : undefined"
              :autocomplete="modoOtp ? 'one-time-code' : 'current-password'"
              :disabled="cargando"
              :placeholder="modoOtp ? 'Digita los 6 dígitos' : 'Digita tu cédula, contraseña o código OTP'"
              class="w-full min-h-[44px] pl-10 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-[#FF5E14] focus:bg-white transition-all font-medium text-slate-800 font-mono disabled:opacity-60"
            />
            <button
              v-if="!modoOtp"
              type="button"
              class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              title="Mostrar/Ocultar credencial"
              @click="mostrarCredencial = !mostrarCredencial"
            >
              <span class="material-symbols-outlined text-[18px]">
                {{ mostrarCredencial ? 'visibility_off' : 'visibility' }}
              </span>
            </button>
          </div>

          <div class="flex items-center justify-between gap-2 mt-1">
            <p class="text-[11px] text-slate-400">
              {{
                modoOtp
                  ? 'Ingresa el código de 6 dígitos enviado a tu correo.'
                  : 'Ingresa con tu número de cédula, contraseña o solicita tu código OTP.'
              }}
            </p>
            <button
              v-if="modoOtp"
              type="button"
              :disabled="cargando"
              class="text-[11px] font-semibold text-slate-500 hover:text-[#FF5E14] whitespace-nowrap cursor-pointer"
              @click="volverAPin"
            >
              Usar cédula / PIN
            </button>
          </div>
        </div>

        <div
          v-if="infoMsg"
          role="status"
          class="px-3.5 py-2.5 rounded-xl bg-sky-50 border border-sky-200 text-xs font-medium text-sky-900 flex items-start gap-2"
        >
          <span class="material-symbols-outlined text-[16px] shrink-0 mt-0.5 text-[#00A8E8]">mark_email_read</span>
          <span>{{ infoMsg }}</span>
        </div>

        <div
          v-if="errorMsg"
          role="alert"
          class="px-3.5 py-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-start gap-2"
        >
          <span class="material-symbols-outlined text-[16px] shrink-0 mt-0.5">error</span>
          <span>{{ errorMsg }}</span>
        </div>

        <!-- BOTÓN PRINCIPAL DE INGRESO -->
        <button
          type="submit"
          :disabled="cargando || !identificador || (modoOtp && !credencial.trim())"
          class="w-full min-h-[44px] mt-2 py-3 px-4 bg-[#FF5E14] hover:bg-[#ea580c] active:scale-[0.99] disabled:opacity-60 disabled:cursor-not-allowed text-white font-bold text-sm rounded-xl shadow-md shadow-orange-500/20 transition-all flex items-center justify-center gap-2 cursor-pointer"
        >
          <span class="material-symbols-outlined text-[18px]" :class="cargando ? 'animate-spin' : ''">
            {{ cargando ? 'sync' : 'login' }}
          </span>
          <span>{{ cargando ? 'Verificando credencial...' : 'Ingresar al Sistema' }}</span>
        </button>
      </form>

      <!-- PIE DE SEGURIDAD -->
      <div class="mt-6 text-center text-[11px] text-slate-400 flex items-center justify-center gap-1.5">
        <span class="material-symbols-outlined text-[14px] text-emerald-600">verified_user</span>
        <span>Acceso seguro cifrado</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { nextTick, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { api } from '@/services/api'
import { OCATICS_LOGO_SRC } from '@/constants/brand'

const emit = defineEmits<{ (e: 'autenticado'): void }>()
const authStore = useAuthStore()

const identificador = ref('')
const credencial = ref('')
const modoOtp = ref(false)
const mostrarCredencial = ref(false)
const cargando = ref(false)
const enviandoOtp = ref(false)
const errorMsg = ref('')
const infoMsg = ref('')
const credencialInputRef = ref<HTMLInputElement | null>(null)

function volverAPin() {
  if (cargando.value) return
  modoOtp.value = false
  credencial.value = ''
  infoMsg.value = ''
  errorMsg.value = ''
}

async function enviarLogin() {
  if (cargando.value || !identificador.value) return
  errorMsg.value = ''
  cargando.value = true
  try {
    if (modoOtp.value) {
      const codigo = credencial.value.trim()
      if (!codigo) {
        errorMsg.value = 'Ingresa el código OTP de 6 dígitos.'
        return
      }
      const res = await api.verificarOtp(identificador.value, codigo)
      if (!res.ok || !res.token || !res.usuario) {
        errorMsg.value = res.error || 'Código inválido o expirado.'
        return
      }
      authStore.aplicarSesion(res.usuario, res.token)
      emit('autenticado')
      return
    }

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
  if (cargando.value || enviandoOtp.value) return
  errorMsg.value = ''
  infoMsg.value = ''
  if (!identificador.value) {
    errorMsg.value = 'Por favor escribe tu correo electrónico o número de cédula antes de solicitar el código.'
    return
  }
  enviandoOtp.value = true
  try {
    const res = await api.solicitarOtp(identificador.value)
    if (!res.ok) {
      errorMsg.value = res.error || 'No se pudo solicitar el código.'
      return
    }
    infoMsg.value =
      res.mensaje ||
      'Si el usuario está registrado, se ha enviado un código de verificación válido por 10 minutos.'
    modoOtp.value = true
    credencial.value = ''
    await nextTick()
    credencialInputRef.value?.focus()
  } catch (err: any) {
    errorMsg.value = String(err?.message || 'No se pudo solicitar el código de verificación.')
  } finally {
    enviandoOtp.value = false
  }
}
</script>
