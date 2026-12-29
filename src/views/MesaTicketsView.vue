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

    <!-- 2. Franja Compacta de KPIs Bento Reales (6 Tarjetas Clicables) -->
    <section class="grid grid-cols-2 sm:grid-cols-3 xl:grid-cols-6 gap-2 mb-2" aria-label="Indicadores clave de la mesa">
      <button
        v-for="kpi in kpisBento"
        :key="kpi.id"
        type="button"
        @click="toggleFiltroKpi(kpi.filtro)"
        :aria-pressed="filtroActivo === kpi.filtro"
        class="text-left relative overflow-hidden rounded-xl bg-white p-2.5 border shadow-xs hover:shadow-md hover:-translate-y-0.5 active:scale-[0.99] transition-all flex flex-col justify-between cursor-pointer group"
        :class="filtroActivo === kpi.filtro ? kpi.claseActiva : 'border-slate-200/80 ' + kpi.claseHover"
      >
        <div class="flex items-start justify-between gap-1.5">
          <div class="min-w-0">
            <span
              class="font-data-mono uppercase tracking-wider font-semibold text-[10px] block truncate transition-colors"
              :class="filtroActivo === kpi.filtro ? kpi.textoActivo : 'text-slate-500'"
            >
              {{ kpi.titulo }}
            </span>
            <div class="flex items-baseline gap-1.5 mt-0.5">
              <span class="text-[19px] sm:text-[21px] font-bold text-slate-900 font-data-mono leading-tight">
                {{ kpi.valor }}
              </span>
              <span
                v-if="filtroActivo === kpi.filtro && kpi.filtro !== 'todos'"
                class="px-1 py-0.2 rounded text-[9px] font-data-mono font-bold uppercase"
                :class="kpi.pillActiva"
              >
                Activo
              </span>
            </div>
          </div>
          <div
            class="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 transition-colors"
            :class="filtroActivo === kpi.filtro ? kpi.iconoActivo : kpi.iconoBase"
          >
            <component :is="kpi.icono" class="w-3.5 h-3.5" />
          </div>
        </div>
        <div class="mt-1.5 pt-1 border-t border-slate-100 flex items-center justify-between gap-1 text-[10px] font-data-mono text-slate-500">
          <span class="truncate">{{ kpi.subtexto }}</span>
          <span class="max-sm:hidden text-[9px] font-semibold shrink-0" :class="kpi.textoActivo">
            {{ filtroActivo === kpi.filtro && kpi.filtro !== 'todos' ? 'Limpiar' : 'Filtrar' }}
          </span>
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
            class="h-10 px-3.5 rounded-xl bg-[#0B132B] hover:bg-[#1b284f] text-white text-xs font-medium flex items-center gap-2 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <span class="material-symbols-outlined text-[17px] text-slate-200">tune</span>
            <span class="font-medium max-sm:hidden">Filtros</span>
            <span class="min-w-[18px] h-4.5 px-1 rounded-full bg-blue-500 text-white font-data-mono text-[10px] flex items-center justify-center font-semibold">
              {{ filtroActivo !== 'todos' || busqueda || presetFecha !== 'todas' ? 1 : 0 }}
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
    <div v-if="ticketsFiltrados.length === 0" class="p-16 text-center bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <div class="w-12 h-12 rounded-full bg-slate-100 text-slate-400 flex items-center justify-center mx-auto mb-3">
        <Inbox class="w-6 h-6" />
      </div>
      <h3 class="text-sm font-bold text-slate-800">No hay órdenes que coincidan con este filtro</h3>
      <p class="text-xs text-slate-400 mt-1">Prueba cambiando los términos de búsqueda o el estado seleccionado.</p>
    </div>

    <div v-else-if="modoVista === 'tarjetas'" class="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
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
              v-for="t in ticketsFiltrados"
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
                <span class="block font-data-mono text-[10px] text-slate-400 uppercase">{{ t.tipo_servicio }}</span>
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
import { formatearEstadoLegible, normalizarPrioridad, obtenerBadgeEstado } from '@/utils/ticketDisplay'
import { api } from '@/services/api'
import type { Ticket } from '@/types'
import TicketCard from '@/components/tickets/TicketCard.vue'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import ModalAsignar from '@/components/modals/ModalAsignar.vue'
import ModalNuevoTicket from '@/components/modals/ModalNuevoTicket.vue'
import {
  Download,
  Calendar,
  Hourglass,
  CheckCircle2,
  RotateCcw,
  Inbox,
  Tag,
  X,
  LayoutGrid,
  Table2,
  Layers,
  ClipboardCheck,
  AlertTriangle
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

const nav = useNavigationStore()
const teleopsStore = useTeleOpsStore()
const tickets = ref<Ticket[]>(teleopsStore.queryTickets())
const busqueda = ref('')
const filtroActivo = ref<FiltroMesa>('todos')
const orden = ref('recientes')
const presetFecha = ref('todas')
const modoVista = ref<ModoVista>(leerModoVistaGuardado())
const seleccionados = ref(new Set<string>())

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

const activasCount = computed(() => tickets.value.filter(esTicketActivo).length)
const cerradosCount = computed(() => tickets.value.filter(esTicketCerrado).length)
const creadosCount = computed(() => tickets.value.filter(t => normalizarEstadoClave(t.estado) === 'CREADO').length)
const programadosCount = computed(() => tickets.value.filter(t => ['PROGRAMADO', 'EN_RUTA'].includes(normalizarEstadoClave(t.estado))).length)
const creadosProgramadosCount = computed(() => tickets.value.filter(esTicketCreadoOProgramado).length)
const esperaReprogCount = computed(() => tickets.value.filter(esTicketPendienteEspera).length)
const auditarCount = computed(() => tickets.value.filter(esTicketAuditar).length)
const criticosCount = computed(() => tickets.value.filter(esTicketCriticoOAlto).length)
const criticaSoloCount = computed(() => tickets.value.filter(t => normalizarPrioridad(t.prioridad).clave === 'critica').length)
const altaSoloCount = computed(() => tickets.value.filter(t => normalizarPrioridad(t.prioridad).clave === 'alta').length)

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

    // Filtro por pestaña / KPI (soporta los 11 estados)
    if (filtroActivo.value === 'todos') return esTicketActivo(t)
    if (filtroActivo.value === 'criticos') return esTicketCriticoOAlto(t)
    if (filtroActivo.value === 'asignar') return ['Creado', 'Pendiente', 'PENDIENTE_REPROGRAMACION', 'POSPONER', 'EN_ESPERA'].includes(t.estado) || esTicketPendienteEspera(t) || normalizarEstadoClave(t.estado) === 'CREADO'
    if (filtroActivo.value === 'creados_programados') return esTicketCreadoOProgramado(t)
    if (filtroActivo.value === 'espera') return esTicketPendienteEspera(t)
    if (filtroActivo.value === 'ruta') return ['PROGRAMADO', 'EN_RUTA'].includes(normalizarEstadoClave(t.estado))
    if (filtroActivo.value === 'auditar') return esTicketAuditar(t)
    if (filtroActivo.value === 'cerradas') return esTicketCerrado(t)

    return true
  })
})

const kpisBento = computed(() => [
  {
    id: 'todos',
    titulo: 'Activos / Visibles',
    valor: activasCount.value,
    subtexto: `${ticketsFiltrados.value.length} visibles · ${tickets.value.length} total`,
    filtro: 'todos' as FiltroMesa,
    icono: Layers,
    claseActiva: 'border-[#0B132B] ring-1 ring-[#0B132B]/20',
    claseHover: 'hover:border-blue-400/60',
    textoActivo: 'text-[#0B132B]',
    pillActiva: 'bg-slate-900 text-white',
    iconoBase: 'bg-blue-50/70 text-blue-900 border-blue-100',
    iconoActivo: 'bg-[#0B132B] text-white border-[#0B132B]'
  },
  {
    id: 'creados_programados',
    titulo: 'Creados / Prog.',
    valor: creadosProgramadosCount.value,
    subtexto: `${creadosCount.value} cr · ${programadosCount.value} prog`,
    filtro: 'creados_programados' as FiltroMesa,
    icono: Calendar,
    claseActiva: 'border-sky-600 ring-1 ring-sky-600/20',
    claseHover: 'hover:border-sky-400/60',
    textoActivo: 'text-sky-700',
    pillActiva: 'bg-sky-600 text-white',
    iconoBase: 'bg-sky-50/70 text-sky-700 border-sky-200',
    iconoActivo: 'bg-sky-600 text-white border-sky-600'
  },
  {
    id: 'espera',
    titulo: 'Reprog. / Espera',
    valor: esperaReprogCount.value,
    subtexto: 'Pend. reprog. o espera',
    filtro: 'espera' as FiltroMesa,
    icono: Hourglass,
    claseActiva: 'border-amber-600 ring-1 ring-amber-500/25',
    claseHover: 'hover:border-amber-400/60',
    textoActivo: 'text-amber-700',
    pillActiva: 'bg-amber-600 text-white',
    iconoBase: 'bg-amber-50/70 text-amber-700 border-amber-200',
    iconoActivo: 'bg-amber-600 text-white border-amber-600'
  },
  {
    id: 'auditar',
    titulo: 'Auditar / Soporte',
    valor: auditarCount.value,
    subtexto: 'Auditoría y revisor',
    filtro: 'auditar' as FiltroMesa,
    icono: ClipboardCheck,
    claseActiva: 'border-indigo-600 ring-1 ring-indigo-600/20',
    claseHover: 'hover:border-indigo-400/60',
    textoActivo: 'text-indigo-700',
    pillActiva: 'bg-indigo-600 text-white',
    iconoBase: 'bg-indigo-50/70 text-indigo-700 border-indigo-200',
    iconoActivo: 'bg-indigo-600 text-white border-indigo-600'
  },
  {
    id: 'cerradas',
    titulo: 'Cerrados',
    valor: cerradosCount.value,
    subtexto: `${tickets.value.length > 0 ? Math.round((cerradosCount.value / tickets.value.length) * 100) : 0}% del total`,
    filtro: 'cerradas' as FiltroMesa,
    icono: CheckCircle2,
    claseActiva: 'border-emerald-600 ring-1 ring-emerald-600/20',
    claseHover: 'hover:border-emerald-400/60',
    textoActivo: 'text-emerald-700',
    pillActiva: 'bg-emerald-600 text-white',
    iconoBase: 'bg-emerald-50/70 text-emerald-700 border-emerald-200',
    iconoActivo: 'bg-emerald-600 text-white border-emerald-600'
  },
  {
    id: 'criticos',
    titulo: 'Crítica / Alta',
    valor: criticosCount.value,
    subtexto: `${criticaSoloCount.value} crít · ${altaSoloCount.value} alta`,
    filtro: 'criticos' as FiltroMesa,
    icono: AlertTriangle,
    claseActiva: 'border-rose-600 ring-1 ring-rose-600/20',
    claseHover: 'hover:border-rose-400/60',
    textoActivo: 'text-rose-700',
    pillActiva: 'bg-rose-600 text-white',
    iconoBase: 'bg-rose-50/70 text-rose-700 border-rose-200',
    iconoActivo: 'bg-rose-600 text-white border-rose-600'
  }
])

const todosVisiblesSeleccionados = computed(() => {
  return ticketsFiltrados.value.length > 0 && ticketsFiltrados.value.every(t => seleccionados.value.has(t.ticket_id))
})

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
    ticketsFiltrados.value.forEach(t => seleccionados.value.delete(t.ticket_id))
  } else {
    ticketsFiltrados.value.forEach(t => seleccionados.value.add(t.ticket_id))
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
  teleopsStore.upsertTickets(tickets.value, true)
  try {
    await api.actualizarPrioridadLote(ids, nuevaPrio)
    modalPrioridadLoteVisible.value = false
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Se actualizó la prioridad a ${nuevaPrio} para ${count} órdenes.` } }))
    deseleccionarTodos()
  } catch (err: any) {
    tickets.value.forEach(t => {
      if (prevMap.has(t.ticket_id)) t.prioridad = prevMap.get(t.ticket_id)!
    })
    teleopsStore.upsertTickets(tickets.value, true)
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

onUnmounted(() => {
  window.removeEventListener('teleops:refrescar', cargarTickets)
})
</script>
