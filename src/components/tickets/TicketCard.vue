<template>
  <div 
    class="bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all p-3.5 flex flex-col justify-between gap-2.5 h-full relative select-none"
    :class="glowClass"
  >
    <!-- 1. Header Tarjeta (Calco 1:1 de UI_TicketCard.html) -->
    <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
      <div class="flex items-center gap-2">
        <!-- Checkbox (Solo en Mesa de Tickets y Auditoría — NO en Programación) -->
        <input 
          v-if="contexto === 'tickets' || contexto === 'auditoria'"
          type="checkbox" 
          :checked="seleccionado"
          @change="$emit('toggle-select', ticket.ticket_id)"
          class="w-4 h-4 rounded border-slate-300 bg-white cursor-pointer mr-0.5"
          :class="contexto === 'auditoria' ? 'text-amber-700 focus:ring-amber-500 accent-[#0B132B]' : 'accent-[#0B132B]'"
        />
        
        <!-- Ticket ID -->
        <button 
          type="button" 
          @click="$emit('abrir-smarthub', ticket.ticket_id)"
          class="font-data-mono text-[12px] font-bold text-[#0B132B] hover:underline whitespace-nowrap cursor-pointer"
        >
          {{ ticket.numero_ticket }}
        </button>

        <!-- SLA Antigüedad Badge -->
        <span 
          v-if="ticket.sla_dias && ticket.estado !== 'Cerrado'" 
          class="inline-flex items-center gap-0.5 font-data-mono text-[10px] font-bold px-1.5 py-0.2 rounded border bg-rose-50 text-rose-700 border-rose-200"
          title="Días transcurridos desde creación"
        >
          <span class="w-1 h-1 rounded-full bg-rose-500"></span>
          {{ ticket.sla_dias }}d
        </span>
      </div>

      <!-- Prioridad, Tipo Entidad y Frecuencias -->
      <div class="flex items-center gap-1.5">
        <span 
          class="inline-flex items-center gap-1 px-1.5 py-0.2 rounded-full font-data-mono text-[10px] border"
          :class="prioInfo.clases"
        >
          <span class="w-1.5 h-1.5 rounded-full" :class="prioInfo.punto"></span>
          {{ prioInfo.etiqueta }}
        </span>

        <span class="font-data-mono text-[9px] text-slate-400 bg-slate-100 px-1.5 py-0.2 rounded uppercase">
          {{ tipoEntidadCorto }}
        </span>

        <span
          v-if="esRetiroBodega"
          class="inline-flex items-center gap-0.5 font-data-mono text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.2 rounded uppercase"
          title="Bodega notificada: se retirarán materiales en sitio"
        >
          RETIRO
        </span>

        <!-- Botón Frecuencias si es INFRA -->
        <button 
          v-if="tipoEntidadCorto === 'INFRA'"
          type="button"
          @click.stop="$emit('abrir-frecuencias', ticket.cliente_nombre)"
          class="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-semibold cursor-pointer shadow-2xs whitespace-nowrap"
          title="Ver frecuencias y espectro RF de esta torre"
        >
          <span class="material-symbols-outlined text-[12px] text-cyan-600">settings_input_antenna</span>
          <span>Frecuencias</span>
        </button>
      </div>
    </div>

    <!-- 2. Cuerpo: Entidad, Actividad y Cuadrilla -->
    <div class="cursor-pointer flex flex-col gap-1" @click="$emit('abrir-smarthub', ticket.ticket_id)">
      <h3 
        class="font-semibold text-[13px] text-slate-900 leading-snug break-words hover:text-sky-700 transition-colors line-clamp-2 min-h-[36px]" 
        :title="ticket.cliente_nombre"
      >
        {{ ticket.cliente_nombre }}
      </h3>

      <p 
        class="text-xs text-slate-500 leading-tight line-clamp-1 min-h-[16px]" 
        :title="ticket.actividad"
      >
        {{ ticket.actividad }}
      </p>

      <!-- Cuadrilla / Técnico & Agenda -->
      <div class="min-h-[20px] flex items-center gap-1.5 text-[10.5px] text-slate-600 font-data-mono mt-0.5 flex-wrap">
        <template v-if="ticket.tecnico_nombre">
          <span class="truncate max-w-[170px] inline-flex items-center gap-1" :title="'Cuadrilla: ' + ticket.tecnico_nombre">
            <span class="material-symbols-outlined text-[13px] text-slate-600">engineering</span>
            <span>{{ ticket.tecnico_nombre }}</span>
          </span>
          <span v-if="ticket.fecha_programada" class="text-slate-400">
            • {{ ticket.fecha_programada }}{{ ticket.hora_programada ? ' ' + ticket.hora_programada : '' }}
          </span>
          <span 
            v-if="contexto === 'programacion' || contexto === 'auditoria'"
            class="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded bg-amber-50 text-amber-800 border border-amber-200/80 text-[10px] font-data-mono shrink-0 cursor-help"
            :title="'Nota de Visita: ' + (ticket.observacion || 'Nota técnica de agenda')"
          >
            <span class="material-symbols-outlined text-[12px] text-amber-700">edit_note</span>
            <span>Nota</span>
          </span>
        </template>
        <template v-else>
          <span class="text-slate-400 italic text-[10.5px] inline-flex items-center gap-1">
            <span class="material-symbols-outlined text-[13px] text-slate-400">engineering</span>
            <span>Sin cuadrilla</span>
          </span>
        </template>
      </div>

      <!-- Miniatura de Evidencias Fotográficas -->
      <div 
        v-if="ticket.evidencias_urls && ticket.evidencias_urls.length > 0"
        class="pt-1.5 border-t border-slate-100 flex items-center gap-1.5 flex-wrap" 
        @click.stop
      >
        <span class="text-[10px] font-data-mono text-slate-500 font-semibold inline-flex items-center gap-1">
          <span class="material-symbols-outlined text-[13px] text-sky-700">photo_camera</span>
          <span>Evidencias ({{ ticket.evidencias_urls.length }}):</span>
        </span>
        <div class="flex items-center gap-1">
          <img 
            v-for="(url, idx) in ticket.evidencias_urls.slice(0, 3)" 
            :key="idx"
            :src="url"
            alt="Evidencia"
            class="w-7 h-7 object-cover rounded border border-slate-200 cursor-pointer hover:scale-105 transition-transform bg-slate-100"
          />
        </div>
      </div>
    </div>

    <!-- 3. Metadatos Fila A: Ubicación y Mini-Mapa GPS -->
    <div class="flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100">
      <div class="inline-flex items-center gap-1.5 text-[11.5px] text-slate-700 min-w-0">
        <span class="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0"></span>
        <span class="font-medium truncate" :title="'Zona: ' + ticket.zona">{{ ticket.zona || 'Sin Zona' }}</span>
      </div>

      <div v-if="coordsSeguro" class="flex items-center gap-1 shrink-0">
        <button 
          type="button" 
          @click.stop="$emit('ver-mapa', coordsSeguro)"
          class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200/80 font-data-mono text-[10.5px] font-semibold shrink-0 whitespace-nowrap transition-all shadow-2xs active:scale-95 cursor-pointer"
          :title="'Ver ubicación (' + coordsSeguro.lat.toFixed(4) + ', ' + coordsSeguro.lng.toFixed(4) + ')'"
        >
          <span class="material-symbols-outlined text-[13px] text-sky-600">location_on</span>
          <span>{{ coordsSeguro.lat.toFixed(4) }}, {{ coordsSeguro.lng.toFixed(4) }}</span>
        </button>
        <button
          type="button"
          @click.stop="miniMapaAbierto = true"
          class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-[#0B132B] hover:bg-[#1B284F] text-white text-[10px] font-semibold shrink-0 whitespace-nowrap transition-all shadow-2xs active:scale-95 cursor-pointer"
          title="Abrir Mini-Mapa y ruta GPS"
        >
          <MapPin class="w-3 h-3 text-[#FF5E14]" />
          <span>Mapa</span>
        </button>
      </div>
      <span v-else class="text-[10px] text-slate-400 font-data-mono">Sin GPS</span>
    </div>

    <!-- 4. Metadatos Fila B: Contacto y Puntos Otorgados -->
    <div class="flex items-center justify-between gap-2 text-xs">
      <button 
        v-if="ticket.telefono"
        type="button" 
        @click.stop="copiarTelefono(ticket.telefono)"
        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-50 hover:bg-blue-50 text-slate-700 hover:text-blue-700 font-data-mono text-[10.5px] font-medium border border-slate-200 hover:border-blue-300 transition-all cursor-pointer shadow-2xs shrink-0 whitespace-nowrap active:scale-95" 
        title="Click para copiar"
      >
        <span class="material-symbols-outlined text-[12px] text-sky-700">call</span>
        <span>{{ ticket.telefono }}</span>
      </button>
      <span v-else class="text-[10.5px] text-slate-400 italic shrink-0">Sin teléfono</span>

      <span class="font-data-mono text-[10px] font-semibold text-slate-600 bg-slate-100/90 px-1.5 py-0.5 rounded border border-slate-200/70 shrink-0 inline-flex items-center gap-0.5">
        <span class="material-symbols-outlined text-[12px] text-amber-500">stars</span>
        <span>{{ ticket.puntos }} pts</span>
      </span>
    </div>

    <!-- 5. Footer: Estado y Acción Contextual -->
    <div class="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
      <!-- Badge de Estado -->
      <span 
        class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border whitespace-nowrap"
        :class="estadoBadge.clases"
      >
        <span class="w-1.5 h-1.5 rounded-full" :class="estadoBadge.punto"></span>
        {{ estadoBadge.etiqueta }}
      </span>

      <!-- Botón de Acción según Contexto -->
      <template v-if="contexto === 'programacion'">
        <button 
          v-if="ticket.estado === 'Creado' || ticket.estado === 'Pendiente'"
          type="button" 
          @click="$emit('despachar', ticket.ticket_id)"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B132B] hover:bg-[#1B284F] active:scale-95 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <span>Despachar →</span>
        </button>
        <button 
          v-else-if="ticket.estado === 'Cerrado'"
          type="button" 
          @click="$emit('abrir-smarthub', ticket.ticket_id)"
          class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-medium shadow-2xs transition-all cursor-pointer whitespace-nowrap"
        >
          <span>Ver</span>
        </button>
        <button 
          v-else
          type="button" 
          @click="$emit('reagendar', ticket.ticket_id)"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 active:scale-95 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <span>Reagendar ▾</span>
        </button>
      </template>
      <template v-else-if="contexto === 'auditoria'">
        <div class="flex items-center gap-1">
          <button 
            type="button" 
            @click="$emit('rechazar', ticket.ticket_id)"
            class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 border border-rose-200 active:scale-95 text-rose-700 text-xs font-semibold transition-all cursor-pointer shadow-2xs whitespace-nowrap"
          >
            <span>Rechazar</span>
          </button>
          <button 
            type="button" 
            @click="$emit('aprobar', ticket.ticket_id)"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 active:scale-95 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          >
            <span>Aprobar</span>
          </button>
        </div>
      </template>
      <template v-else>
        <button 
          type="button" 
          @click="$emit('abrir-smarthub', ticket.ticket_id)"
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B132B] hover:bg-[#1B284F] active:scale-95 text-white text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
        >
          <span>SmartHub →</span>
        </button>
      </template>
    </div>

    <MiniMapaModal
      v-if="coordsSeguro"
      :visible="miniMapaAbierto"
      :lat="coordsSeguro.lat"
      :lng="coordsSeguro.lng"
      :coordenadas="ticket.coordenadas"
      :titulo="ticket.cliente_nombre"
      :subtitulo="ticket.numero_ticket"
      @close="miniMapaAbierto = false"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed } from 'vue'
import { MapPin } from 'lucide-vue-next'
import type { Ticket } from '@/types'
import { obtenerBadgeEstado, normalizarPrioridad } from '@/utils/ticketDisplay'
import { extraerCoordenadas, validarCoordenadas, type CoordenadasValidas } from '@/utils/geoCoords'
import MiniMapaModal from '@/components/modals/MiniMapaModal.vue'

const props = withDefaults(defineProps<{
  ticket: Ticket
  seleccionado?: boolean
  contexto?: 'tickets' | 'programacion' | 'smarthub' | 'auditoria'
}>(), {
  seleccionado: false,
  contexto: 'tickets'
})

const miniMapaAbierto = ref(false)

defineEmits(['toggle-select', 'abrir-smarthub', 'abrir-frecuencias', 'ver-mapa', 'despachar', 'reagendar', 'programar', 'rechazar', 'aprobar'])

const glowClass = computed(() => {
  const est = (props.ticket.estado || '').toUpperCase()
  if (est === 'PENDIENTE' || est === 'ASIGNADO' || est === 'EN_ESPERA') return 'border-l-4 border-l-amber-500'
  if (est === 'PROGRAMADO') return 'border-l-4 border-l-sky-600'
  if (est === 'AUDITAR' || est === 'AUDITORÍA') return 'border-l-4 border-l-amber-600'
  if (est === 'CERRADO') return 'border-l-4 border-l-emerald-500'
  if (est === 'CANCELADO' || est.includes('REPROGRAMA')) return 'border-l-4 border-l-rose-500'
  return 'border-l-4 border-l-slate-300'
})

const prioInfo = computed(() => normalizarPrioridad(props.ticket.prioridad))
const estadoBadge = computed(() => obtenerBadgeEstado(props.ticket.estado))

const tipoEntidadCorto = computed(() => {
  const t = props.ticket.tipo_servicio
  if (t === 'INFRAESTRUCTURA' || t === 'INFRA') return 'INFRA'
  if (t === 'ESCUELA') return 'ESCUELA'
  if (t === 'INTERNO') return 'INTERNO'
  return 'CLIENTE'
})

const esRetiroBodega = computed(() => {
  const proc = (props.ticket.procedimiento || '').toUpperCase()
  const act = (props.ticket.actividad || '').toUpperCase()
  return proc.includes('RETIRO BODEGA') || act.includes('DESINSTALAC')
})

const coordsSeguro = computed<CoordenadasValidas | null>(() => {
  const c: unknown = props.ticket?.coordenadas
  if (!c) return null
  if (Array.isArray(c)) {
    return validarCoordenadas(c[0], c[1])
  }
  return extraerCoordenadas(c)
})

function copiarTelefono(tel: string) {
  navigator.clipboard?.writeText(tel).catch(() => {})
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Teléfono copiado: ' + tel } }))
}
</script>
