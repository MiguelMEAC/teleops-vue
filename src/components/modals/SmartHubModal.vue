<template>
  <Teleport to="body">
    <div
      v-if="visible && ticket"
      class="fixed inset-0 z-[9500] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-fadeIn"
      @click.self="$emit('close')"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden border-t-4 border-t-[#FF5E14] flex flex-col max-h-[94vh]">
        <!-- 1. Header Canónico SmartHub -->
        <div class="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF5E14] shrink-0">
              <Layers class="w-5 h-5" />
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono text-base font-bold text-slate-900">{{ ticket.numero_ticket }}</span>
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border"
                  :class="prioInfo.clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="prioInfo.punto"></span>
                  {{ prioInfo.etiqueta }}
                </span>
                <span class="px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                  {{ ticket.tipo_servicio }}
                </span>
                <span
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold border"
                  :class="estadoBadge.clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="estadoBadge.punto"></span>
                  {{ estadoBadge.etiqueta }}
                </span>
              </div>
              <h3 class="text-xs font-semibold text-slate-600 truncate max-w-md mt-0.5">
                {{ ticket.cliente_nombre }}
              </h3>
            </div>
          </div>
          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        <!-- 2. Stepper de Ciclo de Vida -->
        <div class="px-5 py-3 bg-slate-50 border-b border-slate-100 shrink-0">
          <div class="flex items-center justify-between max-w-xl mx-auto font-mono text-[10px]">
            <div
              v-for="(st, sIdx) in pasosCiclo"
              :key="st.key"
              class="flex items-center gap-1.5"
              :class="pasoActualIdx >= sIdx ? 'text-slate-900 font-bold' : 'text-slate-400 font-normal'"
            >
              <div
                class="w-5 h-5 rounded-full flex items-center justify-center text-[10px]"
                :class="pasoActualIdx >= sIdx ? 'bg-[#FF5E14] text-white shadow-2xs' : 'bg-slate-200 text-slate-500'"
              >
                {{ sIdx + 1 }}
              </div>
              <span class="max-sm:hidden inline">{{ st.label }}</span>
              <span v-if="sIdx < pasosCiclo.length - 1" class="text-slate-300 font-normal ml-1">→</span>
            </div>
          </div>
        </div>

        <!-- 3. Pestañas de Navegación del Modal -->
        <div class="px-5 pt-2 border-b border-slate-100 flex items-center gap-4 text-xs font-mono shrink-0">
          <button
            type="button"
            @click="tabActiva = 'ficha'"
            :class="tabActiva === 'ficha' ? 'border-b-2 border-[#FF5E14] text-[#FF5E14] font-bold pb-2' : 'text-slate-500 hover:text-slate-800 pb-2'"
            class="cursor-pointer transition-all"
          >
            Ficha del Servicio
          </button>
          <button
            type="button"
            @click="tabActiva = 'diagnostico'"
            :class="tabActiva === 'diagnostico' ? 'border-b-2 border-[#FF5E14] text-[#FF5E14] font-bold pb-2' : 'text-slate-500 hover:text-slate-800 pb-2'"
            class="cursor-pointer transition-all"
          >
            Diagnóstico &amp; Cierre
          </button>
          <button
            type="button"
            @click="tabActiva = 'bitacora'"
            :class="tabActiva === 'bitacora' ? 'border-b-2 border-[#FF5E14] text-[#FF5E14] font-bold pb-2' : 'text-slate-500 hover:text-slate-800 pb-2'"
            class="cursor-pointer transition-all"
          >
            Bitácora Histórica
          </button>
        </div>

        <!-- 4. Contenido Principal Scrollable -->
        <div class="p-5 space-y-4 overflow-y-auto flex-1 font-mono text-xs">
          <!-- TAB 1: FICHA TÉCNICA -->
          <div v-if="tabActiva === 'ficha'" class="space-y-3.5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Entidad / Abonado</span>
                <span class="text-sm font-bold text-slate-900 block leading-tight">{{ ticket.cliente_nombre }}</span>
                <span class="text-[11px] text-slate-500 mt-1 block">{{ ticket.actividad }}</span>
              </div>

              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Ubicación &amp; Coordenadas</span>
                <span class="text-xs font-bold text-slate-800 block">{{ ticket.zona || 'Santander' }}</span>
                <div v-if="ticket.coordenadas" class="mt-1 flex items-center gap-2">
                  <span class="text-[10px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                    📍 {{ ticket.coordenadas.lat }}, {{ ticket.coordenadas.lng }}
                  </span>
                  <a
                    :href="`https://maps.google.com/?q=${ticket.coordenadas.lat},${ticket.coordenadas.lng}`"
                    target="_blank"
                    class="text-[10px] text-sky-700 hover:underline flex items-center gap-0.5"
                  >
                    <span>Ver en mapa</span> ↗
                  </a>
                </div>
              </div>
            </div>

            <!-- Fila Cuadrilla y Contacto -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Cuadrilla Asignada</span>
                <div v-if="ticket.tecnico_nombre" class="flex items-center gap-2">
                  <Wrench class="w-4 h-4 text-slate-500" />
                  <span class="font-bold text-slate-900">{{ ticket.tecnico_nombre }}</span>
                </div>
                <div v-else class="text-slate-400 italic">
                  Sin cuadrilla asignada
                </div>
                <div v-if="ticket.fecha_programada" class="text-[10px] text-sky-700 mt-1">
                  📅 Visita: {{ ticket.fecha_programada }} {{ ticket.hora_programada || '08:00' }}
                </div>
              </div>

              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Contacto Telefónico</span>
                <div class="flex items-center justify-between">
                  <span class="font-bold text-slate-800">{{ ticket.telefono || 'Sin teléfono' }}</span>
                  <button
                    v-if="ticket.telefono"
                    type="button"
                    @click="copiarTelefono(ticket.telefono)"
                    class="px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] cursor-pointer"
                  >
                    Copiar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 2: DIAGNÓSTICO & CIERRE -->
          <div v-if="tabActiva === 'diagnostico'" class="space-y-3.5">
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Motivo de Falla / Diagnóstico</span>
              <p class="text-xs text-slate-700 leading-relaxed">
                {{ ticket.motivo_falla || 'Diagnóstico operativo en proceso por cuadrilla técnica asignada.' }}
              </p>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Puntos de Liquidación</span>
              <div class="flex items-center gap-2">
                <span class="text-sm font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  ⭐ {{ ticket.puntos || 1 }} Puntos
                </span>
                <span class="text-[10px] text-slate-500">
                  {{ ticket.tipo_servicio === 'INTERNO' ? '(Regla #7: 0 pts para labores internas)' : 'Válido para bonificación mensual' }}
                </span>
              </div>
            </div>

            <!-- Evidencias Fotográficas -->
            <div v-if="ticket.evidencias_urls && ticket.evidencias_urls.length > 0">
              <span class="text-[9px] uppercase font-bold text-slate-400 block mb-2">Evidencias Fotográficas de Campo</span>
              <div class="flex items-center gap-2.5 overflow-x-auto pb-1">
                <img
                  v-for="(img, iIdx) in ticket.evidencias_urls"
                  :key="iIdx"
                  :src="img"
                  class="w-16 h-16 object-cover rounded-xl border border-slate-200 shadow-2xs hover:scale-105 transition-transform cursor-pointer"
                  alt="Evidencia"
                  @click="abrirEvidencia(img)"
                />
              </div>
            </div>
          </div>

          <!-- TAB 3: BITÁCORA HISTÓRICA -->
          <div v-if="tabActiva === 'bitacora'" class="space-y-2.5">
            <div class="border-l-2 border-[#FF5E14] pl-3 py-1 space-y-1">
              <span class="text-[10px] font-bold text-[#FF5E14]">CREACIÓN DE LA ORDEN</span>
              <p class="text-slate-600 text-[11px]">Orden creada en plataforma. Fecha: {{ ticket.fecha_creacion }}</p>
            </div>
            <div v-if="ticket.fecha_programada" class="border-l-2 border-sky-600 pl-3 py-1 space-y-1">
              <span class="text-[10px] font-bold text-sky-700">PROGRAMACIÓN DE VISITA</span>
              <p class="text-slate-600 text-[11px]">
                Asignado a: {{ ticket.tecnico_nombre || 'Cuadrilla' }} para el {{ ticket.fecha_programada }}
              </p>
            </div>
            <div v-if="ticket.estado === 'Auditar' || ticket.estado === 'Cerrado'" class="border-l-2 border-amber-600 pl-3 py-1 space-y-1">
              <span class="text-[10px] font-bold text-amber-700">ENVIADO A AUDITORÍA TÉCNICA</span>
              <p class="text-slate-600 text-[11px]">Visita completada en campo. Documentación lista para validación.</p>
            </div>
            <div v-if="ticket.estado === 'Cerrado'" class="border-l-2 border-emerald-500 pl-3 py-1 space-y-1">
              <span class="text-[10px] font-bold text-emerald-600">CIERRE Y LIQUIDACIÓN</span>
              <p class="text-slate-600 text-[11px]">Orden auditada y liquidada con {{ ticket.puntos || 1 }} pts.</p>
            </div>
          </div>
        </div>

        <!-- 5. Footer con Botones de Acción Operativa -->
        <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between shrink-0">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-semibold text-xs cursor-pointer transition-all"
          >
            Cerrar Ficha
          </button>

          <div class="flex items-center gap-2 flex-wrap justify-end">
            <button
              v-if="ticket.coordenadas"
              type="button"
              @click="miniMapaAbierto = true"
              class="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              🗺️ Ver Mapa GPS
            </button>

            <!-- Programar / Reprogramar -->
            <button
              v-if="authStore.can('programar') && ['Creado', 'Pendiente', 'POSPONER', 'EN_ESPERA', 'PENDIENTE_REPROGRAMACION'].includes(ticket.estado)"
              type="button"
              @click="$emit('programar', ticket)"
              class="px-3.5 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Calendar class="w-3.5 h-3.5" />
              <span>{{ ticket.estado === 'Creado' ? 'Programar Visita' : 'Reprogramar' }}</span>
            </button>

            <!-- Confirmar Visita & Novedad (Programado) -->
            <button
              v-if="ticket.estado === 'Programado' && authStore.can('editar')"
              type="button"
              @click="ejecutarConfirmarVisita"
              class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Confirmar Visita
            </button>
            <button
              v-if="ticket.estado === 'Programado'"
              type="button"
              @click="ejecutarNovedadVisita"
              class="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Novedad
            </button>
            <button
              v-if="ticket.estado === 'Programado' && authStore.can('editar')"
              type="button"
              @click="ejecutarPosponer"
              class="px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Posponer
            </button>

            <!-- Enviar a Auditoría -->
            <button
              v-if="['Programado', 'Pendiente', 'En Ruta'].includes(ticket.estado)"
              type="button"
              @click="cambiarEstado('Auditar')"
              class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>Enviar a Auditoría</span>
            </button>

            <!-- Subsanar Evidencias (oculto para TECNICO) -->
            <button
              v-if="['REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(ticket.estado) && authStore.can('subsanar')"
              type="button"
              @click="ejecutarSubsanar"
              class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Subsanar Evidencias
            </button>

            <!-- Aprobar Auditoría -->
            <button
              v-if="(ticket.estado === 'Auditar' || ticket.estado === 'Auditoría') && authStore.can('aprobarAuditoria')"
              type="button"
              @click="cambiarEstado('Cerrado')"
              class="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>{{ Number(ticket.puntos || 0) > 0 ? 'Aprobar & Liquidar' : 'Aprobar Cierre' }}</span>
            </button>

            <!-- Cancelar (solo ADMIN) -->
            <button
              v-if="ticket.estado !== 'Cancelado' && authStore.can('cancelar')"
              type="button"
              @click="ejecutarCancelar"
              class="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>

    <MiniMapaModal
      :visible="miniMapaAbierto"
      :coordenadas="ticket?.coordenadas"
      :titulo="ticket?.cliente_nombre"
      :subtitulo="ticket?.numero_ticket"
      @close="miniMapaAbierto = false"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import { formatearEstadoLegible, obtenerBadgeEstado, normalizarPrioridad, obtenerPasoStepper } from '@/utils/ticketDisplay'
import MiniMapaModal from '@/components/modals/MiniMapaModal.vue'
import type { Ticket } from '@/types'
import {
  Layers,
  Wrench,
  Calendar,
  Send,
  CheckCircle2
} from 'lucide-vue-next'

const props = defineProps<{
  visible: boolean
  ticket: Ticket | null
}>()

const emit = defineEmits(['close', 'actualizar', 'actualizado', 'programar'])
const teleopsStore = useTeleOpsStore()

const tabActiva = ref<'ficha' | 'diagnostico' | 'bitacora'>('ficha')

const pasosCiclo = [
  { key: 'creado', label: 'Creado' },
  { key: 'programado', label: 'Programado' },
  { key: 'ruta', label: 'En Ruta' },
  { key: 'auditar', label: 'Auditoría' },
  { key: 'cerrado', label: 'Cerrado' }
]

const authStore = useAuthStore()
const miniMapaAbierto = ref(false)

const pasoActualIdx = computed(() => {
  const info = obtenerPasoStepper(props.ticket?.estado)
  return Math.max(0, Math.min(4, info.paso))
})

const prioInfo = computed(() => normalizarPrioridad(props.ticket?.prioridad))
const estadoBadge = computed(() => obtenerBadgeEstado(props.ticket?.estado))

function notificarYRefrescar(mensaje: string) {
  teleopsStore.invalidateAfterMutation('tickets')
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje } }))
  window.dispatchEvent(new CustomEvent('teleops:refrescar'))
  emit('actualizar', props.ticket)
  emit('actualizado', props.ticket)
  emit('close')
}

async function ejecutarConfirmarVisita() {
  if (!props.ticket) return
  try {
    await api.confirmarVisita(props.ticket.ticket_id, 'Visita confirmada desde SmartHub')
    notificarYRefrescar(`Visita confirmada en orden ${props.ticket.numero_ticket || props.ticket.ticket_id}.`)
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al confirmar visita' } }))
  }
}

async function ejecutarNovedadVisita() {
  if (!props.ticket) return
  const motivo = window.prompt('Describe la novedad de visita:')
  if (!motivo || !motivo.trim()) return
  try {
    await api.registrarNovedadVisita(props.ticket.ticket_id, motivo.trim())
    notificarYRefrescar(`Novedad registrada en ${props.ticket.numero_ticket || props.ticket.ticket_id}.`)
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al registrar novedad' } }))
  }
}

async function ejecutarPosponer() {
  if (!props.ticket) return
  const motivo = window.prompt('Motivo de posposición / espera:')
  if (!motivo || !motivo.trim()) return
  const seAsistio = window.confirm('¿El técnico alcanzó a asistir parcialmente a sitio? (Aceptar = En Espera con avance / Cancelar = Posponer sin desplazamiento)')
  const estadoDestino = seAsistio ? 'EN_ESPERA' : 'POSPONER'
  try {
    await api.posponerTicket(props.ticket.ticket_id, { estadoDestino, seAsistio, motivoPendiente: motivo.trim() })
    props.ticket.estado = estadoDestino
    notificarYRefrescar(`Orden actualizada a ${formatearEstadoLegible(estadoDestino)}.`)
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al posponer orden' } }))
  }
}

async function ejecutarSubsanar() {
  if (!props.ticket) return
  const url = window.prompt('URL https:// de evidencia subsanada (opcional):') || ''
  const obs = window.prompt('Observación de subsanación:') || 'Evidencias subsanadas'
  try {
    await api.subsanarTicket(props.ticket.ticket_id, { observacion: obs.trim(), evidenciasUrl: url.trim() || undefined })
    props.ticket.estado = 'Auditar'
    notificarYRefrescar(`Evidencias subsanadas. Orden devuelta a ${formatearEstadoLegible('Auditar')}.`)
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al subsanar evidencias' } }))
  }
}

async function ejecutarCancelar() {
  if (!props.ticket) return
  if (!window.confirm('¿Confirmas cancelar esta orden? Si estaba cerrada, sus puntos se revertirán a 0.')) return
  const motivo = window.prompt('Motivo de cancelación administrativa:')
  if (!motivo || !motivo.trim()) return
  try {
    await api.cancelarTicket(props.ticket.ticket_id, motivo.trim())
    props.ticket.estado = 'Cancelado'
    props.ticket.puntos = 0
    notificarYRefrescar(`Orden ${props.ticket.numero_ticket || props.ticket.ticket_id} cancelada.`)
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al cancelar orden' } }))
  }
}

function copiarTelefono(tel: string) {
  navigator.clipboard?.writeText(tel).catch(() => {})
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Teléfono copiado: ' + tel } }))
}

function abrirEvidencia(url: string) {
  window.open(url, '_blank')
}

async function cambiarEstado(nuevoEstado: string) {
  if (!props.ticket) return
  const prevEstado = props.ticket.estado
  props.ticket.estado = nuevoEstado
  teleopsStore.upsertTickets([props.ticket], true)
  try {
    if (nuevoEstado === 'Auditar') {
      await api.marcarAuditar(props.ticket.ticket_id, {
        solucion: props.ticket.solucion,
        procedimiento: props.ticket.procedimiento
      })
    } else if (nuevoEstado === 'Cerrado') {
      await api.aprobarTicket(props.ticket.ticket_id, {
        feedback: props.ticket.solucion,
        puntos: props.ticket.puntos
      })
    }
    notificarYRefrescar(`Orden ${props.ticket.numero_ticket || props.ticket.ticket_id} actualizada a ${formatearEstadoLegible(nuevoEstado)}.`)
  } catch (err: any) {
    props.ticket.estado = prevEstado
    teleopsStore.upsertTickets([props.ticket], true)
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Error actualizando estado: ' + (err?.message || 'Error de red') } }))
  }
}
</script>