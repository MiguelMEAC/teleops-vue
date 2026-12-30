<template>
  <div 
    class="bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all p-3.5 flex flex-col justify-between gap-2.5 h-full min-w-0 overflow-hidden relative select-none"
    :class="glowClass"
  >
    <!-- 1. Cabecera Tarjeta (Calco 1:1 de UI_TicketCard.html) -->
    <div class="flex flex-col gap-1.5 border-b border-slate-100 pb-2 min-w-0">
      <!-- Primera línea: Checkbox + Ticket ID + Copiar + Días SLA -->
      <div class="flex items-center justify-between gap-1.5 min-w-0">
        <div class="flex items-center gap-1 min-w-0">
          <!-- Checkbox (Solo en Mesa de Tickets y Auditoría — NO en Programación) -->
          <input 
            v-if="contexto === 'tickets' || contexto === 'auditoria'"
            type="checkbox" 
            :checked="seleccionado"
            @change="$emit('toggle-select', ticket.ticket_id)"
            class="w-4 h-4 rounded border-slate-300 bg-white cursor-pointer mr-0.5 shrink-0"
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

          <!-- Botón Copiar Resumen -->
          <button
            type="button"
            @click.stop="copiarResumenTicket"
            class="w-7 h-7 inline-flex items-center justify-center rounded-md transition-colors cursor-pointer shrink-0"
            :class="copiadoResumen ? 'text-emerald-600 bg-emerald-50' : 'text-slate-400 hover:text-blue-700 hover:bg-blue-50'"
            title="Copiar resumen del ticket"
          >
            <span class="material-symbols-outlined text-[14px]">{{ copiadoResumen ? 'check' : 'content_copy' }}</span>
          </button>

          <!-- SLA Antigüedad Badge -->
          <span 
            v-if="ticket.sla_dias !== undefined && ticket.sla_dias !== null && !esEstadoFinal" 
            class="inline-flex items-center gap-1 font-data-mono text-[10px] font-bold px-1.5 py-0.5 rounded border shrink-0"
            :class="slaBadgeClass"
            title="Días transcurridos desde creación"
          >
            <span class="w-1 h-1 rounded-full" :class="slaPuntoClass"></span>
            {{ ticket.sla_dias }}d
          </span>
        </div>

        <!-- Badges auxiliares derecha (RETIRO / Frecuencias) -->
        <div class="flex items-center gap-1 shrink-0">
          <span
            v-if="esRetiroBodega"
            class="inline-flex items-center gap-0.5 font-data-mono text-[9px] font-bold text-amber-800 bg-amber-100 border border-amber-300 px-1.5 py-0.5 rounded uppercase"
            title="Bodega notificada: se retirarán materiales en sitio"
          >
            RETIRO
          </span>

          <button 
            v-if="tipoServicioCompleto === 'INFRAESTRUCTURA'"
            type="button"
            @click.stop="$emit('abrir-frecuencias', ticket.cliente_nombre)"
            class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 text-[10px] font-semibold cursor-pointer shadow-2xs whitespace-nowrap"
            title="Ver frecuencias y espectro RF de esta torre"
          >
            <span class="material-symbols-outlined text-[12px] text-cyan-600">settings_input_antenna</span>
            <span>Frecuencias</span>
          </button>
        </div>
      </div>

      <!-- Segunda línea: Pill de Estado + Pill de Tipo -->
      <div class="flex items-center justify-between gap-1.5 flex-wrap min-w-0">
        <span 
          class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-semibold border whitespace-nowrap"
          :class="estadoBadge.clases"
        >
          <span class="w-1.5 h-1.5 rounded-full" :class="estadoBadge.punto"></span>
          {{ estadoBadge.etiqueta }}
        </span>

        <span class="font-data-mono text-[9.5px] font-semibold text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded uppercase shrink-0">
          {{ tipoServicioCompleto }}
        </span>
      </div>
    </div>

    <!-- 2. Cuerpo: Entidad, Actividad, Subtítulo Falla y Cuadrilla -->
    <div class="cursor-pointer flex flex-col gap-1 min-w-0" @click="$emit('abrir-smarthub', ticket.ticket_id)">
      <h3 
        class="font-bold text-[13px] text-slate-900 leading-snug break-words hover:text-sky-700 transition-colors line-clamp-2 min-h-[36px]" 
        :title="ticket.cliente_nombre"
      >
        {{ ticket.cliente_nombre }}
      </h3>

      <p 
        class="text-xs font-semibold text-slate-700 leading-tight line-clamp-1" 
        :title="ticket.actividad"
      >
        {{ ticket.actividad }}
      </p>

      <p
        v-if="subtituloFalla"
        class="text-[11px] text-slate-500 leading-tight line-clamp-1"
        :title="subtituloFalla"
      >
        {{ subtituloFalla }}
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
            class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200/80 text-[10px] font-data-mono shrink-0 cursor-help"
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

    <!-- 3. Metadatos Fila A: Zona y Chip GPS Azul Claro (Mini-Mapa Directo) -->
    <div class="flex items-center justify-between gap-2 text-xs pt-2 border-t border-slate-100">
      <div class="inline-flex items-center gap-1.5 text-[11.5px] text-slate-700 min-w-0">
        <span class="w-1.5 h-1.5 rounded-full bg-sky-600 shrink-0"></span>
        <span class="font-medium truncate" :title="'Zona: ' + ticket.zona">{{ ticket.zona || 'Sin Zona' }}</span>
      </div>

      <button
        v-if="coordsSeguro"
        type="button"
        @click.stop="miniMapaAbierto = true"
        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200/80 font-data-mono text-[10.5px] font-semibold shrink-0 whitespace-nowrap transition-all shadow-2xs active:scale-95 cursor-pointer"
        :title="'Ver en Mini-Mapa interactivo (' + coordsSeguro.lat.toFixed(4) + ', ' + coordsSeguro.lng.toFixed(4) + ')'"
      >
        <span class="material-symbols-outlined text-[13px] text-sky-600">location_on</span>
        <span>{{ coordsSeguro.lat.toFixed(4) }}, {{ coordsSeguro.lng.toFixed(4) }}</span>
        <span class="material-symbols-outlined text-[12px] text-sky-500">map</span>
      </button>
      <span v-else class="text-[10px] text-slate-400 font-data-mono">Sin GPS</span>
    </div>

    <!-- 4. Metadatos Fila B: Teléfono y Puntos Otorgados -->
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
        <span>{{ ticket.puntos ?? 0 }} pts</span>
      </span>
    </div>

    <!-- 5. Footer: Prioridad y Acción Contextual (Calco UI_TicketCard.html) -->
    <div class="mt-auto pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
      <span 
        class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-data-mono text-[10.5px] border whitespace-nowrap"
        :class="prioInfo.clases"
      >
        <span class="w-1.5 h-1.5 rounded-full" :class="prioInfo.punto"></span>
        <span>Prioridad {{ prioInfo.etiqueta }}</span>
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
          class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg active:scale-95 text-xs font-semibold shadow-xs transition-all cursor-pointer whitespace-nowrap"
          :class="estiloAccionEstado.clases"
        >
          <span class="material-symbols-outlined text-[13px]">{{ estiloAccionEstado.icono }}</span>
          <span>{{ estiloAccionEstado.etiqueta }}</span>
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
import type { Ticket } from '@/types'
import { obtenerBadgeEstado, normalizarPrioridad, normalizarTipoServicio } from '@/utils/ticketDisplay'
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
const copiadoResumen = ref(false)

defineEmits(['toggle-select', 'abrir-smarthub', 'abrir-frecuencias', 'ver-mapa', 'despachar', 'reagendar', 'programar', 'rechazar', 'aprobar'])

const estadoClave = computed(() =>
  String(props.ticket.estado || 'Creado')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
)

const esEstadoFinal = computed(() => estadoClave.value === 'CERRADO' || estadoClave.value === 'CANCELADO')

const glowClass = computed(() => {
  const est = estadoClave.value
  if (est === 'CREADO') return 'border-l-4 border-l-blue-600'
  if (est === 'PROGRAMADO' || est === 'EN_RUTA') return 'border-l-4 border-l-indigo-500'
  if (est === 'PENDIENTE' || est === 'EN_ESPERA' || est === 'POSPONER') return 'border-l-4 border-l-amber-500'
  if (est === 'PENDIENTE_REPROGRAMACION') return 'border-l-4 border-l-rose-600'
  if (est === 'AUDITAR' || est === 'AUDITORIA') return 'border-l-4 border-l-purple-500'
  if (est === 'REVISOR_SOPORTE' || est === 'DEBUILT_PENDIENTE') return 'border-l-4 border-l-blue-600'
  if (est === 'CERRADO') return 'border-l-4 border-l-emerald-500'
  if (est === 'CANCELADO') return 'border-l-4 border-l-rose-500'
  return 'border-l-4 border-l-slate-300'
})

const prioInfo = computed(() => normalizarPrioridad(props.ticket.prioridad))
const estadoBadge = computed(() => obtenerBadgeEstado(props.ticket.estado))
const tipoServicioCompleto = computed(() => normalizarTipoServicio(props.ticket.tipo_servicio) || 'CLIENTE')

const slaBadgeClass = computed(() => {
  const dias = Number(props.ticket.sla_dias ?? 0)
  return dias >= 5
    ? 'bg-rose-50 text-rose-700 border-rose-200'
    : 'bg-amber-50 text-amber-800 border-amber-200'
})

const slaPuntoClass = computed(() => {
  const dias = Number(props.ticket.sla_dias ?? 0)
  return dias >= 5 ? 'bg-rose-500' : 'bg-amber-500'
})

const esRetiroBodega = computed(() => {
  const proc = (props.ticket.procedimiento || '').toUpperCase()
  const act = (props.ticket.actividad || '').toUpperCase()
  return proc.includes('RETIRO BODEGA') || act.includes('DESINSTALAC')
})

const subtituloFalla = computed(() => {
  const raw = String(
    props.ticket.motivo_falla ||
    (props.ticket as any).falla_reportada ||
    (props.ticket as any).descripcion ||
    ''
  ).trim()
  if (!raw) return ''

  const cMatch = raw.match(/CAUSA:\s*([\s\S]*?)(?=\r?\n(?:PROCEDIMIENTO|SOLUCION):|$)/i)
  const pMatch = raw.match(/PROCEDIMIENTO:\s*([\s\S]*?)(?=\r?\nSOLUCION:|$)/i)

  if (cMatch || pMatch) {
    const causa = cMatch ? cMatch[1].replace(/\s+/g, ' ').trim() : ''
    let obs = ''
    if (pMatch) {
      const oMatch = pMatch[1].match(/Obs:\s*([\s\S]*)$/i)
      if (oMatch) obs = oMatch[1].replace(/\s+/g, ' ').trim()
    }
    return [causa, obs ? `Obs: ${obs}` : ''].filter(Boolean).join(' · ')
  }

  return raw.split(/\r?\nSOLUCION:/i)[0].replace(/\s+/g, ' ').trim()
})

const estiloAccionEstado = computed(() => {
  const est = estadoClave.value
  if (est === 'AUDITAR' || est === 'AUDITORIA') {
    return { clases: 'bg-purple-600 hover:bg-purple-700 text-white', etiqueta: 'Auditar →', icono: 'verified' }
  }
  if (est === 'PROGRAMADO' || est === 'EN_RUTA') {
    return { clases: 'bg-indigo-600 hover:bg-indigo-700 text-white', etiqueta: 'En Ruta →', icono: 'event' }
  }
  if (est === 'CREADO') {
    return { clases: 'bg-blue-600 hover:bg-blue-700 text-white', etiqueta: 'Despachar →', icono: 'fiber_new' }
  }
  if (est === 'PENDIENTE' || est === 'EN_ESPERA' || est === 'POSPONER') {
    return { clases: 'bg-amber-600 hover:bg-amber-700 text-white', etiqueta: 'Asignar →', icono: 'hourglass_top' }
  }
  if (est === 'CERRADO') {
    return { clases: 'bg-emerald-600 hover:bg-emerald-700 text-white', etiqueta: 'Cerrado ✓', icono: 'task_alt' }
  }
  if (est === 'CANCELADO' || est.includes('REPROGRAMA')) {
    return { clases: 'bg-rose-600 hover:bg-rose-700 text-white', etiqueta: 'Reagendar →', icono: 'update' }
  }
  return { clases: 'bg-[#0B132B] hover:bg-[#1B284F] text-white', etiqueta: 'SmartHub →', icono: 'arrow_forward' }
})

const coordsSeguro = computed<CoordenadasValidas | null>(() => {
  const c: unknown = props.ticket?.coordenadas
  if (!c) return null
  if (Array.isArray(c)) {
    return validarCoordenadas(c[0], c[1])
  }
  return extraerCoordenadas(c)
})

function copiarTextoSeguro(texto: string, mensajeToast: string) {
  const fallbackCopy = () => {
    const ta = document.createElement('textarea')
    ta.value = texto
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }

  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(texto).catch(fallbackCopy)
  } else {
    try { fallbackCopy() } catch { /* noop */ }
  }
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: mensajeToast } }))
}

function copiarResumenTicket() {
  const t = props.ticket
  const lineas = [`Ticket #${t.numero_ticket || t.ticket_id}`]
  if (t.cliente_nombre && tipoServicioCompleto.value !== 'INTERNO') {
    lineas.push(`Entidad: ${t.cliente_nombre}`)
  }
  lineas.push(`Actividad: ${t.actividad || '—'}`)
  if (subtituloFalla.value) {
    lineas.push(`Falla: ${subtituloFalla.value}`)
  }
  if (t.zona) {
    lineas.push(`Zona: ${t.zona}`)
  }

  copiarTextoSeguro(lineas.join('\n'), 'Resumen del ticket copiado')
  copiadoResumen.value = true
  setTimeout(() => {
    copiadoResumen.value = false
  }, 1600)
}

function copiarTelefono(tel: string) {
  copiarTextoSeguro(tel, 'Teléfono copiado: ' + tel)
}
</script>
