<template>
  <Teleport to="body">
    <div
      v-if="visible && ticket"
      class="fixed inset-0 z-[9600] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 animate-fadeIn"
      @click.self="$emit('close')"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden border-t-4 border-t-[#0B132B] flex flex-col max-h-[92vh]">
        <!-- Header -->
        <div class="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700 shrink-0">
              <Calendar class="w-4 h-4" />
            </div>
            <div>
              <div class="flex items-center gap-1.5 flex-wrap">
                <span class="font-mono text-xs font-bold text-slate-900">{{ ticket.numero_ticket }}</span>
                <span class="px-1.5 py-0.2 rounded font-mono text-[9px] font-bold uppercase bg-slate-100 text-slate-500">
                  {{ ticket.tipo_servicio }}
                </span>
                <span
                  class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] border"
                  :class="normalizarPrioridad(ticket.prioridad).clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="normalizarPrioridad(ticket.prioridad).punto"></span>
                  {{ normalizarPrioridad(ticket.prioridad).etiqueta }}
                </span>
                <span
                  class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full text-[9px] border font-semibold"
                  :class="obtenerBadgeEstado(ticket.estado).clases"
                >
                  {{ obtenerBadgeEstado(ticket.estado).etiqueta }}
                </span>
              </div>
              <h3 class="text-xs text-slate-500 truncate max-w-[280px]">{{ ticket.cliente_nombre }}</h3>
            </div>
          </div>
          <button
            type="button"
            @click="$emit('close')"
            class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        <!-- Body -->
        <div class="p-5 space-y-4 overflow-y-auto flex-1 font-mono text-xs">
          <!-- Resumen de Orden -->
          <div class="p-3 bg-slate-50 rounded-xl border border-slate-200 space-y-1.5">
            <div class="flex justify-between items-center">
              <span class="text-slate-500">Actividad:</span>
              <span class="font-bold text-slate-800 text-right truncate max-w-[220px]">{{ ticket.actividad }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-500">Zona / Cobertura:</span>
              <span class="font-bold text-slate-800">{{ ticket.zona || 'Santander' }}</span>
            </div>
            <div class="flex justify-between items-center">
              <span class="text-slate-500">Puntos Asignados:</span>
              <span class="font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200 text-[10px]">
                ⭐ {{ ticket.puntos || 1 }} pts
              </span>
            </div>
          </div>

          <!-- Selector de Fecha y Hora -->
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-slate-700 font-bold mb-1">Fecha de Programación *</label>
              <input
                type="date"
                v-model="fecha"
                class="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
              />
            </div>
            <div>
              <label class="block text-slate-700 font-bold mb-1">Franja Horaria *</label>
              <select
                v-model="hora"
                class="w-full h-9 px-3 rounded-xl border border-slate-300 bg-white text-xs font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none cursor-pointer"
              >
                <option value="08:00">08:00 AM (Jornada Mañana)</option>
                <option value="10:30">10:30 AM (Media Mañana)</option>
                <option value="14:00">02:00 PM (Jornada Tarde)</option>
                <option value="16:00">04:00 PM (Cierre de Día)</option>
              </select>
            </div>
          </div>

          <!-- Selector de Técnico / Cuadrilla -->
          <div>
            <label class="block text-slate-700 font-bold mb-1.5 flex items-center justify-between">
              <span>Seleccionar Cuadrilla Responsable *</span>
              <span class="text-[10px] text-slate-400 font-normal">({{ tecnicos.length }} disponibles)</span>
            </label>
            <div class="space-y-1.5 max-h-48 overflow-y-auto p-1 border border-slate-200 rounded-xl bg-slate-50/50">
              <div
                v-for="tec in tecnicos"
                :key="tec.tecnico_id"
                @click="tecnicoId = tec.tecnico_id"
                class="p-2.5 rounded-xl border transition-all cursor-pointer flex items-center justify-between"
                :class="tecnicoId === tec.tecnico_id ? 'bg-sky-50 border-sky-300 ring-1 ring-sky-200' : 'bg-white border-slate-200 hover:border-slate-300'"
              >
                <div class="flex items-center gap-2">
                  <div
                    class="w-4 h-4 rounded-full border flex items-center justify-center"
                    :class="tecnicoId === tec.tecnico_id ? 'border-[#0B132B] bg-[#0B132B]' : 'border-slate-300 bg-white'"
                  >
                    <span v-if="tecnicoId === tec.tecnico_id" class="w-1.5 h-1.5 rounded-full bg-white"></span>
                  </div>
                  <div>
                    <span class="font-bold text-slate-900 block leading-tight">{{ tec.nombre }}</span>
                    <span class="text-[10px] text-slate-400">{{ tec.cuadrilla || 'Cuadrilla Principal' }}</span>
                  </div>
                </div>
                <span class="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                  {{ tec.telefono || 'Sin teléfono' }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="px-5 py-3 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2 shrink-0">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-semibold cursor-pointer transition-all"
          >
            Cancelar
          </button>
          <button
            type="button"
            :disabled="!tecnicoId || !fecha || enviando"
            @click="confirmarAsignacion"
            class="px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] disabled:opacity-50 text-white text-xs font-bold cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
          >
            <Check class="w-3.5 h-3.5" />
            <span>{{ enviando ? 'Programando...' : 'Confirmar y Programar' }}</span>
          </button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, watch, onMounted } from 'vue'
import { api } from '@/services/api'
import { normalizarPrioridad, obtenerBadgeEstado } from '@/utils/ticketDisplay'
import type { Ticket, Tecnico } from '@/types'
import { Calendar, Check } from 'lucide-vue-next'

const props = defineProps<{
  visible: boolean
  ticket: Ticket | null
}>()

const emit = defineEmits(['close', 'asignado'])

const tecnicos = ref<Tecnico[]>([])
const tecnicoId = ref('')
const fecha = ref('')
const hora = ref('08:00')
const enviando = ref(false)

watch(() => props.visible, (v) => {
  if (v && props.ticket) {
    tecnicoId.value = props.ticket.tecnico_id || (tecnicos.value[0]?.tecnico_id ?? '')
    const hoy = new Date()
    const manana = new Date(hoy.getTime() + 86400000)
    fecha.value = props.ticket.fecha_programada || manana.toISOString().split('T')[0]
    hora.value = props.ticket.hora_programada || '08:00'
  }
})

async function cargarTecnicos() {
  try {
    tecnicos.value = await api.getTecnicos()
    if (!tecnicoId.value && tecnicos.value.length > 0) {
      tecnicoId.value = tecnicos.value[0].tecnico_id
    }
  } catch (err) {
    console.error('Error al cargar técnicos:', err)
  }
}

async function confirmarAsignacion() {
  if (!props.ticket || !tecnicoId.value || !fecha.value) return
  enviando.value = true
  try {
    const res = await api.programarTicket(props.ticket.ticket_id, tecnicoId.value, fecha.value)
    if (res.ok) {
      emit('asignado', {
        ...props.ticket,
        estado: 'Programado',
        tecnico_id: tecnicoId.value,
        fecha_programada: fecha.value,
        hora_programada: hora.value
      })
      emit('close')
    } else {
      window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Error al programar: ' + (res.error || 'Respuesta no satisfactoria') } }))
    }
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Error al programar visita: ' + err.message } }))
  } finally {
    enviando.value = false
  }
}

onMounted(() => {
  cargarTecnicos()
})
</script>