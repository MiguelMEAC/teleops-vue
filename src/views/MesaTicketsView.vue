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

    <!-- 2. Panel Ejecutivo de Métricas (Grilla 2x2 de 4 KPIs Bento Grandes) -->
    <section class="grid grid-cols-2 gap-2.5 sm:gap-3 mb-2.5" aria-label="Indicadores clave de la mesa">
      <button
        v-for="kpi in kpisBento"
        :key="kpi.id"
        type="button"
        @click="toggleFiltroKpi(kpi.filtro)"
        :aria-pressed="filtroActivo === kpi.filtro"
        class="text-left relative overflow-hidden rounded-xl bg-white p-3 sm:p-4 border shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all flex flex-col justify-between gap-2.5 cursor-pointer group select-none"
        :class="filtroActivo === kpi.filtro ? kpi.claseActiva : 'border-slate-200/80 ' + kpi.claseHover"
      >
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span
              class="font-data-mono uppercase tracking-wider font-semibold text-[10px] sm:text-[11px] block truncate transition-colors"
              :class="filtroActivo === kpi.filtro ? kpi.textoActivo : 'text-slate-500 ' + kpi.textoHover"
            >
              {{ kpi.titulo }}
            </span>
            <div class="flex items-baseline gap-1.5 sm:gap-2 mt-1 flex-wrap">
              <span class="text-[22px] sm:text-[26px] font-bold text-slate-900 font-data-mono leading-none [font-variant-numeric:tabular-nums]">
                {{ kpi.valor }}
              </span>
              <span
                class="inline-flex items-center gap-1 font-data-mono text-[9.5px] sm:text-[10.5px] font-semibold px-1.5 py-0.5 rounded border whitespace-nowrap"
                :class="kpi.badgeClases"
              >
                <span v-if="kpi.badgeIcono" class="material-symbols-outlined text-[11px]">{{ kpi.badgeIcono }}</span>
                <span v-else-if="kpi.badgePunto" class="w-1.5 h-1.5 rounded-full" :class="kpi.badgePunto"></span>
                <span>{{ kpi.badgeTexto }}</span>
              </span>
            </div>
          </div>

          <div
            class="w-8 h-8 sm:w-9 sm:h-9 rounded-lg flex items-center justify-center border shrink-0 transition-colors"
            :class="filtroActivo === kpi.filtro ? kpi.iconoActivo : kpi.iconoBase"
          >
            <span class="material-symbols-outlined text-[18px] sm:text-[20px]">{{ kpi.iconoMaterial }}</span>
          </div>
        </div>

        <div class="space-y-1.5 pt-0.5">
          <!-- Barra de progreso inferior de color -->
          <div class="w-full h-1.5 rounded-full bg-slate-100 overflow-hidden">
            <div
              class="h-full rounded-full transition-all duration-300"
              :class="kpi.barraColor"
              :style="{ width: kpi.progresoPct + '%' }"
            ></div>
          </div>

          <div class="flex items-center justify-between gap-1 text-[10px] sm:text-[11px] font-data-mono text-slate-500">
            <span class="truncate">
              {{ kpi.pieEtiqueta }}:
              <strong class="font-semibold [font-variant-numeric:tabular-nums]" :class="kpi.pieValorClase || 'text-slate-900'">
                {{ kpi.pieValor }}
              </strong>
            </span>
            <span class="font-semibold inline-flex items-center gap-0.5 shrink-0" :class="kpi.pieAccionClase">
              <span>{{ kpi.pieAccion }}</span>
              <span class="material-symbols-outlined text-[12px] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 transition-all">arrow_forward</span>
            </span>
          </div>
        </div>
      </button>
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

        <!-- Acciones Derecha: Vista (Tarjetas / Tabla), Ordenar y Botón Filtros -->
        <div class="flex items-center gap-2 shrink-0 justify-between sm:justify-end flex-wrap">
          <div
            class="inline-flex items-center p-0.5 rounded-xl bg-slate-100 border border-slate-200/80"
            role="group"
            aria-label="Modo de visualización"
          >
            <button
              type="button"
              @click="cambiarModoVista('tarjetas')"
              :aria-pressed="modoVista === 'tarjetas'"
              class="h-8.5 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              :class="modoVista === 'tarjetas' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'"
            >
              <LayoutGrid class="w-3.5 h-3.5" />
              <span class="max-sm:hidden">Tarjetas</span>
            </button>
            <button
              type="button"
              @click="cambiarModoVista('tabla')"
              :aria-pressed="modoVista === 'tabla'"
              class="h-8.5 px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              :class="modoVista === 'tabla' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-500 hover:text-slate-800'"
            >
              <Table2 class="w-3.5 h-3.5" />
              <span class="max-sm:hidden">Tabla</span>
            </button>
          </div>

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
            @click="mostrarFiltros = true"
            :aria-expanded="mostrarFiltros"
            class="h-10 px-3.5 rounded-xl bg-[#0B132B] hover:bg-[#1b284f] text-white text-xs font-medium flex items-center gap-2 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <span class="material-symbols-outlined text-[17px] text-slate-200">tune</span>
            <span class="font-medium max-sm:hidden">Filtros</span>
            <span class="min-w-[18px] h-4.5 px-1 rounded-full bg-blue-500 text-white font-data-mono text-[10px] flex items-center justify-center font-semibold">
              {{ cantidadFiltrosActivos }}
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
            v-if="cantidadFiltrosActivos > 0"
            type="button" 
            @click="restablecerFiltros"
            class="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600 hover:text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 cursor-pointer"
          >
            <RotateCcw class="w-3 h-3" />
            <span>Restablecer</span>
          </button>
          <span>Mostrando <strong class="text-slate-700 font-semibold font-mono">{{ rangoInicio }}–{{ rangoFin }} de {{ totalRegistros }}</strong> órdenes</span>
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
            @click="abrirModalPrioridadLote"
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
    <div v-if="cargandoPaginado && ticketsPaginados.length === 0" class="p-16 text-center bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <div class="w-10 h-10 rounded-full border-2 border-slate-200 border-t-[#0B132B] animate-spin mx-auto mb-3"></div>
      <h3 class="text-sm font-bold text-slate-800">Cargando órdenes...</h3>
      <p class="text-xs text-slate-400 mt-1">Consultando la mesa de tickets.</p>
    </div>

    <div v-else-if="ticketsPaginados.length === 0" class="p-16 text-center bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <Inbox class="w-6 h-6" />
      </div>
      <h3 class="text-sm font-bold text-slate-800">No hay órdenes que coincidan con este filtro</h3>
      <p class="text-xs text-slate-400 mt-1">Prueba cambiando los términos de búsqueda o el estado seleccionado.</p>
    </div>

    <div v-else-if="modoVista === 'tarjetas'" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
      <TicketCard 
        v-for="t in ticketsPaginados"
        :key="t.ticket_id"
        :ticket="t"
        :seleccionado="seleccionados.has(t.ticket_id)"
        @toggle-select="toggleSelect"
        @abrir-smarthub="abrirSmartHub"
        @abrir-frecuencias="abrirFrecuencias"
        @ver-mapa="verMapa"
      />
    </div>

    <div v-else class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50/80 text-[10px] font-data-mono uppercase tracking-wider text-slate-500">
              <th class="py-2.5 pl-3 pr-2 w-9">
                <input
                  type="checkbox"
                  :checked="todosVisiblesSeleccionados"
                  @change="toggleSeleccionarTodosVisibles"
                  class="w-4 h-4 rounded border-slate-300 accent-[#0B132B] cursor-pointer"
                  aria-label="Seleccionar todas las órdenes visibles"
                />
              </th>
              <th class="py-2.5 px-2.5">Ticket</th>
              <th class="py-2.5 px-2.5">Entidad / Actividad</th>
              <th class="py-2.5 px-2.5">Estado</th>
              <th class="py-2.5 px-2.5">Prioridad</th>
              <th class="py-2.5 px-2.5 max-sm:hidden">Zona / Técnico</th>
              <th class="py-2.5 px-2.5 text-right max-sm:hidden">Pts</th>
              <th class="py-2.5 pl-2.5 pr-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            <tr
              v-for="t in ticketsPaginados"
              :key="t.ticket_id"
              class="hover:bg-slate-50/80 transition-colors"
              :class="seleccionados.has(t.ticket_id) ? 'bg-blue-50/40' : ''"
            >
              <td class="py-2.5 pl-3 pr-2">
                <input
                  type="checkbox"
                  :checked="seleccionados.has(t.ticket_id)"
                  @change="toggleSelect(t.ticket_id)"
                  class="w-4 h-4 rounded border-slate-300 accent-[#0B132B] cursor-pointer"
                />
              </td>
              <td class="py-2.5 px-2.5 whitespace-nowrap">
                <button
                  type="button"
                  @click="abrirSmartHub(t.ticket_id)"
                  class="font-data-mono font-bold text-[#0B132B] hover:underline cursor-pointer"
                >
                  {{ t.numero_ticket }}
                </button>
                <span class="block font-data-mono text-[10px] text-slate-400 uppercase">{{ etiquetaCortaTipoServicio(t.tipo_servicio) }}</span>
              </td>
              <td class="py-2.5 px-2.5 max-w-[260px]">
                <div class="font-semibold text-slate-800 truncate">{{ t.cliente_nombre }}</div>
                <div class="text-[11px] text-slate-500 truncate">{{ t.actividad }}</div>
              </td>
              <td class="py-2.5 px-2.5 whitespace-nowrap">
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                  :class="obtenerBadgeEstado(t.estado).clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEstado(t.estado).punto"></span>
                  {{ obtenerBadgeEstado(t.estado).etiqueta }}
                </span>
              </td>
              <td class="py-2.5 px-2.5 whitespace-nowrap">
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-data-mono text-[10px] border"
                  :class="normalizarPrioridad(t.prioridad).clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="normalizarPrioridad(t.prioridad).punto"></span>
                  {{ normalizarPrioridad(t.prioridad).etiqueta }}
                </span>
              </td>
              <td class="py-2.5 px-2.5 max-sm:hidden">
                <div class="text-slate-700 font-medium truncate max-w-[160px]">{{ t.zona || 'Sin zona' }}</div>
                <div class="text-[11px] text-slate-400 truncate max-w-[160px]">{{ t.tecnico_nombre || 'Sin asignar' }}</div>
              </td>
              <td class="py-2.5 px-2.5 text-right font-data-mono font-bold text-slate-700 max-sm:hidden">
                {{ t.puntos ?? 0 }}
              </td>
              <td class="py-2.5 pl-2.5 pr-3 text-right whitespace-nowrap">
                <div class="inline-flex items-center gap-1">
                  <button
                    type="button"
                    @click="abrirSmartHub(t.ticket_id)"
                    class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-[#0B132B] hover:text-white text-slate-700 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    Gestionar
                  </button>
                  <button
                    type="button"
                    @click="abrirAsignar(t)"
                    class="px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-600 hover:text-white text-sky-700 border border-sky-200 text-[11px] font-semibold transition-colors cursor-pointer"
                  >
                    Asignar
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Barra de Paginación al Pie de la Mesa -->
    <nav
      aria-label="Paginación de tickets"
      class="bg-white rounded-2xl border border-slate-200/80 shadow-xs px-3.5 py-2.5 flex flex-col sm:flex-row items-center justify-between gap-2.5"
    >
      <div class="flex items-center gap-2 text-xs text-slate-500 flex-wrap justify-center sm:justify-start">
        <span>
          Mostrando
          <strong class="font-data-mono text-slate-900 font-semibold">{{ rangoInicio }}–{{ rangoFin }}</strong>
          de
          <strong class="font-data-mono text-slate-900 font-semibold">{{ totalRegistros }}</strong>
        </span>
        <span class="text-slate-300">·</span>
        <span>
          Página
          <strong class="font-data-mono text-slate-900 font-semibold">{{ paginaEfectiva }}</strong>
          de
          <strong class="font-data-mono text-slate-900 font-semibold">{{ totalPaginasEfectivo }}</strong>
        </span>
        <span v-if="cargandoPaginado" class="text-[11px] font-data-mono text-sky-700">Actualizando...</span>
      </div>

      <div class="flex items-center gap-2.5 flex-wrap justify-center">
        <label class="inline-flex items-center gap-1.5 text-xs text-slate-600">
          <span>Filas:</span>
          <select
            v-model.number="limitePagina"
            aria-label="Filas por página"
            class="h-8 px-2 rounded-lg bg-slate-50 border border-slate-200 text-xs font-data-mono font-semibold text-slate-800 cursor-pointer outline-none focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-100"
          >
            <option :value="25">25</option>
            <option :value="50">50</option>
            <option :value="100">100</option>
          </select>
        </label>

        <div class="inline-flex items-center gap-1.5">
          <button
            type="button"
            :disabled="paginaEfectiva <= 1 || cargandoPaginado"
            @click="irAPagina(paginaEfectiva - 1)"
            class="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <ChevronLeft class="w-3.5 h-3.5" />
            <span>Anterior</span>
          </button>
          <button
            type="button"
            :disabled="paginaEfectiva >= totalPaginasEfectivo || cargandoPaginado"
            @click="irAPagina(paginaEfectiva + 1)"
            class="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-45 disabled:cursor-not-allowed text-slate-700 text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Siguiente</span>
            <ChevronRight class="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </nav>

    <!-- Modal Cambio de Prioridad en Lote -->
    <Teleport to="body">
      <div
        v-if="modalPrioridadLoteVisible"
        class="fixed inset-0 z-[9600] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
        @click.self="cerrarModalPrioridadLote"
      >
        <div
          class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden border-t-4 border-t-[#0B132B] flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-modal-prioridad-lote"
        >
          <div class="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between">
            <div class="flex items-center gap-2.5">
              <div class="w-8 h-8 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-[#0B132B]">
                <Tag class="w-4 h-4" />
              </div>
              <div>
                <h3 id="titulo-modal-prioridad-lote" class="text-sm font-bold text-slate-900">
                  Cambiar Prioridad en Lote
                </h3>
                <p class="text-[11px] text-slate-500">
                  <strong class="font-data-mono text-slate-800">{{ seleccionados.size }}</strong>
                  {{ seleccionados.size === 1 ? 'ticket seleccionado' : 'tickets seleccionados' }}
                </p>
              </div>
            </div>
            <button
              type="button"
              :disabled="actualizandoPrioridadLote"
              @click="cerrarModalPrioridadLote"
              class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 disabled:opacity-50 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
              aria-label="Cerrar modal"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="p-5 space-y-3">
            <p class="text-xs text-slate-600">
              Selecciona la nueva prioridad que se aplicará a los <strong class="font-data-mono text-slate-900">{{ seleccionados.size }}</strong> tickets seleccionados:
            </p>
            <div class="grid grid-cols-1 gap-2" role="radiogroup" aria-label="Opciones de prioridad">
              <button
                v-for="opcion in OPCIONES_PRIORIDAD_LOTE"
                :key="opcion.valor"
                type="button"
                role="radio"
                :aria-checked="prioridadLoteSeleccionada === opcion.valor"
                :disabled="actualizandoPrioridadLote"
                @click="prioridadLoteSeleccionada = opcion.valor"
                class="w-full text-left px-3.5 py-2.5 rounded-xl border transition-all flex items-center justify-between gap-2 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
                :class="prioridadLoteSeleccionada === opcion.valor ? 'border-[#0B132B] bg-slate-50 ring-1 ring-[#0B132B]/15' : 'border-slate-200 hover:border-slate-300 bg-white'"
              >
                <div class="flex items-center gap-2.5">
                  <span
                    class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full font-data-mono text-[11px] border"
                    :class="normalizarPrioridad(opcion.valor).clases"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" :class="normalizarPrioridad(opcion.valor).punto"></span>
                    {{ opcion.valor }}
                  </span>
                  <span class="text-[11px] text-slate-500 max-sm:hidden">{{ opcion.descripcion }}</span>
                </div>
                <span
                  class="w-4 h-4 rounded-full border flex items-center justify-center shrink-0"
                  :class="prioridadLoteSeleccionada === opcion.valor ? 'border-[#0B132B] bg-[#0B132B]' : 'border-slate-300'"
                >
                  <span v-if="prioridadLoteSeleccionada === opcion.valor" class="w-1.5 h-1.5 rounded-full bg-white"></span>
                </span>
              </button>
            </div>
          </div>

          <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
            <button
              type="button"
              :disabled="actualizandoPrioridadLote"
              @click="cerrarModalPrioridadLote"
              class="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Cancelar
            </button>
            <button
              type="button"
              :disabled="actualizandoPrioridadLote || seleccionados.size === 0"
              @click="confirmarPrioridadLote"
              class="px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1b284f] text-white text-xs font-bold shadow-xs transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center gap-1.5"
            >
              <span>{{ actualizandoPrioridadLote ? 'Actualizando...' : `Aplicar (${seleccionados.size})` }}</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- Drawer Lateral Derecho de Filtros Avanzados (Calco PRINCIPAL/Views_Dashboard.html) -->
    <Teleport to="body">
      <div
        v-if="mostrarFiltros"
        class="fixed inset-0 z-[9550] bg-slate-900/45 backdrop-blur-[1px] flex justify-end"
        @click.self="mostrarFiltros = false"
      >
        <aside
          class="w-full max-w-md h-full bg-white shadow-2xl border-l border-slate-100 flex flex-col"
          role="dialog"
          aria-modal="true"
          aria-labelledby="titulo-drawer-filtros"
        >
          <!-- Header del Drawer -->
          <div class="p-5 sm:p-6 pb-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
            <div>
              <div class="flex items-center gap-2">
                <span class="material-symbols-outlined text-[#0B132B] text-[20px]">tune</span>
                <h2 id="titulo-drawer-filtros" class="text-base sm:text-lg font-bold text-slate-900 tracking-tight">
                  Filtros &amp; Preferencias
                </h2>
              </div>
              <p class="text-xs text-slate-400 mt-0.5">Refina el flujo operacional sin ruido visual</p>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                @click="restablecerFiltros"
                class="text-xs text-slate-500 hover:text-slate-900 font-medium underline underline-offset-4 decoration-slate-200 hover:decoration-slate-500 transition-colors cursor-pointer"
              >
                Restablecer
              </button>
              <button
                type="button"
                @click="mostrarFiltros = false"
                class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer"
                title="Cerrar (Esc)"
                aria-label="Cerrar panel de filtros"
              >
                <span class="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </div>

          <!-- Contenido Scrollable -->
          <div class="flex-1 overflow-y-auto p-5 sm:p-6 space-y-6">
            <!-- Rango de Fechas -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[15px] text-slate-400">calendar_month</span>
                  Rango de Fechas
                </span>
                <span class="text-[11px] text-blue-600 font-semibold font-data-mono">
                  {{ fechaDesde || fechaHasta ? `${fechaDesde || '...'} → ${fechaHasta || '...'}` : 'Histórico' }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <label class="block">
                  <span class="text-[10px] text-slate-400 uppercase font-bold block mb-1">Desde</span>
                  <input
                    v-model="fechaDesde"
                    type="date"
                    class="w-full h-9 px-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer"
                  />
                </label>
                <label class="block">
                  <span class="text-[10px] text-slate-400 uppercase font-bold block mb-1">Hasta</span>
                  <input
                    v-model="fechaHasta"
                    type="date"
                    class="w-full h-9 px-2 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 outline-none focus:bg-white focus:border-blue-500 transition-all cursor-pointer"
                  />
                </label>
              </div>
            </div>

            <!-- Estado Operativo -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[15px] text-slate-400">flag</span>
                  Estado Operativo
                </span>
                <span class="text-[11px] text-blue-600 font-semibold font-data-mono">
                  {{ filtroEstado ? formatearEstadoLegible(filtroEstado) : 'Todos' }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="op in OPCIONES_ESTADO_DRAWER"
                  :key="op.valor || 'todos'"
                  type="button"
                  @click="filtroEstado = op.valor"
                  class="px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer"
                  :class="filtroEstado === op.valor
                    ? 'border-[#0B132B] bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'"
                >
                  <span v-if="op.punto" class="w-2 h-2 rounded-full shrink-0" :class="op.punto"></span>
                  <span v-else class="material-symbols-outlined text-[15px] shrink-0" :class="filtroEstado === op.valor ? 'text-blue-300' : 'text-blue-600'">view_list</span>
                  <span class="flex-1 text-left truncate">{{ op.etiqueta }}</span>
                  <span v-if="op.icono" class="material-symbols-outlined text-[14px] shrink-0 opacity-75">{{ op.icono }}</span>
                </button>
              </div>
            </div>

            <!-- Prioridad -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[15px] text-slate-400">speed</span>
                  Prioridad
                </span>
                <span class="text-[11px] text-blue-600 font-semibold font-data-mono">
                  {{ filtroPrioridad || 'Todas' }}
                </span>
              </div>
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="op in OPCIONES_PRIORIDAD_DRAWER"
                  :key="op.valor || 'todas'"
                  type="button"
                  @click="filtroPrioridad = op.valor"
                  class="px-2.5 py-2.5 rounded-xl border text-xs font-medium flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                  :class="[
                    op.colSpan2 ? 'col-span-2' : '',
                    filtroPrioridad === op.valor
                      ? 'border-[#0B132B] bg-slate-900 text-white shadow-xs'
                      : (op.baseClass || 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700')
                  ]"
                >
                  <span class="material-symbols-outlined text-[15px]" :class="filtroPrioridad === op.valor ? 'text-white' : op.iconClass">{{ op.icono }}</span>
                  <span>{{ op.etiqueta }}</span>
                </button>
              </div>
            </div>

            <!-- Zona & Territorio -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[15px] text-slate-400">location_on</span>
                  Zona &amp; Territorio
                </span>
                <span class="text-[11px] text-blue-600 font-semibold font-data-mono">
                  {{ filtroZona || 'Todas' }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
                <button
                  type="button"
                  @click="filtroZona = ''"
                  class="col-span-2 px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer"
                  :class="!filtroZona
                    ? 'border-[#0B132B] bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'"
                >
                  <span class="material-symbols-outlined text-[16px]" :class="!filtroZona ? 'text-blue-300' : 'text-blue-600'">travel_explore</span>
                  <span class="flex-1 text-left">Todas las zonas ({{ zonasDisponibles.length }})</span>
                </button>
                <button
                  v-for="z in zonasDisponibles"
                  :key="z"
                  type="button"
                  @click="filtroZona = z"
                  class="px-2.5 py-2 rounded-xl border text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer"
                  :class="filtroZona === z
                    ? 'border-[#0B132B] bg-slate-900 text-white shadow-xs'
                    : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'"
                >
                  <span class="material-symbols-outlined text-[14px] shrink-0" :class="filtroZona === z ? 'text-blue-300' : 'text-slate-400'">location_on</span>
                  <span class="flex-1 text-left truncate" :title="z">{{ z }}</span>
                </button>
              </div>
            </div>

            <!-- Tipo de Orden -->
            <div class="space-y-2.5">
              <div class="flex items-center justify-between">
                <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[15px] text-slate-400">category</span>
                  Tipo de Orden
                </span>
                <span class="text-[11px] text-blue-600 font-semibold font-data-mono">
                  {{ filtroTipo || 'Todos' }}
                </span>
              </div>
              <div class="grid grid-cols-2 gap-2">
                <button
                  v-for="op in OPCIONES_TIPO_DRAWER"
                  :key="op.valor || 'todos'"
                  type="button"
                  @click="filtroTipo = op.valor"
                  class="px-3 py-2 rounded-xl border text-xs font-medium flex items-center gap-2 transition-all cursor-pointer"
                  :class="[
                    op.colSpan2 ? 'col-span-2' : '',
                    filtroTipo === op.valor
                      ? 'border-[#0B132B] bg-slate-900 text-white shadow-xs'
                      : 'border-slate-200 bg-white hover:bg-slate-50 text-slate-700'
                  ]"
                >
                  <span class="material-symbols-outlined text-[16px]" :class="filtroTipo === op.valor ? 'text-white' : op.iconClass">{{ op.icono }}</span>
                  <span class="flex-1 text-left">{{ op.etiqueta }}</span>
                </button>
              </div>
            </div>
          </div>

          <!-- Footer del Drawer -->
          <div class="p-4 sm:p-5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
            <button
              type="button"
              @click="mostrarFiltros = false"
              class="h-10 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
            >
              Cerrar
            </button>
            <button
              type="button"
              @click="mostrarFiltros = false"
              class="h-10 flex-1 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer"
            >
              <span>Aplicar Filtros</span>
              <span class="font-data-mono text-[11px] font-normal px-2 py-0.5 rounded-md bg-slate-800 text-slate-200">
                {{ totalRegistros }} órdenes
              </span>
            </button>
          </div>
        </aside>
      </div>
    </Teleport>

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
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { useNavigationStore } from '@/stores/navigation'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { formatearEstadoLegible, normalizarPrioridad, obtenerBadgeEstado, normalizarTipoServicio, etiquetaCortaTipoServicio } from '@/utils/ticketDisplay'
import { api } from '@/services/api'
import type { Ticket } from '@/types'
import TicketCard from '@/components/tickets/TicketCard.vue'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import ModalAsignar from '@/components/modals/ModalAsignar.vue'
import ModalNuevoTicket from '@/components/modals/ModalNuevoTicket.vue'
import {
  Download,
  RotateCcw,
  Inbox,
  Tag,
  X,
  LayoutGrid,
  Table2,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'

type ModoVista = 'tarjetas' | 'tabla'
type FiltroMesa = 'todos' | 'criticos' | 'asignar' | 'creados_programados' | 'espera' | 'ruta' | 'auditar' | 'cerradas'
type PrioridadOpcion = 'Crítica' | 'Alta' | 'Media' | 'Baja'

const STORAGE_VISTA_KEY = 'teleops_mesa_vista'
const OPCIONES_PRIORIDAD_LOTE: Array<{ valor: PrioridadOpcion; descripcion: string }> = [
  { valor: 'Crítica', descripcion: 'Atención inmediata' },
  { valor: 'Alta', descripcion: 'Prioridad en despacho' },
  { valor: 'Media', descripcion: 'Flujo estándar SLA' },
  { valor: 'Baja', descripcion: 'Programación flexible' }
]

const OPCIONES_ESTADO_DRAWER: Array<{ valor: string; etiqueta: string; punto?: string; icono?: string }> = [
  { valor: '', etiqueta: 'Todos' },
  { valor: 'Creado', etiqueta: 'Creado', punto: 'bg-blue-500', icono: 'fiber_new' },
  { valor: 'Programado', etiqueta: 'Programado', punto: 'bg-indigo-500', icono: 'calendar_month' },
  { valor: 'Pendiente', etiqueta: 'Pendiente', punto: 'bg-amber-500', icono: 'pending_actions' },
  { valor: 'Auditar', etiqueta: 'Auditar', punto: 'bg-purple-500', icono: 'fact_check' },
  { valor: 'Cerrado', etiqueta: 'Cerrado', punto: 'bg-emerald-500', icono: 'task_alt' },
  { valor: 'PENDIENTE_REPROGRAMACION', etiqueta: 'Reprogramación', punto: 'bg-rose-500', icono: 'update' },
  { valor: 'REVISOR_SOPORTE', etiqueta: 'Revisor Soporte', punto: 'bg-sky-500', icono: 'rate_review' },
  { valor: 'EN_ESPERA', etiqueta: 'En Espera', punto: 'bg-amber-500', icono: 'pause_circle' },
  { valor: 'Cancelado', etiqueta: 'Cancelado', punto: 'bg-rose-500', icono: 'cancel' }
]

const OPCIONES_PRIORIDAD_DRAWER: Array<{ valor: string; etiqueta: string; icono: string; iconClass: string; baseClass?: string; colSpan2?: boolean }> = [
  { valor: '', etiqueta: 'Todas', icono: 'tune', iconClass: 'text-blue-600' },
  { valor: 'Baja', etiqueta: 'Baja', icono: 'arrow_downward', iconClass: 'text-slate-400' },
  { valor: 'Media', etiqueta: 'Media', icono: 'remove', iconClass: 'text-amber-500' },
  { valor: 'Alta', etiqueta: 'Alta', icono: 'arrow_upward', iconClass: 'text-rose-600', baseClass: 'border-rose-200 bg-rose-50/50 text-rose-700 hover:bg-rose-50 font-semibold' },
  { valor: 'Crítica', etiqueta: 'Crítica (Urgente SLA)', icono: 'priority_high', iconClass: 'text-rose-700', baseClass: 'border-rose-300 bg-rose-100/60 text-rose-800 hover:bg-rose-100 font-bold', colSpan2: true }
]

const OPCIONES_TIPO_DRAWER: Array<{ valor: string; etiqueta: string; icono: string; iconClass: string; colSpan2?: boolean }> = [
  { valor: '', etiqueta: 'Todos los tipos', icono: 'apps', iconClass: 'text-blue-600', colSpan2: true },
  { valor: 'CLIENTE', etiqueta: 'Clientes', icono: 'home', iconClass: 'text-blue-600' },
  { valor: 'ESCUELA', etiqueta: 'Escuelas', icono: 'school', iconClass: 'text-emerald-600' },
  { valor: 'INFRA', etiqueta: 'Infraestructura', icono: 'cell_tower', iconClass: 'text-sky-600' },
  { valor: 'INTERNO', etiqueta: 'Internos', icono: 'build_circle', iconClass: 'text-slate-600' }
]

function leerModoVistaGuardado(): ModoVista {
  try {
    const guardado = window.localStorage.getItem(STORAGE_VISTA_KEY)
    return guardado === 'tabla' ? 'tabla' : 'tarjetas'
  } catch {
    return 'tarjetas'
  }
}

function normalizarEstadoClave(estado?: string | null): string {
  return String(estado || 'Creado')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
}

function esTicketActivo(t: Ticket): boolean {
  const st = normalizarEstadoClave(t.estado)
  return st !== 'CERRADO' && st !== 'CANCELADO'
}

function esTicketCreadoOProgramado(t: Ticket): boolean {
  const st = normalizarEstadoClave(t.estado)
  return st === 'CREADO' || st === 'PROGRAMADO' || st === 'EN_RUTA'
}

function esTicketPendienteEspera(t: Ticket): boolean {
  const st = normalizarEstadoClave(t.estado)
  return ['PENDIENTE_REPROGRAMACION', 'POSPONER', 'EN_ESPERA', 'PENDIENTE'].includes(st)
}

function esTicketAuditar(t: Ticket): boolean {
  const st = normalizarEstadoClave(t.estado)
  return ['AUDITAR', 'AUDITORIA', 'REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(st)
}

function esTicketCerrado(t: Ticket): boolean {
  return normalizarEstadoClave(t.estado) === 'CERRADO'
}

function esTicketCriticoOAlto(t: Ticket): boolean {
  return ['critica', 'alta'].includes(normalizarPrioridad(t.prioridad).clave)
}

interface ResumenServidorMesa {
  total: number
  activos: number
  creadosProgramados: number
  pendienteReprogEspera: number
  auditarRevisor: number
  cerrados: number
  criticaAlta: number
  porEstado?: Record<string, number>
}

interface TicketsPaginadoParams {
  page?: number
  limit?: number
  q?: string
  estado?: string
  prioridad?: string
  tipo?: string
  zona?: string
  soloActivos?: boolean
}

interface TicketsPaginadoResponse {
  ok: boolean
  items: any[]
  total: number
  page: number
  limit: number
  totalPages: number
  resumen: ResumenServidorMesa
}

const nav = useNavigationStore()
const teleopsStore = useTeleOpsStore()
const tickets = ref<Ticket[]>(teleopsStore.queryTickets())
const busqueda = ref('')
const busquedaDebounced = ref('')
const filtroActivo = ref<FiltroMesa>('todos')
const filtroEstado = ref('')
const filtroPrioridad = ref('')
const filtroTipo = ref('')
const filtroZona = ref('')
const zonaDebounced = ref('')
const mostrarFiltros = ref(false)
const orden = ref('recientes')
const presetFecha = ref('todas')
const fechaDesde = ref('')
const fechaHasta = ref('')
const modoVista = ref<ModoVista>(leerModoVistaGuardado())
const seleccionados = ref(new Set<string>())

// Estado reactivo de paginación server-side
const paginaActual = ref(1)
const limitePagina = ref<25 | 50 | 100>(50)
const totalServidor = ref(0)
const totalPaginas = ref(1)
const resumenServidor = ref<any>(null)
const cargandoPaginado = ref(false)
const usandoPaginacionServidor = ref(false)

let debounceTimer: ReturnType<typeof setTimeout> | null = null
let ultimaSolicitudId = 0
let omitirRecargaPagina = false

watch([busqueda, filtroZona], ([nuevaBusqueda, nuevaZona]) => {
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(() => {
    busquedaDebounced.value = nuevaBusqueda
    zonaDebounced.value = nuevaZona
  }, 250)
})

watch(
  [busquedaDebounced, filtroActivo, filtroEstado, filtroPrioridad, filtroTipo, zonaDebounced, limitePagina],
  () => {
    if (paginaActual.value !== 1) {
      paginaActual.value = 1
      return
    }
    if (usandoPaginacionServidor.value) {
      cargarTickets()
    }
  }
)

watch(paginaActual, () => {
  if (omitirRecargaPagina) {
    omitirRecargaPagina = false
    return
  }
  if (usandoPaginacionServidor.value) {
    cargarTickets()
  }
})

watch(modoVista, (nuevoModo) => {
  const limpio: ModoVista = nuevoModo === 'tabla' ? 'tabla' : 'tarjetas'
  if (nuevoModo !== limpio) {
    modoVista.value = limpio
  }
  try {
    window.localStorage.setItem(STORAGE_VISTA_KEY, limpio)
  } catch {
    // Ignorar fallo de almacenamiento privado
  }
})

// Estados de modales
const modalSmartHubVisible = ref(false)
const ticketParaSmartHub = ref<Ticket | null>(null)
const modalAsignarVisible = ref(false)
const ticketParaAsignar = ref<Ticket | null>(null)
const modalNuevoVisible = ref(false)
const modalPrioridadLoteVisible = ref(false)
const prioridadLoteSeleccionada = ref<PrioridadOpcion>('Alta')
const actualizandoPrioridadLote = ref(false)

function contarEstadosResumen(clavesObjetivo: string[]): number | null {
  const porEstado = resumenServidor.value?.porEstado as Record<string, number> | undefined
  if (!porEstado || typeof porEstado !== 'object') return null
  return Object.entries(porEstado).reduce((acc, [clave, cantidad]) => {
    return clavesObjetivo.includes(normalizarEstadoClave(clave)) ? acc + Number(cantidad || 0) : acc
  }, 0)
}

function coincidePresetFecha(t: Ticket, preset: string): boolean {
  const raw = t.fecha_programada || t.fecha_creacion
  if ((fechaDesde.value || fechaHasta.value) && raw) {
    const fechaTxt = String(raw).slice(0, 10)
    if (fechaDesde.value && fechaTxt < fechaDesde.value) return false
    if (fechaHasta.value && fechaTxt > fechaHasta.value) return false
  } else if ((fechaDesde.value || fechaHasta.value) && !raw) {
    return false
  }
  if (!preset || preset === 'todas') return true
  if (!raw) return false
  const fecha = new Date(raw)
  if (Number.isNaN(fecha.getTime())) return true
  const ahora = new Date()
  const inicioHoy = new Date(ahora.getFullYear(), ahora.getMonth(), ahora.getDate())
  if (preset === 'hoy') {
    const finHoy = new Date(inicioHoy.getTime() + 86400000)
    return fecha >= inicioHoy && fecha < finHoy
  }
  if (preset === '7dias') {
    return fecha >= new Date(inicioHoy.getTime() - 6 * 86400000)
  }
  if (preset === 'mes') {
    return fecha.getFullYear() === ahora.getFullYear() && fecha.getMonth() === ahora.getMonth()
  }
  return true
}

function ordenarListaTickets(lista: Ticket[]): Ticket[] {
  if (lista.length <= 1) return lista
  const copia = [...lista]
  if (orden.value === 'antiguos') {
    return copia.sort((a, b) => String(a.fecha_creacion || '').localeCompare(String(b.fecha_creacion || '')))
  }
  if (orden.value === 'prioridad') {
    const peso: Record<string, number> = { critica: 0, alta: 1, media: 2, baja: 3 }
    return copia.sort((a, b) => (peso[normalizarPrioridad(a.prioridad).clave] ?? 9) - (peso[normalizarPrioridad(b.prioridad).clave] ?? 9))
  }
  if (orden.value === 'sla') {
    return copia.sort((a, b) => Number(a.sla_dias ?? 999) - Number(b.sla_dias ?? 999))
  }
  return copia
}

const zonasDisponibles = computed(() => {
  const set = new Set<string>()
  tickets.value.forEach(t => {
    const z = String(t.zona || '').trim()
    if (z) set.add(z)
  })
  return Array.from(set).sort((a, b) => a.localeCompare(b))
})

const cantidadFiltrosActivos = computed(() => {
  return [
    Boolean(busqueda.value.trim()),
    filtroActivo.value !== 'todos',
    Boolean(filtroEstado.value),
    Boolean(filtroPrioridad.value),
    Boolean(filtroTipo.value),
    Boolean(filtroZona.value.trim()),
    presetFecha.value !== 'todas',
    Boolean(fechaDesde.value),
    Boolean(fechaHasta.value)
  ].filter(Boolean).length
})

const activasCount = computed(() =>
  resumenServidor.value ? Number(resumenServidor.value.activos ?? 0) : tickets.value.filter(esTicketActivo).length
)
const cerradosCount = computed(() =>
  resumenServidor.value ? Number(resumenServidor.value.cerrados ?? 0) : tickets.value.filter(esTicketCerrado).length
)
const programadosCount = computed(() => {
  if (resumenServidor.value?.programados !== undefined) return Number(resumenServidor.value.programados || 0)
  const srv = contarEstadosResumen(['PROGRAMADO', 'EN_RUTA'])
  return srv !== null ? srv : tickets.value.filter(t => ['PROGRAMADO', 'EN_RUTA'].includes(normalizarEstadoClave(t.estado))).length
})
const porAsignarCount = computed(() => {
  if (resumenServidor.value?.por_asignar !== undefined) return Number(resumenServidor.value.por_asignar || 0)
  const srv = contarEstadosResumen(['CREADO', 'PENDIENTE', 'PENDIENTE_REPROGRAMACION', 'POSPONER', 'EN_ESPERA'])
  return srv !== null
    ? srv
    : tickets.value.filter(t => ['CREADO', 'PENDIENTE', 'PENDIENTE_REPROGRAMACION', 'POSPONER', 'EN_ESPERA'].includes(normalizarEstadoClave(t.estado))).length
})
const auditarCount = computed(() =>
  resumenServidor.value ? Number(resumenServidor.value.auditarRevisor ?? resumenServidor.value.auditar ?? 0) : tickets.value.filter(esTicketAuditar).length
)
const criticosCount = computed(() =>
  resumenServidor.value ? Number(resumenServidor.value.criticaAlta ?? resumenServidor.value.criticos ?? 0) : tickets.value.filter(esTicketCriticoOAlto).length
)
const hoyCount = computed(() => {
  if (resumenServidor.value?.hoy !== undefined) return Number(resumenServidor.value.hoy || 0)
  const ahora = new Date()
  const hoyIso = `${ahora.getFullYear()}-${String(ahora.getMonth() + 1).padStart(2, '0')}-${String(ahora.getDate()).padStart(2, '0')}`
  return tickets.value.filter(t => String(t.fecha_creacion || '').slice(0, 10) === hoyIso).length
})

const ticketsFiltrados = computed(() => {
  const filtrados = tickets.value.filter(t => {
    // En modo paginado servidor, q/estado/prioridad/tipo/zona ya vienen filtrados desde backend
    if (!usandoPaginacionServidor.value) {
      if (busqueda.value) {
        const q = busqueda.value.toLowerCase()
        const match = String(t.numero_ticket || '').toLowerCase().includes(q) ||
          String(t.cliente_nombre || '').toLowerCase().includes(q) ||
          String(t.actividad || '').toLowerCase().includes(q) ||
          String(t.zona || '').toLowerCase().includes(q)
        if (!match) return false
      }
      if (filtroEstado.value && normalizarEstadoClave(t.estado) !== normalizarEstadoClave(filtroEstado.value)) {
        return false
      }
      if (filtroPrioridad.value && normalizarPrioridad(t.prioridad).clave !== normalizarPrioridad(filtroPrioridad.value).clave) {
        return false
      }
      if (filtroTipo.value && normalizarTipoServicio(t.tipo_servicio) !== normalizarTipoServicio(filtroTipo.value)) {
        return false
      }
      if (filtroZona.value.trim() && !String(t.zona || '').toLowerCase().includes(filtroZona.value.trim().toLowerCase())) {
        return false
      }
    }

    if (!coincidePresetFecha(t, presetFecha.value)) return false

    // Filtro por pestaña / KPI
    if (filtroActivo.value === 'todos') {
      if (filtroEstado.value && ['CERRADO', 'CANCELADO'].includes(normalizarEstadoClave(filtroEstado.value))) {
        return true
      }
      return esTicketActivo(t)
    }
    if (filtroActivo.value === 'criticos') return esTicketCriticoOAlto(t)
    if (filtroActivo.value === 'asignar') return ['Creado', 'Pendiente', 'PENDIENTE_REPROGRAMACION', 'POSPONER', 'EN_ESPERA'].includes(t.estado) || esTicketPendienteEspera(t) || normalizarEstadoClave(t.estado) === 'CREADO'
    if (filtroActivo.value === 'creados_programados') return esTicketCreadoOProgramado(t)
    if (filtroActivo.value === 'espera') return esTicketPendienteEspera(t)
    if (filtroActivo.value === 'ruta') return ['PROGRAMADO', 'EN_RUTA'].includes(normalizarEstadoClave(t.estado))
    if (filtroActivo.value === 'auditar') return esTicketAuditar(t)
    if (filtroActivo.value === 'cerradas') return esTicketCerrado(t)

    return true
  })

  return ordenarListaTickets(filtrados)
})

const totalRegistros = computed(() =>
  usandoPaginacionServidor.value ? totalServidor.value : ticketsFiltrados.value.length
)

const totalPaginasEfectivo = computed(() =>
  usandoPaginacionServidor.value
    ? Math.max(1, totalPaginas.value)
    : Math.max(1, Math.ceil(ticketsFiltrados.value.length / limitePagina.value))
)

const paginaEfectiva = computed(() =>
  Math.min(Math.max(1, paginaActual.value), totalPaginasEfectivo.value)
)

const ticketsPaginados = computed(() => {
  if (usandoPaginacionServidor.value) {
    return ticketsFiltrados.value
  }
  const inicio = (paginaEfectiva.value - 1) * limitePagina.value
  return ticketsFiltrados.value.slice(inicio, inicio + limitePagina.value)
})

const rangoInicio = computed(() => {
  if (totalRegistros.value === 0 || ticketsPaginados.value.length === 0) return 0
  return (paginaEfectiva.value - 1) * limitePagina.value + 1
})

const rangoFin = computed(() => {
  if (totalRegistros.value === 0 || ticketsPaginados.value.length === 0) return 0
  return Math.min(rangoInicio.value + ticketsPaginados.value.length - 1, totalRegistros.value)
})

const totalGlobalKpi = computed(() =>
  resumenServidor.value ? Number(resumenServidor.value.total ?? totalServidor.value ?? 0) : tickets.value.length
)

const coberturaPct = computed(() => {
  if (resumenServidor.value?.cobertura_ruta !== undefined) {
    return Number(resumenServidor.value.cobertura_ruta || 0)
  }
  return activasCount.value > 0 ? Math.round((programadosCount.value / activasCount.value) * 100) : 0
})

const tasaCierrePct = computed(() => {
  if (resumenServidor.value?.tasa_cierre !== undefined) {
    return Number(resumenServidor.value.tasa_cierre || 0)
  }
  return totalGlobalKpi.value > 0 ? Math.round((cerradosCount.value / totalGlobalKpi.value) * 100) : 0
})

const kpisBento = computed(() => {
  const pctActivas = totalGlobalKpi.value > 0 ? Math.round((activasCount.value / totalGlobalKpi.value) * 100) : 0
  const pctPendientes = activasCount.value > 0 ? Math.round((porAsignarCount.value / activasCount.value) * 100) : 0

  return [
    {
      id: 'total',
      titulo: 'TOTAL TICKETS',
      valor: totalGlobalKpi.value,
      filtro: 'todos' as FiltroMesa,
      badgeTexto: hoyCount.value > 0 ? `+${hoyCount.value} hoy` : '0 hoy',
      badgeIcono: 'today',
      badgePunto: '',
      badgeClases: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      iconoMaterial: 'analytics',
      iconoBase: 'bg-slate-50 text-[#003594] border-slate-200/80 group-hover:bg-[#003594] group-hover:text-white group-hover:border-[#003594]',
      iconoActivo: 'bg-[#003594] text-white border-[#003594]',
      claseActiva: 'border-[#003594] ring-1 ring-[#003594]/25',
      claseHover: 'hover:border-[#003594]/50',
      textoActivo: 'text-[#003594]',
      textoHover: 'group-hover:text-[#003594]',
      barraColor: 'bg-[#003594]',
      progresoPct: totalGlobalKpi.value > 0 ? Math.max(8, pctActivas) : 0,
      pieEtiqueta: 'Activos',
      pieValor: activasCount.value,
      pieValorClase: 'text-slate-900',
      pieAccion: 'Ver mesa',
      pieAccionClase: 'text-[#003594]'
    },
    {
      id: 'programados',
      titulo: 'PROGRAMADOS',
      valor: programadosCount.value,
      filtro: 'ruta' as FiltroMesa,
      badgeTexto: 'En ruta',
      badgeIcono: '',
      badgePunto: 'bg-indigo-600 animate-pulse',
      badgeClases: 'text-sky-800 bg-sky-50 border-sky-200',
      iconoMaterial: 'event_available',
      iconoBase: 'bg-slate-50 text-indigo-600 border-slate-200/80 group-hover:bg-indigo-600 group-hover:text-white group-hover:border-indigo-600',
      iconoActivo: 'bg-indigo-600 text-white border-indigo-600',
      claseActiva: 'border-indigo-600 ring-1 ring-indigo-600/25',
      claseHover: 'hover:border-indigo-500/60',
      textoActivo: 'text-indigo-700',
      textoHover: 'group-hover:text-indigo-600',
      barraColor: 'bg-indigo-600',
      progresoPct: programadosCount.value > 0 ? Math.max(6, coberturaPct.value) : 0,
      pieEtiqueta: 'Cobertura',
      pieValor: `${coberturaPct.value}%`,
      pieValorClase: 'text-slate-900',
      pieAccion: 'En ruta',
      pieAccionClase: 'text-indigo-700'
    },
    {
      id: 'pendientes',
      titulo: 'PENDIENTES',
      valor: porAsignarCount.value,
      filtro: 'asignar' as FiltroMesa,
      badgeTexto: 'Asignar',
      badgeIcono: '',
      badgePunto: 'bg-amber-500 animate-pulse',
      badgeClases: 'text-amber-800 bg-amber-50 border-amber-200',
      iconoMaterial: 'hourglass_empty',
      iconoBase: 'bg-slate-50 text-amber-600 border-slate-200/80 group-hover:bg-amber-600 group-hover:text-white group-hover:border-amber-600',
      iconoActivo: 'bg-amber-600 text-white border-amber-600',
      claseActiva: 'border-amber-500 ring-1 ring-amber-500/30',
      claseHover: 'hover:border-amber-400/70',
      textoActivo: 'text-amber-700',
      textoHover: 'group-hover:text-amber-600',
      barraColor: 'bg-amber-500',
      progresoPct: porAsignarCount.value > 0 ? Math.max(6, pctPendientes) : 0,
      pieEtiqueta: 'Críticos',
      pieValor: criticosCount.value,
      pieValorClase: criticosCount.value > 0 ? 'text-rose-700' : 'text-amber-800',
      pieAccion: 'Por asignar',
      pieAccionClase: 'text-amber-700'
    },
    {
      id: 'cerrados',
      titulo: 'CERRADOS',
      valor: cerradosCount.value,
      filtro: 'cerradas' as FiltroMesa,
      badgeTexto: `${tasaCierrePct.value}% cierre`,
      badgeIcono: '',
      badgePunto: '',
      badgeClases: 'text-emerald-800 bg-emerald-50 border-emerald-200',
      iconoMaterial: 'check_circle',
      iconoBase: 'bg-slate-50 text-emerald-600 border-slate-200/80 group-hover:bg-emerald-600 group-hover:text-white group-hover:border-emerald-600',
      iconoActivo: 'bg-emerald-600 text-white border-emerald-600',
      claseActiva: 'border-emerald-600 ring-1 ring-emerald-600/25',
      claseHover: 'hover:border-emerald-500/60',
      textoActivo: 'text-emerald-700',
      textoHover: 'group-hover:text-emerald-600',
      barraColor: 'bg-emerald-600',
      progresoPct: cerradosCount.value > 0 ? Math.max(6, tasaCierrePct.value) : 0,
      pieEtiqueta: 'Por auditar',
      pieValor: auditarCount.value,
      pieValorClase: 'text-slate-900',
      pieAccion: 'Cerradas',
      pieAccionClase: 'text-emerald-700'
    }
  ]
})

const todosVisiblesSeleccionados = computed(() => {
  return ticketsPaginados.value.length > 0 && ticketsPaginados.value.every(t => seleccionados.value.has(t.ticket_id))
})

function irAPagina(nuevaPagina: number) {
  const destino = Math.min(Math.max(1, nuevaPagina), totalPaginasEfectivo.value)
  if (destino !== paginaActual.value) {
    paginaActual.value = destino
  }
}

function toggleFiltroKpi(clave: FiltroMesa) {
  if (clave === 'todos') {
    filtroActivo.value = 'todos'
    return
  }
  filtroActivo.value = filtroActivo.value === clave ? 'todos' : clave
}

function cambiarModoVista(vista: ModoVista) {
  modoVista.value = vista === 'tabla' ? 'tabla' : 'tarjetas'
}

function toggleSeleccionarTodosVisibles() {
  if (todosVisiblesSeleccionados.value) {
    ticketsPaginados.value.forEach(t => seleccionados.value.delete(t.ticket_id))
  } else {
    ticketsPaginados.value.forEach(t => seleccionados.value.add(t.ticket_id))
  }
}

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

function abrirModalPrioridadLote() {
  if (seleccionados.value.size === 0) return
  prioridadLoteSeleccionada.value = 'Alta'
  modalPrioridadLoteVisible.value = true
}

function cerrarModalPrioridadLote() {
  if (actualizandoPrioridadLote.value) return
  modalPrioridadLoteVisible.value = false
}

async function confirmarPrioridadLote() {
  if (actualizandoPrioridadLote.value) return
  const ids = Array.from(seleccionados.value)
  const count = ids.length
  if (count === 0) return
  const nuevaPrio = prioridadLoteSeleccionada.value

  actualizandoPrioridadLote.value = true
  const prevMap = new Map<string, Ticket['prioridad']>()
  tickets.value.forEach(t => {
    if (seleccionados.value.has(t.ticket_id)) {
      prevMap.set(t.ticket_id, t.prioridad)
      t.prioridad = nuevaPrio
    }
  })
  teleopsStore.upsertTickets(tickets.value, !usandoPaginacionServidor.value)
  try {
    await api.actualizarPrioridadLote(ids, nuevaPrio)
    modalPrioridadLoteVisible.value = false
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Se actualizó la prioridad a ${nuevaPrio} para ${count} órdenes.` } }))
    deseleccionarTodos()
  } catch (err: any) {
    tickets.value.forEach(t => {
      if (prevMap.has(t.ticket_id)) t.prioridad = prevMap.get(t.ticket_id)!
    })
    teleopsStore.upsertTickets(tickets.value, !usandoPaginacionServidor.value)
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Error actualizando prioridad en lote: ' + (err?.message || 'Error') } }))
  } finally {
    actualizandoPrioridadLote.value = false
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
  if (debounceTimer) clearTimeout(debounceTimer)
  busqueda.value = ''
  busquedaDebounced.value = ''
  filtroActivo.value = 'todos'
  filtroEstado.value = ''
  filtroPrioridad.value = ''
  filtroTipo.value = ''
  filtroZona.value = ''
  zonaDebounced.value = ''
  orden.value = 'recientes'
  presetFecha.value = 'todas'
  fechaDesde.value = ''
  fechaHasta.value = ''
  paginaActual.value = 1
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
  if (usandoPaginacionServidor.value) {
    cargarTickets()
  }
}

function onTicketCreado(nuevoTicket: Ticket) {
  tickets.value.unshift(nuevoTicket)
  teleopsStore.upsertTickets([nuevoTicket], false)
  if (usandoPaginacionServidor.value) {
    cargarTickets()
  }
}

function abrirFrecuencias(torre: string) {
  nav.navegarA('frecuencias')
}

function verMapa(coords: any) {
  if (coords && coords.lat && coords.lng) {
    window.open(`https://maps.google.com/?q=${coords.lat},${coords.lng}`, '_blank')
  }
}

function resolverEstadoParaServidor(): string | undefined {
  if (filtroEstado.value) return filtroEstado.value
  if (filtroActivo.value === 'cerradas') return 'Cerrado'
  if (filtroActivo.value === 'auditar') return 'Auditar'
  return undefined
}

async function cargarTickets() {
  const solicitudId = ++ultimaSolicitudId
  const cached = teleopsStore.queryTickets()
  if (cached.length > 0 && tickets.value.length === 0) {
    tickets.value = cached
  }

  cargandoPaginado.value = true
  try {
    const fnPaginado = (api as unknown as {
      getTicketsPaginado?: (params?: TicketsPaginadoParams) => Promise<TicketsPaginadoResponse>
    }).getTicketsPaginado

    if (typeof fnPaginado === 'function') {
      const excluirFinalizados =
        filtroActivo.value === 'todos' &&
        !['CERRADO', 'CANCELADO'].includes(normalizarEstadoClave(filtroEstado.value || ''))

      const params: TicketsPaginadoParams = {
        page: paginaActual.value,
        limit: limitePagina.value,
        q: busquedaDebounced.value.trim() || undefined,
        estado: resolverEstadoParaServidor(),
        prioridad: filtroPrioridad.value || undefined,
        tipo: normalizarTipoServicio(filtroTipo.value) || filtroTipo.value || undefined,
        zona: zonaDebounced.value.trim() || undefined,
        soloActivos: excluirFinalizados ? true : undefined
      }

      try {
        const resp = await fnPaginado.call(api, params)
        if (solicitudId !== ultimaSolicitudId) return
        if (resp && resp.ok !== false && Array.isArray(resp.items)) {
          usandoPaginacionServidor.value = true
          tickets.value = resp.items
          totalServidor.value = Number(resp.total ?? resp.items.length) || 0
          const totalPags = Math.max(1, Number(resp.totalPages ?? Math.ceil(totalServidor.value / limitePagina.value)) || 1)
          totalPaginas.value = totalPags
          const pagResp = Math.min(Math.max(1, Number(resp.page ?? paginaActual.value) || 1), totalPags)
          if (pagResp !== paginaActual.value) {
            omitirRecargaPagina = true
            paginaActual.value = pagResp
          }
          resumenServidor.value = resp.resumen || null
          teleopsStore.upsertTickets(resp.items, false)
          return
        }
      } catch (errPag) {
        if (solicitudId !== ultimaSolicitudId) return
        console.warn('Fallo paginación server-side, usando fallback getTickets():', errPag)
      }
    }

    const lista = await api.getTickets()
    if (solicitudId !== ultimaSolicitudId) return
    usandoPaginacionServidor.value = false
    resumenServidor.value = null
    tickets.value = Array.isArray(lista) ? lista : []
    totalServidor.value = tickets.value.length
    totalPaginas.value = Math.max(1, Math.ceil(tickets.value.length / limitePagina.value))
    teleopsStore.upsertTickets(tickets.value, true)
  } catch (e) {
    console.error('Error cargando tickets:', e)
  } finally {
    if (solicitudId === ultimaSolicitudId) {
      cargandoPaginado.value = false
    }
  }
}

function onKeyDownMesa(ev: KeyboardEvent) {
  if (ev.key === 'Escape' && mostrarFiltros.value) {
    mostrarFiltros.value = false
  }
}

watch(mostrarFiltros, (abierto) => {
  try {
    document.body.style.overflow = abierto ? 'hidden' : ''
  } catch { /* noop */ }
})

onMounted(() => {
  cargarTickets()
  window.addEventListener('teleops:refrescar', cargarTickets)
  window.addEventListener('keydown', onKeyDownMesa)
})

onUnmounted(() => {
  if (debounceTimer) clearTimeout(debounceTimer)
  try { document.body.style.overflow = '' } catch { /* noop */ }
  window.removeEventListener('teleops:refrescar', cargarTickets)
  window.removeEventListener('keydown', onKeyDownMesa)
})
</script>
