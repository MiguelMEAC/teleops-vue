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
                  class="px-2 py-0.5 rounded-full font-mono text-[10px] font-bold uppercase"
                  :class="prioClass"
                >
                  {{ ticket.prioridad }}
                </span>
                <span class="px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                  {{ ticket.tipo_servicio }}
                </span>
                <span
                  class="px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold"
                  :class="estadoClass"
                >
                  ● {{ ticket.estado }}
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

          <div class="flex items-center gap-2">
            <!-- Botón Programar si está Creado / Pendiente -->
            <button
              v-if="ticket.estado === 'Creado' || ticket.estado === 'Pendiente'"
              type="button"
              @click="$emit('programar', ticket)"
              class="px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Calendar class="w-3.5 h-3.5" />
              <span>Programar Visita</span>
            </button>

            <!-- Botón Despachar si está Programado -->
            <button
              v-if="ticket.estado === 'Programado'"
              type="button"
              @click="cambiarEstado('En Ruta')"
              class="px-4 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Send class="w-3.5 h-3.5" />
              <span>Despachar (En Ruta)</span>
            </button>

            <!-- Botón Enviar a Auditoría si está En Ruta -->
            <button
              v-if="ticket.estado === 'En Ruta'"
              type="button"
              @click="cambiarEstado('Auditar')"
              class="px-4 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>Completar Visita</span>
            </button>

            <!-- Botón Liquidar si está Auditar -->
            <button
              v-if="ticket.estado === 'Auditar' || ticket.estado === 'Auditoría'"
              type="button"
              @click="cambiarEstado('Cerrado')"
              class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>{{ Number(ticket.puntos || 0) > 0 ? 'Aprobar & Liquidar Puntos' : 'Aprobar Cierre' }}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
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

const pasoActualIdx = computed(() => {
  const est = (props.ticket?.estado || '').toLowerCase()
  if (est === 'cerrado') return 4
  if (est === 'auditar' || est === 'auditoría') return 3
  if (est === 'en ruta') return 2
  if (est === 'programado') return 1
  return 0
})

const prioClass = computed(() => {
  const p = props.ticket?.prioridad
  if (p === 'Alta') return 'bg-rose-50 text-rose-800 border border-rose-200'
  if (p === 'Media') return 'bg-amber-50 text-amber-800 border border-amber-200'
  return 'bg-slate-100 text-slate-700 border border-slate-200'
})

const estadoClass = computed(() => {
  const est = (props.ticket?.estado || '').toLowerCase()
  if (est === 'cerrado') return 'bg-emerald-50 text-emerald-700 border border-emerald-200'
  if (est === 'auditar' || est === 'auditoría') return 'bg-amber-50 text-amber-800 border border-amber-200'
  if (est === 'en ruta') return 'bg-sky-50 text-sky-800 border border-sky-200'
  if (est === 'programado') return 'bg-sky-50 text-sky-800 border border-sky-200'
  return 'bg-amber-50 text-amber-700 border border-amber-200'
})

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
      await api.enviarAAuditar(props.ticket.ticket_id, {
        solucion: props.ticket.solucion,
        procedimiento: props.ticket.procedimiento
      })
    } else if (nuevoEstado === 'Cerrado') {
      await api.cerrarTicket(props.ticket.ticket_id, {
        solucion: props.ticket.solucion,
        puntos: props.ticket.puntos
      })
    }
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Orden ${props.ticket.numero_ticket || props.ticket.ticket_id} actualizada a ${nuevoEstado}.` } }))
    window.dispatchEvent(new CustomEvent('teleops:refrescar'))
    emit('actualizar', props.ticket)
    emit('actualizado', props.ticket)
    emit('close')
  } catch (err: any) {
    props.ticket.estado = prevEstado
    teleopsStore.upsertTickets([props.ticket], true)
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Error actualizando estado: ' + (err?.message || 'Error de red') } }))
  }
}
</script>