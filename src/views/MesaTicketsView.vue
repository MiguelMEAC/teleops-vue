<template>
  <div class="space-y-3 select-none">
    <!-- 1. Encabezado y Controles Superiores -->
    <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1 mb-1">
      <div>
        <h1 class="text-[20px] sm:text-[22px] font-bold text-slate-900 tracking-tight font-['Space_Grotesk',sans-serif]">Mesa de Tickets</h1>
      </div>

      <div class="flex items-center gap-2">
        <!-- Exportar CSV -->
        <button 
          type="button" 
          @click="exportarCSV"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px] text-slate-700">download</span>
          <span>Exportar CSV</span>
        </button>

        <!-- Botón Primario: + Nuevo Ticket -->
        <button 
          type="button" 
          @click="abrirNuevoTicket"
          class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF5E14] hover:bg-[#e04e0c] active:scale-95 text-white text-xs font-bold shadow-xs transition-all cursor-pointer"
        >
          <span class="material-symbols-outlined text-[17px]">add_circle</span>
          <span>+ Nuevo Ticket</span>
        </button>
      </div>
    </header>

    <!-- 2. Panel Ejecutivo de Métricas (4 Tarjetas KPI Bento con Sparklines SVG) -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-2">
      <!-- KPI 1: Total Tickets -->
      <div 
        @click="filtroActivo = 'todos'"
        class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border shadow-xs hover:border-blue-500/50 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all flex flex-col justify-between cursor-pointer group"
        :class="filtroActivo === 'todos' ? 'border-[#0B132B] ring-1 ring-[#0B132B]/15' : 'border-slate-200/80'"
      >
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-data-mono uppercase tracking-wider text-slate-400 font-medium text-[10px] sm:text-[11px] block group-hover:text-blue-700 transition-colors">
              Total Tickets
            </span>
            <div class="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span class="text-[18px] sm:text-[22px] font-bold text-slate-900 font-data-mono">{{ tickets.length }}</span>
              <span class="inline-flex items-center gap-0.5 font-data-mono text-[9px] sm:text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">
                <span class="material-symbols-outlined text-[12px]">trending_up</span>
                +12 hoy
              </span>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50/50 flex items-center justify-center text-blue-900 border border-blue-100 group-hover:bg-blue-900 group-hover:text-white transition-colors">
            <span class="material-symbols-outlined text-[18px]">monitoring</span>
          </div>
        </div>
        <!-- Sparkline SVG Línea Suave -->
        <div class="pt-0.5">
          <div class="h-5 sm:h-6 w-full flex items-end justify-between gap-1 mb-0.5">
            <svg class="w-full h-full overflow-visible" preserveAspectRatio="none" viewBox="0 0 100 24">
              <path d="M 0 18 Q 20 6, 40 14 T 80 8 T 100 4" fill="none" stroke="#003594" stroke-width="2" stroke-linecap="round" />
            </svg>
          </div>
          <div class="flex items-center justify-between text-[9px] sm:text-[10px] font-mono text-slate-400">
            <span>7 días: <strong class="text-slate-800 font-semibold">2/d</strong></span>
            <span class="text-blue-900 font-semibold flex items-center gap-0.5">
              <span>+4.2%</span>
              <ArrowRight class="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      </div>

      <!-- KPI 2: Programados -->
      <div 
        @click="filtroActivo = 'ruta'"
        class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs hover:border-sky-400/60 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all flex flex-col justify-between cursor-pointer group"
      >
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-mono uppercase tracking-wider text-slate-400 font-medium text-[10px] sm:text-[11px] block group-hover:text-sky-700 transition-colors">
              Programados
            </span>
            <div class="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span class="text-[18px] sm:text-[22px] font-bold text-slate-900 font-mono">0</span>
              <span class="inline-flex items-center gap-1 font-mono text-[9px] sm:text-[10px] font-medium text-sky-800 bg-sky-50 px-1 py-0.5 rounded border border-sky-200/60">
                <span class="w-1.5 h-1.5 rounded-full bg-sky-600 animate-ping"></span>
                En ruta
              </span>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-sky-50/70 flex items-center justify-center text-sky-700 border border-sky-200 group-hover:bg-[#0B132B] group-hover:text-white transition-colors">
            <Calendar class="w-4 h-4" />
          </div>
        </div>
        <div class="pt-0.5">
          <div class="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-4 mb-2">
            <div class="h-full bg-sky-600 rounded-full" style="width: 82%"></div>
          </div>
          <div class="flex items-center justify-between text-[9px] sm:text-[10px] font-mono text-slate-400">
            <span>Capacidad: <strong class="text-slate-800 font-semibold">82%</strong></span>
            <span class="text-sky-700 font-semibold flex items-center gap-0.5">
              <span>En ruta</span>
              <ArrowRight class="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      </div>

      <!-- KPI 3: Pendientes -->
      <div 
        @click="filtroActivo = 'asignar'"
        class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs hover:border-amber-400/60 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all flex flex-col justify-between cursor-pointer group"
      >
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-mono uppercase tracking-wider text-slate-400 font-medium text-[10px] sm:text-[11px] block group-hover:text-amber-600 transition-colors">
              Pendientes
            </span>
            <div class="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span class="text-[18px] sm:text-[22px] font-bold text-slate-900 font-mono">0</span>
              <span class="inline-flex items-center gap-0.5 font-mono text-[9px] sm:text-[10px] font-medium text-amber-700 bg-amber-50 px-1 py-0.5 rounded border border-amber-200">
                • Asignar
              </span>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-amber-50/50 flex items-center justify-center text-amber-600 border border-amber-100 group-hover:bg-amber-600 group-hover:text-white transition-colors">
            <Hourglass class="w-4 h-4" />
          </div>
        </div>
        <div class="pt-0.5">
          <div class="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-4 mb-2">
            <div class="h-full bg-amber-500 rounded-full" style="width: 25%"></div>
          </div>
          <div class="flex items-center justify-between text-[9px] sm:text-[10px] font-mono text-slate-400">
            <span>Espera: <strong class="text-slate-800 font-semibold">24 min</strong></span>
            <span class="text-amber-600 font-semibold flex items-center gap-0.5">
              <span>Por asignar</span>
              <ArrowRight class="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      </div>

      <!-- KPI 4: Cerrados -->
      <div 
        @click="filtroActivo = 'cerradas'"
        class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs hover:border-emerald-400/60 hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all flex flex-col justify-between cursor-pointer group"
      >
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-mono uppercase tracking-wider text-slate-400 font-medium text-[10px] sm:text-[11px] block group-hover:text-emerald-700 transition-colors">
              Cerrados
            </span>
            <div class="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span class="text-[18px] sm:text-[22px] font-bold text-slate-900 font-mono">{{ cerradosCount }}</span>
              <span class="inline-flex items-center gap-0.5 font-mono text-[9px] sm:text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200">
                96.4% SLA
              </span>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50/50 flex items-center justify-center text-emerald-600 border border-emerald-100 group-hover:bg-emerald-600 group-hover:text-white transition-colors">
            <CheckCircle2 class="w-4 h-4" />
          </div>
        </div>
        <div class="pt-0.5">
          <div class="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden mt-4 mb-2">
            <div class="h-full bg-emerald-500 rounded-full" style="width: 96%"></div>
          </div>
          <div class="flex items-center justify-between text-[9px] sm:text-[10px] font-mono text-slate-400">
            <span>Meta: <strong class="text-slate-800 font-semibold">>94%</strong></span>
            <span class="text-emerald-700 font-semibold flex items-center gap-0.5">
              <span>+2.4%</span>
              <ArrowRight class="w-2.5 h-2.5" />
            </span>
          </div>
        </div>
      </div>
    </section>

    <!-- 3. Barra de Búsqueda y Filtros Canónica TeleOps Pro -->
    <section class="w-full bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] p-2.5 sm:p-3 mb-2">
      <!-- Fila Superior: Buscador amplio + Ordenar + Botón Filtros Minimalista -->
      <div class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-2.5 sm:gap-3">
        <!-- Buscador con ⌘K -->
        <div class="relative flex-1 group">
          <span class="material-symbols-outlined text-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-700 transition-colors pointer-events-none">search</span>
          <input 
            v-model="busqueda"
            type="text" 
            placeholder="Buscar por número de ticket, abonado, actividad, zona..." 
            class="w-full h-10 pl-10 pr-16 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-100 transition-all outline-none"
          />
          <div class="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <button 
              v-if="busqueda" 
              @click="busqueda = ''"
              type="button" 
              class="text-slate-400 hover:text-slate-600 w-5 h-5 rounded-full hover:bg-slate-200/60 flex items-center justify-center text-xs cursor-pointer"
            >
              <span class="material-symbols-outlined text-[14px]">close</span>
            </button>
            <kbd class="max-sm:hidden inline-block px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-400 font-data-mono text-[9px] shadow-xs pointer-events-none">
              ⌘K
            </kbd>
          </div>
        </div>

        <!-- Acciones Derecha: Ordenar y Botón Filtros -->
        <div class="flex items-center gap-2 shrink-0 justify-between sm:justify-end">
          <select 
            v-model="orden"
            class="h-10 px-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 text-slate-700 text-xs font-medium cursor-pointer outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
          >
            <option value="recientes">Ordenar por: Más recientes</option>
            <option value="sla">Ordenar por: SLA más próximo</option>
            <option value="prioridad">Ordenar por: Mayor prioridad</option>
            <option value="antiguos">Ordenar por: Más antiguos</option>
          </select>

          <!-- Botón Filtros con Badge Circular -->
          <button 
            type="button" 
            class="h-10 px-3.5 rounded-xl bg-[#0B132B] hover:bg-[#1b284f] text-white text-xs font-medium flex items-center gap-2 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <span class="material-symbols-outlined text-[17px] text-slate-200">tune</span>
            <span class="font-medium">Filtros</span>
            <span class="min-w-[18px] h-4.5 px-1 rounded-full bg-blue-500 text-white font-data-mono text-[10px] flex items-center justify-center font-semibold">
              0
            </span>
          </button>
        </div>
      </div>

      <!-- Fila Inferior: Pestañas horizontales sobrias + Chips Fecha + Restablecer -->
      <div class="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1.5 overflow-x-auto no-scrollbar">
        <div class="flex items-center gap-0.5 shrink-0">
          <!-- Órdenes Activas -->
          <button 
            type="button" 
            @click="filtroActivo = 'todos'"
            class="px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroActivo === 'todos' ? 'bg-slate-900 text-white font-semibold shadow-xs' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span>Órdenes Activas</span>
            <span class="px-1.5 py-0.2 rounded font-data-mono text-[10px] font-semibold" :class="filtroActivo === 'todos' ? 'bg-blue-500 text-white' : 'bg-slate-100 text-slate-700'">
              {{ activasCount }}
            </span>
          </button>

          <!-- Críticos SLA -->
          <button 
            type="button" 
            @click="filtroActivo = 'criticos'"
            class="px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroActivo === 'criticos' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            <span>Críticos SLA</span>
          </button>

          <!-- Por Asignar -->
          <button 
            type="button" 
            @click="filtroActivo = 'asignar'"
            class="px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroActivo === 'asignar' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            <span>Por Asignar</span>
          </button>

          <!-- En Ruta Técnico -->
          <button 
            type="button" 
            @click="filtroActivo = 'ruta'"
            class="px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroActivo === 'ruta' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-sky-600"></span>
            <span>En Ruta Técnico</span>
          </button>

          <!-- Auditoría Técnica -->
          <button 
            type="button" 
            @click="filtroActivo = 'auditar'"
            class="px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroActivo === 'auditar' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-600"></span>
            <span>Auditoría Técnica</span>
          </button>

          <!-- Cerradas -->
          <button 
            type="button" 
            @click="filtroActivo = 'cerradas'"
            class="px-2 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroActivo === 'cerradas' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Cerradas</span>
            <span class="px-1.5 py-0.2 rounded font-data-mono text-[10px] font-semibold" :class="filtroActivo === 'cerradas' ? 'bg-emerald-500 text-white' : 'bg-emerald-100/70 text-emerald-800'">
              {{ cerradosCount }}
            </span>
          </button>
        </div>

        <!-- Chips Rápidos de Filtro por Fecha (Todas, Hoy, 7 Días, Mes) -->
        <div class="flex items-center gap-0.5 pl-1.5 border-l border-slate-200/80 shrink-0">
          <span class="material-symbols-outlined text-[15px] text-slate-400 mr-0.5">calendar_today</span>
          <button 
            type="button" 
            v-for="p in ['todas', 'hoy', '7dias', 'mes']" 
            :key="p"
            @click="presetFecha = p"
            class="px-1.5 py-0.5 rounded-md text-[11px] font-medium transition-all capitalize cursor-pointer whitespace-nowrap"
            :class="presetFecha === p ? 'bg-slate-100 text-slate-900 font-bold' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'"
          >
            {{ p === '7dias' ? '7 Días' : p }}
          </button>
        </div>

        <!-- Botón Restablecer y Contador -->
        <div class="flex items-center gap-2 shrink-0 text-[11px] text-slate-500 whitespace-nowrap pl-2 border-l border-slate-200/80 ml-auto pr-1">
          <button 
            v-if="busqueda || filtroActivo !== 'todos' || presetFecha !== 'todas'"
            type="button" 
            @click="restablecerFiltros"
            class="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 cursor-pointer"
          >
            <RotateCcw class="w-3 h-3" />
            <span>Restablecer</span>
          </button>
          <span>Mostrando <strong class="text-slate-700 font-semibold font-mono">{{ ticketsFiltrados.length }} de {{ activasCount }}</strong> órdenes</span>
        </div>
      </div>
    </section>

    <!-- 4. BARRA FLOTANTE DE ACCIONES MASIVAS (BATCH OPERATIONS TOOLBAR - STITCH PRO) -->
    <div 
      v-if="seleccionados.size > 0" 
      class="sticky top-20 z-20 mb-3 bg-slate-900 text-white rounded-xl px-4 py-2.5 shadow-lg flex items-center justify-between transition-all"
    >
      <div class="flex items-center gap-4 flex-wrap">
        <div class="flex items-center gap-2">
          <span class="relative flex h-2.5 w-2.5">
            <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span class="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <span class="text-[13px] font-semibold text-white tracking-tight">
            <span class="font-mono text-emerald-400 font-bold">{{ seleccionados.size }}</span> órdenes seleccionadas
          </span>
        </div>
        <div class="h-4 w-px bg-white/20 max-sm:hidden block"></div>
        <div class="flex items-center gap-1.5 flex-wrap">
          <button 
            type="button"
            class="flex items-center gap-1 px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-white text-[11px] font-medium transition-colors border border-white/10 cursor-pointer" 
            @click="cambiarPrioridadLote"
          >
            <Tag class="w-3.5 h-3.5" />
            <span>Cambiar Prioridad</span>
          </button>
          <button 
            type="button"
            class="flex items-center gap-1 px-2.5 py-1 rounded-md bg-emerald-500/20 hover:bg-emerald-500/30 text-emerald-300 text-[11px] font-medium transition-colors border border-emerald-400/20 cursor-pointer" 
            @click="exportarSeleccionados"
          >
            <Download class="w-3.5 h-3.5" />
            <span>Exportar Selección</span>
          </button>
        </div>
      </div>
      <div>
        <button 
          type="button"
          class="flex items-center gap-1 font-mono text-[11px] text-slate-300 hover:text-white px-2 py-1 rounded hover:bg-white/10 transition-colors cursor-pointer" 
          @click="deseleccionarTodos"
        >
          <X class="w-3.5 h-3.5" />
          <span>Deseleccionar</span>
        </button>
      </div>
    </div>

    <!-- 4. Rejilla Universal de Tarjetas de Tickets (Canónico UI_TicketCard) -->
    <div v-if="ticketsFiltrados.length === 0" class="p-16 text-center bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <Inbox class="w-6 h-6" />
      </div>
      <h3 class="text-sm font-bold text-slate-800">No hay órdenes que coincidan con este filtro</h3>
      <p class="text-xs text-slate-400 mt-1">Prueba cambiando los términos de búsqueda o el estado seleccionado.</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      <TicketCard 
        v-for="t in ticketsFiltrados"
        :key="t.ticket_id"
        :ticket="t"
        :seleccionado="seleccionados.has(t.ticket_id)"
        @toggle-select="toggleSelect"
        @abrir-smarthub="abrirSmartHub"
        @abrir-frecuencias="abrirFrecuencias"
        @ver-mapa="verMapa"
      />
    </div>

    <!-- Modales del Ciclo de Vida del Ticket -->
    <SmartHubModal
      :visible="modalSmartHubVisible"
      :ticket="ticketParaSmartHub"
      @close="modalSmartHubVisible = false"
      @actualizar="onTicketActualizado"
      @programar="abrirAsignar"
    />

    <ModalAsignar
      :visible="modalAsignarVisible"
      :ticket="ticketParaAsignar"
      @close="modalAsignarVisible = false"
      @asignado="onTicketAsignado"
    />

    <ModalNuevoTicket
      :visible="modalNuevoVisible"
      @close="modalNuevoVisible = false"
      @creado="onTicketCreado"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useNavigationStore } from '@/stores/navigation'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { formatearEstadoLegible, normalizarPrioridad } from '@/utils/ticketDisplay'
import { api } from '@/services/api'
import type { Ticket } from '@/types'
import TicketCard from '@/components/tickets/TicketCard.vue'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import ModalAsignar from '@/components/modals/ModalAsignar.vue'
import ModalNuevoTicket from '@/components/modals/ModalNuevoTicket.vue'
import { 
  Download, 
  Plus, 
  TrendingUp, 
  BarChart3, 
  Calendar, 
  Hourglass, 
  CheckCircle2, 
  ArrowRight, 
  Search, 
  X, 
  SlidersHorizontal, 
  Calendar as CalendarIcon, 
  RotateCcw, 
  Inbox,
  Tag 
} from 'lucide-vue-next'

const nav = useNavigationStore()
const teleopsStore = useTeleOpsStore()
const tickets = ref<Ticket[]>(teleopsStore.queryTickets())
const busqueda = ref('')
const filtroActivo = ref('todos')
const orden = ref('recientes')
const presetFecha = ref('todas')
const seleccionados = ref(new Set<string>())

// Estados de modales
const modalSmartHubVisible = ref(false)
const ticketParaSmartHub = ref<Ticket | null>(null)
const modalAsignarVisible = ref(false)
const ticketParaAsignar = ref<Ticket | null>(null)
const modalNuevoVisible = ref(false)

const activasCount = computed(() => tickets.value.filter(t => t.estado !== 'Cerrado').length)
const cerradosCount = computed(() => tickets.value.filter(t => t.estado === 'Cerrado').length)

const ticketsFiltrados = computed(() => {
  return tickets.value.filter(t => {
    // Filtro por texto
    if (busqueda.value) {
      const q = busqueda.value.toLowerCase()
      const match = t.numero_ticket.toLowerCase().includes(q) ||
        t.cliente_nombre.toLowerCase().includes(q) ||
        t.actividad.toLowerCase().includes(q) ||
        t.zona.toLowerCase().includes(q)
      if (!match) return false
    }

    // Filtro por pestaña (soporta los 11 estados)
    if (filtroActivo.value === 'todos') return t.estado !== 'Cerrado' && t.estado !== 'Cancelado'
    if (filtroActivo.value === 'criticos') return ['critica', 'alta'].includes(normalizarPrioridad(t.prioridad).clave)
    if (filtroActivo.value === 'asignar') return ['Creado', 'Pendiente', 'PENDIENTE_REPROGRAMACION', 'POSPONER', 'EN_ESPERA'].includes(t.estado)
    if (filtroActivo.value === 'ruta') return t.estado === 'En Ruta' || t.estado === 'Programado'
    if (filtroActivo.value === 'auditar') return ['Auditar', 'Auditoría', 'REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(t.estado)
    if (filtroActivo.value === 'cerradas') return t.estado === 'Cerrado'

    return true
  })
})

function toggleSelect(id: string) {
  if (seleccionados.value.has(id)) {
    seleccionados.value.delete(id)
  } else {
    seleccionados.value.add(id)
  }
}

function deseleccionarTodos() {
  seleccionados.value.clear()
}

async function cambiarPrioridadLote() {
  const ids = Array.from(seleccionados.value)
  const count = ids.length
  if (count === 0) return
  const nuevaPrio = prompt('Seleccione nueva prioridad para ' + count + ' órdenes (Baja, Media, Alta, Crítica):', 'Alta')
  if (!nuevaPrio) return
  const prevMap = new Map<string, any>()
  tickets.value.forEach(t => {
    if (seleccionados.value.has(t.ticket_id)) {
      prevMap.set(t.ticket_id, t.prioridad)
      t.prioridad = nuevaPrio as any
    }
  })
  teleopsStore.upsertTickets(tickets.value, true)
  try {
    await api.actualizarPrioridadLote(ids, nuevaPrio)
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Se actualizó la prioridad a ${nuevaPrio} para ${count} órdenes.` } }))
    deseleccionarTodos()
  } catch (err: any) {
    tickets.value.forEach(t => {
      if (prevMap.has(t.ticket_id)) t.prioridad = prevMap.get(t.ticket_id)
    })
    teleopsStore.upsertTickets(tickets.value, true)
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Error actualizando prioridad en lote: ' + (err?.message || 'Error') } }))
  }
}

function descargarArchivoCsv(nombre: string, lista: Ticket[]) {
  const cols = ['ID', 'Numero', 'Tipo', 'Entidad', 'Actividad', 'Estado', 'Prioridad', 'Zona', 'Tecnico', 'Fecha_Programada', 'Puntos']
  const rows = lista.map(t => [
    t.ticket_id,
    t.numero_ticket,
    t.tipo_servicio,
    `"${String(t.cliente_nombre || '').replace(/"/g, '""')}"`,
    `"${String(t.actividad || '').replace(/"/g, '""')}"`,
    `"${formatearEstadoLegible(t.estado)}"`,
    normalizarPrioridad(t.prioridad).etiqueta,
    `"${String(t.zona || '').replace(/"/g, '""')}"`,
    `"${String(t.tecnico_nombre || '').replace(/"/g, '""')}"`,
    t.fecha_programada || '',
    t.puntos ?? 0
  ].join(','))
  const csv = '\uFEFF' + [cols.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombre
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function exportarSeleccionados() {
  const seleccionadosList = tickets.value.filter(t => seleccionados.value.has(t.ticket_id))
  if (seleccionadosList.length === 0) return
  descargarArchivoCsv('Tickets_Seleccionados_OCATICS.csv', seleccionadosList)
}

function restablecerFiltros() {
  busqueda.value = ''
  filtroActivo.value = 'todos'
  orden.value = 'recientes'
  presetFecha.value = 'todas'
}

function exportarCSV() {
  descargarArchivoCsv('Mesa_Tickets_OCATICS.csv', ticketsFiltrados.value)
}

function abrirNuevoTicket() {
  modalNuevoVisible.value = true
}

function abrirSmartHub(ticketId: string) {
  const tk = tickets.value.find(t => t.ticket_id === ticketId || t.numero_ticket === ticketId)
  if (tk) {
    ticketParaSmartHub.value = tk
    modalSmartHubVisible.value = true
  }
}

function abrirAsignar(ticket: Ticket) {
  ticketParaAsignar.value = ticket
  modalSmartHubVisible.value = false
  modalAsignarVisible.value = true
}

function onTicketAsignado(ticketActualizado: Ticket) {
  const idx = tickets.value.findIndex(t => t.ticket_id === ticketActualizado.ticket_id)
  if (idx !== -1) {
    tickets.value[idx] = { ...tickets.value[idx], ...ticketActualizado }
    teleopsStore.upsertTickets([tickets.value[idx]], false)
  }
  cargarTickets()
}

function onTicketActualizado(ticketActualizado: Ticket) {
  const idx = tickets.value.findIndex(t => t.ticket_id === ticketActualizado.ticket_id)
  if (idx !== -1) {
    tickets.value[idx] = { ...tickets.value[idx], ...ticketActualizado }
    teleopsStore.upsertTickets([tickets.value[idx]], false)
  }
}

function onTicketCreado(nuevoTicket: Ticket) {
  tickets.value.unshift(nuevoTicket)
  teleopsStore.upsertTickets([nuevoTicket], false)
}

function abrirFrecuencias(torre: string) {
  nav.navegarA('frecuencias')
}

function verMapa(coords: any) {
  if (coords && coords.lat && coords.lng) {
    window.open(`https://maps.google.com/?q=${coords.lat},${coords.lng}`, '_blank')
  }
}

async function cargarTickets() {
  const cached = teleopsStore.queryTickets()
  if (cached.length > 0 && tickets.value.length === 0) {
    tickets.value = cached
  }
  try {
    const lista = await api.getTickets()
    tickets.value = lista
    teleopsStore.upsertTickets(lista, true)
  } catch (e) {
    console.error('Error cargando tickets:', e)
  }
}

onMounted(() => {
  cargarTickets()
  window.addEventListener('teleops:refrescar', cargarTickets)
})
</script>
