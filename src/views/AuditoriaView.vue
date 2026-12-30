<template>
  <div class="card space-y-4">
    <!-- HEADER MAESTRO CON RESUMEN Y CONTADORES -->
    <div class="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3 pb-3 border-b border-slate-200">
      <div class="flex items-center gap-2.5 min-w-0">
        <span class="w-9 h-9 rounded-xl bg-amber-100 text-amber-800 border border-amber-200 inline-flex items-center justify-center shrink-0">
          <CheckCircle2 class="w-5 h-5" />
        </span>
        <div class="min-w-0">
          <h2 class="text-lg sm:text-xl font-bold tracking-tight text-slate-900 m-0 font-['Space_Grotesk',sans-serif] truncate">
            Auditoría de Calidad &amp; Liquidación de Cuadrillas
          </h2>
          <p class="text-xs text-slate-500 mt-0.5 truncate">
            Validación de horario en sitio, evidencias fotográficas y liquidación por baremo.
          </p>
        </div>
      </div>
      <div class="flex items-center gap-2 flex-wrap shrink-0">
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 shadow-xs whitespace-nowrap">
          <span class="w-2 h-2 rounded-full bg-amber-600 animate-pulse"></span>
          <span class="font-data-mono font-bold">{{ ticketsPorAuditar.length }}</span> por auditar
        </span>
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs whitespace-nowrap">
          <CheckCircle class="w-3.5 h-3.5 text-emerald-600" />
          <span>Meta: ≥98.5%</span>
        </span>
        <button
          @click="exportarCSV"
          type="button"
          :disabled="ticketsParaCsv.length === 0"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap"
          title="Descargar bitácora en CSV"
        >
          <Download class="w-4 h-4 text-slate-500" />
          <span>Bitácora CSV</span>
        </button>
        <button
          @click="cargarTickets"
          type="button"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer whitespace-nowrap"
          title="Sincronizar y actualizar bandeja"
        >
          <RotateCw class="w-4 h-4 text-slate-500" :class="{ 'animate-spin': cargando }" />
          <span>Refrescar</span>
        </button>
      </div>
    </div>

    <!-- PANEL COMPACTO DE KPIs REALES -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-3">
      <div class="rounded-xl bg-white p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-data-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">Por Auditar</span>
            <span class="text-xl font-bold text-slate-900 font-data-mono leading-tight mt-0.5 block">{{ ticketsPorAuditar.length }}</span>
          </div>
          <div class="w-8 h-8 rounded-lg bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-700 shrink-0">
            <ClipboardCheck class="w-4 h-4" />
          </div>
        </div>
        <span class="text-[10px] font-data-mono text-slate-400 pt-1 mt-1.5 border-t border-slate-100 truncate">Pendientes de revisión</span>
      </div>

      <div class="rounded-xl bg-white p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-data-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">Puntos en Juego</span>
            <span class="text-xl font-bold text-emerald-700 font-data-mono leading-tight mt-0.5 block">{{ formatearPuntos(totalPuntosPorAuditar) }} PTS</span>
          </div>
          <div class="w-8 h-8 rounded-lg bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600 shrink-0">
            <Award class="w-4 h-4" />
          </div>
        </div>
        <span class="text-[10px] font-data-mono text-slate-400 pt-1 mt-1.5 border-t border-slate-100 truncate">Baremo por liquidar</span>
      </div>

      <div class="rounded-xl bg-white p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-data-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">Evidencias Subidas</span>
            <span class="text-xl font-bold text-sky-700 font-data-mono leading-tight mt-0.5 block">{{ conEvidenciasPorAuditar }} / {{ ticketsPorAuditar.length }}</span>
          </div>
          <div class="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
            <Camera class="w-4 h-4" />
          </div>
        </div>
        <span class="text-[10px] font-data-mono text-slate-400 pt-1 mt-1.5 border-t border-slate-100 truncate">{{ porcentajeEvidencias }}% con soporte fotográfico</span>
      </div>

      <div class="rounded-xl bg-white p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-data-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">Alta Bonificación</span>
            <span class="text-xl font-bold text-amber-700 font-data-mono leading-tight mt-0.5 block">{{ altaBonifPorAuditar }}</span>
          </div>
          <div class="w-8 h-8 rounded-lg bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700 shrink-0">
            <Zap class="w-4 h-4" />
          </div>
        </div>
        <span class="text-[10px] font-data-mono text-slate-400 pt-1 mt-1.5 border-t border-slate-100 truncate">Órdenes ≥ 1.0 pt</span>
      </div>
    </div>

    <!-- TOOLBAR DE AUDITORÍA & TRIAGE DE CALIDAD -->
    <section class="w-full bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] p-3 sm:p-4">
      <!-- Fila Superior: Selección masiva + Buscador amplio + Switcher + Ordenar + Filtros -->
      <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <!-- Bloque Selección Masiva y Acción de Lote (ADMIN, JEFE_SOPORTE, JEFE_NOC, PROGRAMACION) -->
        <div v-if="authStore.can('aprobarAuditoria')" class="flex items-center gap-2 flex-shrink-0 flex-wrap">
          <label class="h-10 px-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 text-slate-700 text-xs font-semibold cursor-pointer select-none transition-all flex items-center gap-2">
            <input
              type="checkbox"
              :checked="todosVisiblesSeleccionados"
              :indeterminate.prop="algunosVisiblesSeleccionados"
              :disabled="ticketsAuditablesVisibles.length === 0"
              @change="toggleSelectAll(($event.target as HTMLInputElement).checked)"
              class="w-4 h-4 rounded accent-[#0B132B] text-[#0B132B] focus:ring-sky-500 border-slate-300 bg-white cursor-pointer disabled:opacity-40"
            />
            <span class="max-sm:hidden inline">Seleccionar todos</span>
            <span class="sm:hidden">Todos</span>
          </label>
          <span
            v-if="seleccionados.size > 0"
            class="font-data-mono text-[11px] bg-amber-50 text-amber-800 px-2.5 py-1 rounded-xl font-bold border border-amber-200"
          >
            {{ seleccionados.size }} seleccionado{{ seleccionados.size !== 1 ? 's' : '' }}
          </span>
          <button
            type="button"
            :disabled="seleccionados.size === 0"
            @click="abrirModalLote = true"
            class="h-10 px-3.5 rounded-xl text-xs font-semibold bg-emerald-700 hover:bg-emerald-800 text-white flex items-center gap-1.5 transition-all shadow-xs active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer whitespace-nowrap"
            title="Aprobar todos los tickets seleccionados en lote"
          >
            <Zap class="w-4 h-4 text-amber-300" />
            <span class="tracking-tight font-bold">Aprobar Lote</span>
          </button>
        </div>

        <!-- Buscador Amplio con Icono y Atajo ⌘K -->
        <div class="relative flex-1 group min-w-0">
          <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-700 transition-colors pointer-events-none" />
          <input
            ref="buscadorInputRef"
            v-model="busqueda"
            type="text"
            placeholder="Buscar por ID, abonado, actividad, técnico, zona..."
            class="w-full h-10 pl-9 pr-16 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-100 transition-all outline-none"
          />
          <div class="absolute right-2.5 top-1/2 -translate-y-1/2 flex items-center gap-1">
            <button
              v-if="busqueda"
              @click="busqueda = ''"
              type="button"
              class="text-slate-400 hover:text-slate-600 w-5 h-5 rounded-full hover:bg-slate-200/60 flex items-center justify-center text-xs cursor-pointer"
              aria-label="Limpiar búsqueda"
            >
              <X class="w-3.5 h-3.5" />
            </button>
            <kbd class="max-sm:hidden inline-block px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-400 font-data-mono text-[9px] shadow-xs pointer-events-none">
              ⌘K
            </kbd>
          </div>
        </div>

        <!-- Switcher Tarjetas / Tabla + Ordenar + Botón Filtros -->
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
            class="h-10 px-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 text-slate-700 text-xs font-medium cursor-pointer outline-none focus:ring-2 focus:ring-sky-100"
          >
            <option value="sla">Ordenar: SLA Próximo</option>
            <option value="recientes">Ordenar: Más recientes</option>
            <option value="puntos">Ordenar: Mayor bonificación</option>
            <option value="antiguos">Ordenar: Más antiguos</option>
          </select>

          <button
            @click="drawerFiltrosAbierto = true"
            type="button"
            class="h-10 px-3.5 rounded-xl bg-[#0B132B] hover:bg-[#1b284f] text-white text-xs font-medium flex items-center gap-2 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <SlidersHorizontal class="w-4 h-4 text-slate-200" />
            <span class="tracking-tight font-medium">Filtros</span>
            <span
              v-if="filtrosActivosCount > 0"
              class="min-w-[18px] h-4.5 px-1 rounded-full bg-amber-600 text-white font-data-mono text-[10px] flex items-center justify-center font-bold"
            >
              {{ filtrosActivosCount }}
            </span>
          </button>
        </div>
      </div>

      <!-- Fila Inferior: Pestañas rápidas con contadores dinámicos + Resumen + Restablecer -->
      <div class="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            @click="filtroTab = 'todos'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            :class="filtroTab === 'todos' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span>Todos</span>
            <span
              class="px-1.5 py-0.5 rounded font-data-mono text-[10px] font-semibold"
              :class="filtroTab === 'todos' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800'"
            >
              {{ ticketsBaseEstado.length }}
            </span>
          </button>

          <button
            type="button"
            @click="filtroTab = 'fotos'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            :class="filtroTab === 'fotos' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <Camera class="w-3.5 h-3.5" :class="filtroTab === 'fotos' ? 'text-emerald-300' : 'text-emerald-600'" />
            <span>Con Evidencias</span>
            <span class="font-data-mono text-[10px] opacity-80">{{ conteoTabs.fotos }}</span>
          </button>

          <button
            type="button"
            @click="filtroTab = 'sin_fotos'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            :class="filtroTab === 'sin_fotos' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            <span>Sin Evidencias</span>
            <span class="font-data-mono text-[10px] opacity-80">{{ conteoTabs.sinFotos }}</span>
          </button>

          <button
            type="button"
            @click="filtroTab = 'alta_bonif'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            :class="filtroTab === 'alta_bonif' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <Award class="w-3.5 h-3.5" :class="filtroTab === 'alta_bonif' ? 'text-amber-300' : 'text-amber-700'" />
            <span>Alta Bonificación (+1 pt)</span>
            <span class="font-data-mono text-[10px] opacity-80">{{ conteoTabs.altaBonif }}</span>
          </button>
        </div>

        <div class="flex items-center gap-3 shrink-0 ml-auto">
          <span class="text-xs text-slate-500 font-data-mono">
            Mostrando <strong class="text-slate-800 font-bold">{{ ticketsFiltrados.length }}</strong> de {{ ticketsBaseEstado.length }} tickets
          </span>
          <button
            v-if="hayFiltrosActivos"
            @click="resetearFiltros"
            type="button"
            class="text-xs text-sky-700 hover:text-slate-900 font-semibold underline underline-offset-2 cursor-pointer"
          >
            Restablecer
          </button>
        </div>
      </div>
    </section>

    <!-- BARRA CONTEXTUAL DE SELECCIÓN MASIVA (SOLO ROLES AUTORIZADOS) -->
    <div
      v-if="authStore.can('aprobarAuditoria') && seleccionados.size > 0"
      class="px-4 py-2.5 rounded-xl bg-amber-50/90 border border-amber-200 flex flex-wrap items-center justify-between gap-2.5 shadow-xs"
    >
      <div class="flex items-center gap-2 text-xs text-amber-950">
        <CheckCircle2 class="w-4 h-4 text-amber-700 shrink-0" />
        <span>
          <strong class="font-data-mono">{{ seleccionados.size }}</strong> orden(es) seleccionadas para liquidación
          <span class="font-data-mono font-bold text-emerald-700 ml-1">({{ formatearPuntos(puntosSeleccionadosTotal) }} pts)</span>
        </span>
      </div>
      <div class="flex items-center gap-2">
        <button
          type="button"
          @click="seleccionados.clear()"
          class="px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-amber-200 text-slate-700 text-xs font-semibold cursor-pointer"
        >
          Limpiar selección
        </button>
        <button
          type="button"
          @click="abrirModalLote = true"
          class="px-3.5 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
        >
          <Zap class="w-3.5 h-3.5 text-amber-300" />
          <span>Aprobar Lote ({{ seleccionados.size }})</span>
        </button>
      </div>
    </div>

    <!-- WORKSPACE PRINCIPAL -->
    <div v-if="cargando" class="text-center py-12 text-slate-400 font-data-mono text-xs">
      <RotateCw class="w-6 h-6 animate-spin mx-auto mb-2 text-amber-600" />
      <span>Cargando bandeja de auditoría...</span>
    </div>

    <div v-else-if="ticketsFiltrados.length === 0" class="text-center py-12 px-6 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-500">
      <div class="mb-3">
        <CheckCircle2 class="w-10 h-10 text-emerald-500 mx-auto" />
      </div>
      <strong class="text-slate-800 text-base block font-bold">
        {{ ticketsBaseEstado.length === 0 ? 'Bandeja al día' : 'Sin coincidencias para los filtros actuales' }}
      </strong>
      <p class="text-xs text-slate-400 mt-1">
        {{ ticketsBaseEstado.length === 0
          ? 'No hay tickets pendientes de auditoría o revisión técnica en este momento.'
          : 'Ajusta el buscador o restablece los filtros del cajón lateral.' }}
      </p>
      <button
        v-if="hayFiltrosActivos"
        type="button"
        @click="resetearFiltros"
        class="mt-3 px-4 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer"
      >
        Restablecer filtros
      </button>
    </div>

    <!-- MODO TARJETAS (CANÓNICO 3 COLUMNAS + BOTÓN INSPECTOR) -->
    <div v-else-if="modoVista === 'tarjetas'" class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mb-3">
      <div
        v-for="t in ticketsFiltrados"
        :key="t.ticket_id"
        class="flex flex-col gap-1.5"
      >
        <TicketCard
          :ticket="t"
          contexto="auditoria"
          :seleccionado="seleccionados.has(t.ticket_id)"
          @toggle-select="toggleSelect(t.ticket_id)"
          @abrir-smarthub="abrirSmartHub(t.ticket_id)"
          @abrir-frecuencias="abrirFrecuencias"
          @rechazar="abrirModalAuditoria(t, 'rechazar')"
          @aprobar="abrirModalAuditoria(t, 'aprobar')"
        />
        <button
          type="button"
          @click="abrirInspectorEvidencias(t)"
          class="w-full py-1.5 px-3 rounded-xl border text-[11px] font-data-mono font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
          :class="inspectorTicket?.ticket_id === t.ticket_id
            ? 'bg-sky-50 border-sky-400 text-sky-900'
            : 'bg-slate-50 hover:bg-sky-50 border-slate-200 hover:border-sky-300 text-slate-700 hover:text-sky-800'"
        >
          <Camera class="w-3.5 h-3.5 text-sky-600" />
          <span>Ver detalle / Evidencias ({{ contarEvidenciasTicket(t) }})</span>
        </button>
      </div>
    </div>

    <!-- MODO TABLA DENSA + SPLIT CON INSPECTOR LATERAL -->
    <div v-else class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden mb-3">
      <div class="overflow-x-auto">
        <table class="w-full text-left border-collapse">
          <thead>
            <tr class="border-b border-slate-200 bg-slate-50/80 text-[10px] font-data-mono uppercase tracking-wider text-slate-500">
              <th v-if="authStore.can('aprobarAuditoria')" class="py-2.5 pl-3 pr-2 w-9">
                <input
                  type="checkbox"
                  :checked="todosVisiblesSeleccionados"
                  :indeterminate.prop="algunosVisiblesSeleccionados"
                  :disabled="ticketsAuditablesVisibles.length === 0"
                  @change="toggleSelectAll(($event.target as HTMLInputElement).checked)"
                  class="w-4 h-4 rounded border-slate-300 accent-[#0B132B] cursor-pointer"
                  aria-label="Seleccionar todas las órdenes visibles"
                />
              </th>
              <th class="py-2.5 px-2.5">Ticket</th>
              <th class="py-2.5 px-2.5">Entidad / Actividad</th>
              <th class="py-2.5 px-2.5 max-sm:hidden">Técnico / Zona</th>
              <th class="py-2.5 px-2.5">Estado / SLA</th>
              <th class="py-2.5 px-2.5 text-center">Evidencias</th>
              <th class="py-2.5 px-2.5 text-right">Pts</th>
              <th class="py-2.5 pl-2.5 pr-3 text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100 text-xs">
            <tr
              v-for="t in ticketsFiltrados"
              :key="t.ticket_id"
              @click="abrirInspectorEvidencias(t)"
              class="hover:bg-slate-50/90 transition-colors cursor-pointer"
              :class="[
                inspectorTicket?.ticket_id === t.ticket_id ? 'bg-sky-50/70' : '',
                seleccionados.has(t.ticket_id) && inspectorTicket?.ticket_id !== t.ticket_id ? 'bg-amber-50/40' : ''
              ]"
            >
              <td v-if="authStore.can('aprobarAuditoria')" class="py-2.5 pl-3 pr-2" @click.stop>
                <input
                  type="checkbox"
                  :disabled="!esTicketAuditable(t)"
                  :checked="seleccionados.has(t.ticket_id)"
                  @change="toggleSelect(t.ticket_id)"
                  class="w-4 h-4 rounded border-slate-300 accent-[#0B132B] cursor-pointer disabled:opacity-40"
                />
              </td>
              <td class="py-2.5 px-2.5 whitespace-nowrap">
                <button
                  type="button"
                  @click.stop="abrirSmartHub(t.ticket_id)"
                  class="font-data-mono font-bold text-[#0B132B] hover:underline cursor-pointer"
                >
                  {{ t.numero_ticket }}
                </button>
                <span class="block font-data-mono text-[10px] text-slate-400 uppercase">{{ normalizarTipoServicio(t.tipo_servicio) }}</span>
              </td>
              <td class="py-2.5 px-2.5 max-w-[260px]">
                <div class="font-semibold text-slate-800 truncate">{{ t.cliente_nombre }}</div>
                <div class="text-[11px] text-slate-500 truncate">{{ t.actividad }}</div>
              </td>
              <td class="py-2.5 px-2.5 max-w-[200px] max-sm:hidden">
                <div class="font-medium text-slate-700 truncate">{{ t.tecnico_nombre || 'Sin asignar' }}</div>
                <div class="text-[10px] font-data-mono text-slate-400 truncate">{{ t.zona || 'Sin zona' }}</div>
              </td>
              <td class="py-2.5 px-2.5 whitespace-nowrap">
                <div class="flex items-center gap-1.5">
                  <span
                    class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                    :class="obtenerBadgeEstado(t.estado).clases"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEstado(t.estado).punto"></span>
                    {{ obtenerBadgeEstado(t.estado).etiqueta }}
                  </span>
                  <span
                    v-if="t.sla_dias !== undefined && t.sla_dias !== null"
                    class="font-data-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600"
                  >
                    {{ t.sla_dias }}d
                  </span>
                </div>
              </td>
              <td class="py-2.5 px-2.5 text-center whitespace-nowrap">
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-data-mono font-semibold border"
                  :class="contarEvidenciasTicket(t) > 0
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-800 border-amber-200'"
                >
                  <Camera class="w-3 h-3" />
                  <span>{{ contarEvidenciasTicket(t) }}</span>
                </span>
              </td>
              <td class="py-2.5 px-2.5 text-right whitespace-nowrap font-data-mono font-bold">
                <span :class="obtenerPuntosTicket(t) > 0 ? 'text-emerald-700' : 'text-slate-400'">
                  {{ obtenerPuntosTicket(t) > 0 ? `+${formatearPuntos(obtenerPuntosTicket(t))}` : '0' }}
                </span>
              </td>
              <td class="py-2.5 pl-2.5 pr-3 text-right whitespace-nowrap" @click.stop>
                <div class="inline-flex items-center gap-1">
                  <button
                    type="button"
                    @click="abrirInspectorEvidencias(t)"
                    class="px-2 py-1 rounded-lg bg-slate-100 hover:bg-sky-50 text-slate-700 hover:text-sky-800 border border-slate-200 hover:border-sky-300 text-[11px] font-semibold cursor-pointer transition-colors"
                    title="Inspeccionar evidencias y trazabilidad"
                  >
                    Inspeccionar
                  </button>
                  <button
                    v-if="authStore.can('rechazarAuditoria') && esTicketAuditable(t)"
                    type="button"
                    @click="abrirModalAuditoria(t, 'rechazar')"
                    class="px-2 py-1 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Rechazar
                  </button>
                  <button
                    v-if="authStore.can('aprobarAuditoria') && esTicketAuditable(t)"
                    type="button"
                    @click="abrirModalAuditoria(t, 'aprobar')"
                    class="px-2.5 py-1 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-[11px] font-semibold cursor-pointer transition-colors"
                  >
                    Aprobar
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- CAJÓN LATERAL DE FILTROS (FUERA DE CONTENEDORES CON TRANSFORM) -->
    <Teleport to="body">
      <div
        v-if="drawerFiltrosAbierto"
        class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-[9500] transition-opacity"
        @click="drawerFiltrosAbierto = false"
      ></div>

      <aside
        class="fixed right-0 top-0 h-screen w-80 sm:w-96 bg-white shadow-2xl z-[9500] border-l border-slate-200 flex flex-col justify-between select-none transition-transform duration-300"
        :class="drawerFiltrosAbierto ? 'translate-x-0' : 'translate-x-full pointer-events-none'"
        aria-label="Filtros de Auditoría"
      >
        <div class="px-4 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white shrink-0">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-lg bg-white/10 text-amber-400 border border-white/10 flex items-center justify-center shrink-0">
              <SlidersHorizontal class="w-4 h-4" />
            </div>
            <div class="min-w-0">
              <h2 class="text-sm font-bold text-white tracking-tight leading-tight">Filtros de Auditoría</h2>
              <p class="text-[11px] text-slate-400 mt-0.5 truncate">Control de calidad por técnico, zona y estado</p>
            </div>
          </div>
          <button
            @click="drawerFiltrosAbierto = false"
            type="button"
            class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer transition-colors shrink-0"
            aria-label="Cerrar filtros"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="flex-1 overflow-y-auto p-5 space-y-5">
          <!-- Estado de Revisión -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Estado</span>
              <span class="text-[11px] text-amber-800 font-semibold font-data-mono">{{ etiquetaFiltroEstado }}</span>
            </div>
            <div class="grid grid-cols-2 gap-2">
              <button
                v-for="op in opcionesEstadoAuditoria"
                :key="op.valor"
                type="button"
                @click="filtroEstado = op.valor"
                class="px-2.5 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-1.5 transition-all cursor-pointer"
                :class="filtroEstado === op.valor ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span class="truncate text-left">{{ op.etiqueta }}</span>
                <span class="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-white/80 border border-slate-200 text-slate-700 shrink-0">{{ op.conteo }}</span>
              </button>
            </div>
          </div>

          <!-- Triage / Tabs rápidas -->
          <div class="space-y-2">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Triage &amp; Bonificación</span>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                @click="filtroTab = 'todos'"
                class="px-2.5 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-1.5 transition-all cursor-pointer"
                :class="filtroTab === 'todos' ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span>Todos</span>
                <span class="font-data-mono text-[10px]">{{ ticketsBaseEstado.length }}</span>
              </button>
              <button
                type="button"
                @click="filtroTab = 'alta_bonif'"
                class="px-2.5 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-1.5 transition-all cursor-pointer"
                :class="filtroTab === 'alta_bonif' ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span class="truncate">Alta Bonif. (+1)</span>
                <span class="font-data-mono text-[10px]">{{ conteoTabs.altaBonif }}</span>
              </button>
            </div>
          </div>

          <!-- Técnico / Cuadrilla -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Técnico / Cuadrilla</span>
              <span class="text-[11px] text-amber-800 font-semibold font-data-mono truncate max-w-[160px]">{{ filtroTecnico || 'Todos' }}</span>
            </div>
            <div class="grid grid-cols-1 gap-1.5 max-h-48 overflow-y-auto pr-1">
              <button
                type="button"
                @click="filtroTecnico = ''"
                class="w-full px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition-all cursor-pointer"
                :class="!filtroTecnico ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span class="flex items-center gap-2 min-w-0">
                  <UserCheck class="w-4 h-4 text-amber-700 shrink-0" />
                  <span class="truncate">Todos los técnicos</span>
                </span>
                <span class="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200">{{ ticketsBaseEstado.length }}</span>
              </button>
              <button
                v-for="tec in tecnicosDisponibles"
                :key="tec.nombre"
                type="button"
                @click="filtroTecnico = tec.nombre"
                class="w-full px-3 py-1.5 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition-all cursor-pointer"
                :class="filtroTecnico === tec.nombre ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span class="truncate text-left">{{ tec.nombre }}</span>
                <span class="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200 shrink-0">{{ tec.conteo }}</span>
              </button>
            </div>
          </div>

          <!-- Zonas Operativas -->
          <div class="space-y-2">
            <div class="flex items-center justify-between">
              <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Zona Operativa</span>
              <span class="text-[11px] text-amber-800 font-semibold font-data-mono">{{ filtroZona || 'Todas' }}</span>
            </div>
            <div class="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
              <button
                type="button"
                @click="filtroZona = ''"
                class="col-span-2 w-full px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between gap-2 transition-all cursor-pointer"
                :class="!filtroZona ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span class="flex items-center gap-2">
                  <Globe class="w-4 h-4 text-amber-700" />
                  <span>Todas las zonas</span>
                </span>
                <span class="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-white border border-slate-200">{{ ticketsBaseEstado.length }}</span>
              </button>
              <button
                v-for="z in zonasDisponibles"
                :key="z.nombre"
                type="button"
                @click="filtroZona = z.nombre"
                class="w-full px-2.5 py-1.5 rounded-xl text-xs font-medium border flex items-center justify-between gap-1.5 transition-all cursor-pointer"
                :class="filtroZona === z.nombre ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span class="flex items-center gap-1 min-w-0">
                  <MapPin class="w-3.5 h-3.5 text-rose-500 shrink-0" />
                  <span class="truncate text-left">{{ z.nombre }}</span>
                </span>
                <span class="font-data-mono text-[10px] text-slate-500 shrink-0">{{ z.conteo }}</span>
              </button>
            </div>
          </div>

          <!-- Evidencias de Campo -->
          <div class="space-y-2">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Evidencias de Campo</span>
            <div class="grid grid-cols-2 gap-2">
              <button
                type="button"
                @click="filtroFoto = 'todas'"
                class="px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between transition-all cursor-pointer"
                :class="filtroFoto === 'todas' ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span>Cualquiera</span>
                <span class="font-data-mono text-[10px]">{{ ticketsBaseEstado.length }}</span>
              </button>
              <button
                type="button"
                @click="filtroFoto = 'con_fotos'"
                class="px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between transition-all cursor-pointer"
                :class="filtroFoto === 'con_fotos' ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span>Con Fotos</span>
                <span class="font-data-mono text-[10px]">{{ conteoTabs.fotos }}</span>
              </button>
              <button
                type="button"
                @click="filtroFoto = 'sin_fotos'"
                class="col-span-2 px-3 py-2 rounded-xl text-xs font-medium border flex items-center justify-between transition-all cursor-pointer"
                :class="filtroFoto === 'sin_fotos' ? 'bg-amber-50 text-amber-900 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
              >
                <span>Sin Evidencias</span>
                <span class="font-data-mono text-[10px]">{{ conteoTabs.sinFotos }}</span>
              </button>
            </div>
          </div>
        </div>

        <div class="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-2 shrink-0">
          <button
            @click="resetearFiltros"
            type="button"
            class="h-10 px-3.5 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-semibold cursor-pointer hover:bg-slate-100"
          >
            Restablecer
          </button>
          <button
            @click="drawerFiltrosAbierto = false"
            type="button"
            class="h-10 flex-1 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
          >
            <span>Aplicar Filtros</span>
            <span class="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
              {{ ticketsFiltrados.length }}
            </span>
          </button>
        </div>
      </aside>

      <!-- MODAL BENTO: APROBACIÓN MASIVA POR LOTE -->
      <div
        v-if="abrirModalLote"
        class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 z-[9650]"
        @click.self="abrirModalLote = false"
      >
        <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden">
          <div class="flex items-center justify-between px-4 py-3 bg-slate-900 text-white border-b border-slate-800">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-lg bg-white/10 text-emerald-400 border border-white/10 flex items-center justify-center shrink-0">
                <CheckCircle2 class="w-5 h-5" />
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-sm font-bold text-white leading-tight">Aprobación Masiva por Lote</h3>
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-data-mono font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    +{{ formatearPuntos(puntosSeleccionadosTotal) }} pts totales
                  </span>
                </div>
                <p class="text-[11px] font-data-mono text-slate-400 leading-tight mt-0.5">
                  {{ seleccionados.size }} orden(es) seleccionada(s) para certificación
                </p>
              </div>
            </div>
            <button
              type="button"
              @click="abrirModalLote = false"
              class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              aria-label="Cerrar modal lote"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="p-4 sm:p-5 flex flex-col gap-3.5 bg-slate-50/50 max-h-[70vh] overflow-y-auto">
            <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-start gap-2 leading-relaxed">
              <CheckCircle class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <strong>Liquidación Automática de Puntos:</strong> Cada orden liquidará los puntos correspondientes a su baremo oficial y pasará al estado <span class="font-data-mono font-bold">Cerrado</span>.
              </div>
            </div>

            <div class="space-y-1.5">
              <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                Órdenes en este lote ({{ ticketsSeleccionadosLista.length }})
              </div>
              <div class="space-y-1 max-h-36 overflow-y-auto pr-1">
                <div
                  v-for="tk in ticketsSeleccionadosLista.slice(0, 6)"
                  :key="tk.ticket_id"
                  class="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-xs"
                >
                  <div class="flex items-center gap-2 min-w-0">
                    <span class="font-data-mono font-bold text-slate-800 shrink-0">#{{ tk.numero_ticket }}</span>
                    <span class="text-slate-600 truncate">{{ tk.cliente_nombre || 'Orden de trabajo' }}</span>
                  </div>
                  <span class="font-data-mono font-bold text-emerald-700 shrink-0">+{{ formatearPuntos(obtenerPuntosTicket(tk)) }} pt</span>
                </div>
                <div
                  v-if="ticketsSeleccionadosLista.length > 6"
                  class="text-[11px] text-slate-500 font-data-mono text-center pt-1"
                >
                  ... y {{ ticketsSeleccionadosLista.length - 6 }} orden(es) más
                </div>
              </div>
            </div>

            <div>
              <label class="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
                Nota de Calidad Institucional (Opcional)
              </label>
              <textarea
                v-model="feedbackLote"
                class="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-200 focus:ring-2 focus:ring-sky-200 focus:border-sky-600 outline-none"
                placeholder="Aprobación masiva certificada por Jefatura..."
                rows="3"
              ></textarea>
            </div>
          </div>

          <div class="p-3 px-4 sm:px-5 bg-white border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              @click="abrirModalLote = false"
              class="px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 transition-all cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              :disabled="procesandoLote"
              @click="ejecutarAprobacionLote"
              class="bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white text-xs font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer whitespace-nowrap"
            >
              <CheckCircle2 class="w-4 h-4 text-white" />
              <span>{{ procesandoLote ? 'Aprobando...' : `Aprobar ${seleccionados.size} Tickets` }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- DRAWER LATERAL INSPECTOR DE DETALLE & EVIDENCIAS (SPLIT / MASTER-DETAIL) -->
      <div
        v-if="inspectorTicket"
        class="fixed inset-0 z-[9520] bg-slate-900/50 backdrop-blur-xs flex justify-end"
        @click.self="cerrarInspector"
      >
        <aside class="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden text-xs">
          <!-- Cabecera Inspector -->
          <div class="px-4 sm:px-5 py-3.5 bg-slate-900 text-white border-b border-slate-800 flex items-center justify-between gap-2 shrink-0">
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-data-mono font-bold text-sm text-white">{{ inspectorTicket.numero_ticket }}</span>
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border"
                  :class="obtenerBadgeEstado(inspectorTicketActual.estado).clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEstado(inspectorTicketActual.estado).punto"></span>
                  {{ obtenerBadgeEstado(inspectorTicketActual.estado).etiqueta }}
                </span>
                <span
                  class="px-2 py-0.5 rounded font-data-mono text-[10px] font-bold"
                  :class="obtenerPuntosTicket(inspectorTicketActual) > 0 ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-slate-800 text-slate-300 border border-slate-700'"
                >
                  {{ obtenerPuntosTicket(inspectorTicketActual) > 0 ? `+${formatearPuntos(obtenerPuntosTicket(inspectorTicketActual))} pts Baremo` : '0 pts (Regla #7)' }}
                </span>
              </div>
              <p class="text-[11px] text-slate-300 truncate mt-1">
                {{ inspectorTicketActual.cliente_nombre }} · {{ inspectorTicketActual.actividad }}
              </p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button
                v-if="ticketsFiltrados.length > 1"
                type="button"
                @click="navegarInspector(-1)"
                :disabled="indiceInspector <= 0"
                class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                title="Ticket anterior"
              >
                <ChevronLeft class="w-4 h-4" />
              </button>
              <button
                v-if="ticketsFiltrados.length > 1"
                type="button"
                @click="navegarInspector(1)"
                :disabled="indiceInspector < 0 || indiceInspector >= ticketsFiltrados.length - 1"
                class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 text-slate-200 flex items-center justify-center cursor-pointer"
                title="Siguiente ticket"
              >
                <ChevronRight class="w-4 h-4" />
              </button>
              <button
                type="button"
                @click="abrirSmartHub(inspectorTicket.ticket_id)"
                class="px-2.5 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-sky-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
                title="Abrir en SmartHub"
              >
                <ExternalLink class="w-3.5 h-3.5" />
                <span class="max-sm:hidden">SmartHub</span>
              </button>
              <button
                type="button"
                @click="cerrarInspector"
                class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="Cerrar inspector"
              >
                <X class="w-4 h-4" />
              </button>
            </div>
          </div>

          <!-- Cuerpo Inspector -->
          <div class="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4 bg-slate-50/40">
            <div v-if="cargandoInspector" class="py-8 text-center text-slate-500 font-data-mono">
              <RotateCw class="w-5 h-5 animate-spin mx-auto mb-2 text-sky-600" />
              Cargando detalle y evidencias...
            </div>

            <div
              v-else-if="errorInspector"
              class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-2"
            >
              <span>{{ errorInspector }}</span>
              <button
                type="button"
                @click="abrirInspectorEvidencias(inspectorTicket)"
                class="px-2.5 py-1 rounded-lg bg-white border border-rose-300 text-rose-700 font-bold text-[11px] cursor-pointer"
              >
                Reintentar
              </button>
            </div>

            <template v-else>
              <!-- Ficha Técnico / Zona / Horario -->
              <div class="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="flex items-center gap-2.5 min-w-0">
                    <div class="w-9 h-9 rounded-full bg-slate-100 border border-slate-200 text-slate-800 font-bold flex items-center justify-center text-xs shrink-0">
                      {{ inicialesTecnico(inspectorTicketActual.tecnico_nombre) }}
                    </div>
                    <div class="min-w-0">
                      <span class="text-[9px] uppercase font-bold text-slate-400 block">Técnico / Cuadrilla</span>
                      <span class="font-bold text-slate-900 truncate block">{{ inspectorTicketActual.tecnico_nombre || 'Sin asignar' }}</span>
                    </div>
                  </div>
                  <button
                    v-if="inspectorTicketActual.telefono"
                    type="button"
                    @click="copiarTelefono(inspectorTicketActual.telefono)"
                    class="inline-flex items-center gap-1 px-2 py-1 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-800 border border-sky-200 font-data-mono text-[11px] cursor-pointer shrink-0"
                    title="Copiar teléfono"
                  >
                    <Phone class="w-3 h-3" />
                    <span>{{ inspectorTicketActual.telefono }}</span>
                  </button>
                </div>

                <div class="grid grid-cols-2 gap-2 pt-2 border-t border-slate-100">
                  <div>
                    <span class="text-[9px] uppercase font-bold text-slate-400 block">Zona / Servicio</span>
                    <span class="font-semibold text-slate-800">{{ inspectorTicketActual.zona || 'Santander' }} · {{ normalizarTipoServicio(inspectorTicketActual.tipo_servicio) }}</span>
                  </div>
                  <div>
                    <span class="text-[9px] uppercase font-bold text-slate-400 block">Fecha / Horario</span>
                    <span class="font-data-mono text-slate-700">
                      {{ inspectorTicketActual.fecha_programada || String(inspectorTicketActual.fecha_creacion || '').slice(0, 10) || '—' }}
                      <template v-if="inspectorTicketActual.hora_programada"> · {{ inspectorTicketActual.hora_programada }}</template>
                    </span>
                  </div>
                </div>

                <div v-if="inspectorTicketActual.direccion" class="pt-1.5 border-t border-slate-100 text-[11px] text-slate-600">
                  <span class="text-slate-400 font-semibold">Dirección:</span> {{ inspectorTicketActual.direccion }}
                </div>
              </div>

              <!-- Descripción / Diagnóstico / Solución -->
              <div class="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                <span class="text-[10px] uppercase font-bold text-slate-500 block">Diagnóstico &amp; Solución Reportada</span>
                <p class="text-[11px] text-slate-700 leading-relaxed whitespace-pre-line">
                  {{ inspectorResumenTecnico }}
                </p>
                <div v-if="inspectorTicketActual.procedimiento" class="pt-1.5 border-t border-slate-100 text-[11px] text-slate-600">
                  <span class="font-semibold text-slate-500">Procedimiento:</span> {{ inspectorTicketActual.procedimiento }}
                </div>
              </div>

              <!-- Materiales Registrados -->
              <div v-if="inspectorMateriales.length > 0" class="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                <span class="text-[10px] uppercase font-bold text-slate-500 block">
                  Materiales Registrados ({{ inspectorMateriales.length }})
                </span>
                <div class="flex flex-wrap gap-1.5">
                  <span
                    v-for="(m, idx) in inspectorMateriales"
                    :key="idx"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200 text-[11px] font-data-mono text-slate-700"
                  >
                    <span class="font-semibold">{{ m.nombre }}</span>
                    <span class="font-bold text-slate-900 bg-white border border-slate-200 px-1 rounded">
                      {{ m.unidad === 'MTS' ? `${m.cantidad}m` : `×${m.cantidad}` }}
                    </span>
                  </span>
                </div>
              </div>

              <!-- Evidencias Adjuntas con Lightbox -->
              <div class="p-3 rounded-xl bg-white border border-slate-200 shadow-2xs space-y-2">
                <span class="text-[10px] uppercase font-bold text-slate-700 block">
                  Expediente de Evidencias ({{ inspectorEvidencias.length }})
                </span>
                <EvidenceGallery
                  :evidencias="inspectorEvidencias"
                  empty-text="Esta orden no registra evidencias adjuntas."
                />
              </div>

              <!-- Trazabilidad del Ticket -->
              <div class="space-y-2">
                <span class="text-[10px] uppercase font-bold text-slate-700 block">
                  Trazabilidad del Ticket ({{ inspectorEventos.length }})
                </span>
                <div
                  v-if="inspectorEventos.length === 0"
                  class="p-3 rounded-xl border border-dashed border-slate-200 bg-white text-slate-400 text-[11px] font-data-mono"
                >
                  Sin eventos de despacho registrados.
                </div>
                <div
                  v-for="(ev, idx) in inspectorEventos"
                  :key="ev.id || idx"
                  class="p-2.5 rounded-xl border border-slate-200 bg-white space-y-1 shadow-2xs"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                      :class="obtenerBadgeEvento(ev.codigo).clases"
                    >
                      <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEvento(ev.codigo).punto"></span>
                      <span>{{ obtenerBadgeEvento(ev.codigo).etiqueta }}</span>
                    </span>
                    <span class="text-[10px] font-data-mono text-slate-400">{{ ev.fecha }}</span>
                  </div>
                  <div v-if="ev.actor" class="text-[10px] font-data-mono text-slate-500">
                    Por: <strong class="text-slate-700">{{ ev.actor }}</strong>
                  </div>
                  <p v-if="ev.observacion" class="text-[11px] text-slate-600 leading-relaxed">{{ ev.observacion }}</p>
                </div>
              </div>
            </template>
          </div>

          <!-- Footer Sticky Acciones Directas -->
          <div class="p-3.5 px-4 sm:px-5 bg-white border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              @click="cerrarInspector"
              class="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-600 font-semibold cursor-pointer"
            >
              Cerrar
            </button>
            <div v-if="esTicketAuditable(inspectorTicket)" class="flex items-center gap-2">
              <button
                v-if="authStore.can('rechazarAuditoria')"
                type="button"
                @click="abrirModalAuditoria(inspectorTicket, 'rechazar')"
                class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer shadow-xs"
              >
                Rechazar
              </button>
              <button
                v-if="authStore.can('aprobarAuditoria')"
                type="button"
                @click="abrirModalAuditoria(inspectorTicket, 'aprobar')"
                class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer shadow-xs"
              >
                Aprobar &amp; Liquidar
              </button>
            </div>
          </div>
        </aside>
      </div>

      <!-- MODAL ESTRUCTURADO DE APROBACIÓN / RECHAZO DE AUDITORÍA -->
      <div
        v-if="modalAuditoria.abierto && modalAuditoria.ticket"
        class="fixed inset-0 z-[9650] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3"
        @click.self="cerrarModalAuditoria"
      >
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden text-xs">
          <div class="px-5 py-3.5 border-b border-slate-800 flex items-center justify-between bg-slate-900 text-white">
            <div>
              <h3 class="text-sm font-bold text-white">
                {{ modalAuditoria.modo === 'aprobar' ? 'Aprobar & Liquidar Orden' : 'Rechazar / Devolver Orden' }}
              </h3>
              <p class="text-[11px] font-data-mono text-slate-300">
                {{ modalAuditoria.ticket.numero_ticket }} · {{ modalAuditoria.ticket.cliente_nombre }}
              </p>
            </div>
            <button
              type="button"
              @click="cerrarModalAuditoria"
              class="w-7 h-7 rounded-lg bg-white/10 text-slate-300 hover:text-white hover:bg-white/20 flex items-center justify-center cursor-pointer"
              aria-label="Cerrar modal"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <form @submit.prevent="confirmarModalAuditoria" class="p-5 space-y-4">
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
              <div><span class="text-slate-400">Actividad:</span> <strong class="text-slate-800">{{ modalAuditoria.ticket.actividad }}</strong></div>
              <div><span class="text-slate-400">Cuadrilla:</span> <strong class="text-slate-800">{{ modalAuditoria.ticket.tecnico_nombre || 'Sin asignar' }}</strong></div>
              <div><span class="text-slate-400">Baremo base:</span> <strong class="text-emerald-700 font-data-mono">{{ modalAuditoria.baremoBase }} pts</strong></div>
            </div>

            <template v-if="modalAuditoria.modo === 'aprobar'">
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  Puntos a otorgar {{ authStore.rolActivo === 'ADMIN' ? '(editable por ADMIN)' : '(según baremo)' }}
                </label>
                <input
                  v-model.number="modalAuditoria.puntos"
                  type="number"
                  step="0.1"
                  min="0"
                  :disabled="authStore.rolActivo !== 'ADMIN'"
                  class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 outline-none disabled:opacity-70 font-data-mono"
                />
                <div
                  v-if="authStore.rolActivo === 'ADMIN' && modalAuditoria.puntos > modalAuditoria.baremoBase"
                  class="mt-2 p-2.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-900 text-[11px]"
                >
                  <strong>Advertencia de baremo:</strong> estás otorgando <strong>{{ modalAuditoria.puntos }} pts</strong>, por encima del baremo base (<strong>{{ modalAuditoria.baremoBase }} pts</strong>). Quedará registrado en auditoría.
                </div>
              </div>

              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Observación de calidad (opcional)</label>
                <textarea
                  v-model="modalAuditoria.observacion"
                  rows="3"
                  placeholder="Comentarios de aprobación o verificación de evidencias..."
                  class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 outline-none"
                ></textarea>
              </div>
            </template>

            <template v-else>
              <div class="space-y-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500">Tipo de rechazo *</label>
                <label
                  class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors"
                  :class="modalAuditoria.tipoRechazo === 'DOCUMENTAL' ? 'border-sky-500 bg-sky-50/60' : 'border-slate-200'"
                >
                  <input type="radio" value="DOCUMENTAL" v-model="modalAuditoria.tipoRechazo" class="mt-0.5" />
                  <div>
                    <span class="font-bold text-slate-900 block">DOCUMENTAL → Revisor Soporte</span>
                    <span class="text-[10px] text-slate-500">Faltan o corregir fotos/evidencias. El técnico no necesita volver a campo.</span>
                  </div>
                </label>
                <label
                  class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer transition-colors"
                  :class="modalAuditoria.tipoRechazo === 'TERRENO' ? 'border-rose-500 bg-rose-50/60' : 'border-slate-200'"
                >
                  <input type="radio" value="TERRENO" v-model="modalAuditoria.tipoRechazo" class="mt-0.5" />
                  <div>
                    <span class="font-bold text-slate-900 block">TERRENO → Pendiente de Reprogramación</span>
                    <span class="text-[10px] text-slate-500">Actividad incompleta o falla técnica en campo. Requiere nueva visita.</span>
                  </div>
                </label>
              </div>

              <div class="space-y-1.5">
                <label class="block text-[10px] font-bold uppercase text-slate-500">Motivo obligatorio del rechazo *</label>
                <div class="flex flex-wrap gap-1.5">
                  <button
                    v-for="preset in presetsMotivoRechazo"
                    :key="preset.etiqueta"
                    type="button"
                    @click="agregarMotivoRapidoRechazo(preset.texto)"
                    class="px-2 py-1 rounded-lg text-[10px] font-medium bg-slate-50 hover:bg-rose-50 text-slate-700 hover:text-rose-700 border border-slate-200 hover:border-rose-200 cursor-pointer transition-colors"
                  >
                    + {{ preset.etiqueta }}
                  </button>
                </div>
                <textarea
                  v-model="modalAuditoria.observacion"
                  rows="3"
                  required
                  placeholder="Detalla qué debe subsanarse o corregirse..."
                  class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-rose-500 outline-none"
                ></textarea>
              </div>
            </template>

            <div v-if="modalAuditoria.error" class="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
              {{ modalAuditoria.error }}
            </div>

            <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
              <button
                type="button"
                :disabled="procesandoAuditoria"
                @click="cerrarModalAuditoria"
                class="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="submit"
                :disabled="procesandoAuditoria"
                class="px-4 py-2 rounded-xl text-white font-bold cursor-pointer disabled:opacity-50"
                :class="modalAuditoria.modo === 'aprobar' ? 'bg-emerald-700 hover:bg-emerald-800' : 'bg-rose-600 hover:bg-rose-700'"
              >
                {{ procesandoAuditoria ? 'Procesando...' : (modalAuditoria.modo === 'aprobar' ? 'Confirmar Aprobación' : 'Confirmar Rechazo') }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>

    <!-- Modal SmartHub para inspección completa de ticket -->
    <SmartHubModal
      :visible="modalSmartHubAbierto"
      :ticket="ticketSmartHub"
      @close="modalSmartHubAbierto = false"
      @actualizado="cargarTickets"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import { formatearEstadoLegible, obtenerBadgeEstado, normalizarTipoServicio } from '@/utils/ticketDisplay'
import { obtenerBadgeEvento, extraerListaEvidencias } from '@/utils/eventDisplay'
import type { Ticket } from '@/types'
import { useNavigationStore } from '@/stores/navigation'
import TicketCard from '@/components/tickets/TicketCard.vue'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import EvidenceGallery from '@/components/modals/EvidenceGallery.vue'
import {
  CheckCircle2,
  CheckCircle,
  ClipboardCheck,
  Download,
  RotateCw,
  Zap,
  Search,
  X,
  SlidersHorizontal,
  Camera,
  Award,
  Globe,
  MapPin,
  LayoutGrid,
  Table2,
  UserCheck,
  Phone,
  ExternalLink,
  ChevronLeft,
  ChevronRight
} from 'lucide-vue-next'

type ModoVistaAuditoria = 'tarjetas' | 'tabla'
type EstadoRevisionFiltro = 'AUDITAR' | 'REVISOR_SOPORTE' | 'DEBUILT_PENDIENTE' | 'TODOS_REVISION'

const STORAGE_VIEW_MODE_KEY = 'teleops_auditoria_view_mode'

function leerModoVistaGuardado(): ModoVistaAuditoria {
  try {
    return localStorage.getItem(STORAGE_VIEW_MODE_KEY) === 'tabla' ? 'tabla' : 'tarjetas'
  } catch {
    return 'tarjetas'
  }
}

function normalizarEstadoKey(estado?: string | null): string {
  return String(estado || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
}

function esTicketAuditable(t: Ticket | null | undefined): boolean {
  if (!t) return false
  const k = normalizarEstadoKey(t.estado)
  return k === 'AUDITAR' || k === 'AUDITORIA'
}

function contarEvidenciasTicket(t: Ticket): number {
  const raw = t.evidencias_urls && t.evidencias_urls.length > 0
    ? t.evidencias_urls
    : (t as any).evidencias_url
  return extraerListaEvidencias(raw).length
}

function obtenerPuntosTicket(t: Ticket): number {
  const tipo = String(t.tipo_servicio || '').toUpperCase().trim()
  const num = String(t.numero_ticket || '').toUpperCase().trim()
  if (tipo === 'INTERNO' || tipo.startsWith('INT') || num.startsWith('INT')) return 0
  const val = Number((t as any).puntos_otorgados ?? t.puntos ?? 0)
  return Number.isFinite(val) && val > 0 ? val : 0
}

function formatearPuntos(val: number): string {
  if (!Number.isFinite(val) || val <= 0) return '0'
  return Number.isInteger(val) ? String(val) : val.toFixed(1)
}

const navStore = useNavigationStore()
const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()

const cargando = ref(false)
const tickets = ref<Ticket[]>(teleopsStore.queryTickets())
const seleccionados = ref<Set<string>>(new Set())
const modoVista = ref<ModoVistaAuditoria>(leerModoVistaGuardado())
const buscadorInputRef = ref<HTMLInputElement | null>(null)

const busqueda = ref('')
const orden = ref<'sla' | 'recientes' | 'puntos' | 'antiguos'>('sla')
const filtroEstado = ref<EstadoRevisionFiltro>('AUDITAR')
const filtroTab = ref<'todos' | 'fotos' | 'sin_fotos' | 'alta_bonif'>('todos')
const filtroFoto = ref<'todas' | 'con_fotos' | 'sin_fotos'>('todas')
const filtroZona = ref('')
const filtroTecnico = ref('')

const drawerFiltrosAbierto = ref(false)
const abrirModalLote = ref(false)
const feedbackLote = ref('')
const procesandoLote = ref(false)

const modalSmartHubAbierto = ref(false)
const ticketIdSmartHub = ref('')
const ticketSmartHub = computed<Ticket | null>(
  () => tickets.value.find(t => t.ticket_id === ticketIdSmartHub.value) || null
)

// Inspector lateral de detalle y evidencias
const inspectorTicket = ref<Ticket | null>(null)
const cargandoInspector = ref(false)
const errorInspector = ref('')
const inspectorDetalle = ref<{ ticket: any; asignaciones: any[]; cambios: any[] } | null>(null)

const inspectorTicketActual = computed<Ticket>(() => {
  const det = inspectorDetalle.value?.ticket
  const base = inspectorTicket.value
  if (!base) return {} as Ticket
  return det ? ({ ...base, ...det } as Ticket) : base
})

const inspectorEvidencias = computed(() => {
  const vistos = new Set<string>()
  const urls: string[] = []
  const agregar = (raw: unknown) => {
    for (const item of extraerListaEvidencias(raw)) {
      if (!vistos.has(item.url)) {
        vistos.add(item.url)
        urls.push(item.url)
      }
    }
  }
  agregar(inspectorDetalle.value?.ticket?.evidencias_url)
  agregar(inspectorDetalle.value?.ticket?.evidencias_urls)
  agregar(inspectorTicket.value?.evidencias_urls)
  agregar((inspectorTicket.value as any)?.evidencias_url)
  for (const a of inspectorDetalle.value?.asignaciones || []) {
    agregar(a?.evidencias_url)
  }
  return urls
})

const inspectorResumenTecnico = computed(() => {
  const det = inspectorDetalle.value?.ticket
  const tk = inspectorTicket.value
  return (
    det?.solucion ||
    det?.diagnostico ||
    det?.descripcion ||
    tk?.solucion ||
    tk?.diagnostico ||
    tk?.motivo_falla ||
    tk?.observacion ||
    'Sin descripción técnica registrada.'
  )
})

const inspectorMateriales = computed<Array<{ nombre: string; cantidad: number | string; unidad: string }>>(() => {
  const raw = inspectorDetalle.value?.ticket?.materiales ?? (inspectorTicket.value as any)?.materiales
  if (!raw) return []
  let arr: any[] = []
  if (Array.isArray(raw)) {
    arr = raw
  } else if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw)
      if (Array.isArray(parsed)) arr = parsed
    } catch {
      return []
    }
  }
  return arr
    .filter(m => m && (m.nombre || m.material_nombre))
    .map(m => ({
      nombre: String(m.nombre || m.material_nombre),
      cantidad: m.cantidad ?? 1,
      unidad: String(m.unidad || '').trim().toUpperCase()
    }))
})

const inspectorEventos = computed(() => {
  const lista: Array<{ id: string; codigo: string; fecha: string; actor: string; observacion: string }> = []
  for (const a of inspectorDetalle.value?.asignaciones || []) {
    lista.push({
      id: `asig-${a.asignacion_id || lista.length}`,
      codigo: String(a.evento || 'EVENTO'),
      fecha: String(a.fecha_registro || a.fecha_programada || '').replace('T', ' ').slice(0, 16),
      actor: String(a.tecnico_nombre || a.usuario_nombre || ''),
      observacion: String(a.observacion || '')
    })
  }
  for (const c of inspectorDetalle.value?.cambios || []) {
    lista.push({
      id: `chg-${c.cambio_id || lista.length}`,
      codigo: String(c.accion || c.evento || 'CAMBIO'),
      fecha: String(c.fecha_registro || c.fecha || '').replace('T', ' ').slice(0, 16),
      actor: String(c.usuario_nombre || c.rol || ''),
      observacion: String(c.detalle || c.observacion || '')
    })
  }
  return lista
})

// Modal estructurado de Aprobación / Rechazo
const presetsMotivoRechazo = [
  { etiqueta: 'Faltan evidencias', texto: 'Faltan evidencias fotográficas claras del servicio' },
  { etiqueta: 'Horario no coincide', texto: 'Horario de atención registrado no coincide con el soporte' },
  { etiqueta: 'Trabajo incompleto', texto: 'Labor ejecutada en sitio incompleta o pendiente de cierre' }
] as const

const procesandoAuditoria = ref(false)
const modalAuditoria = ref<{
  abierto: boolean
  modo: 'aprobar' | 'rechazar'
  ticket: Ticket | null
  baremoBase: number
  puntos: number
  tipoRechazo: 'DOCUMENTAL' | 'TERRENO'
  observacion: string
  error: string
}>({
  abierto: false,
  modo: 'aprobar',
  ticket: null,
  baremoBase: 0,
  puntos: 0,
  tipoRechazo: 'DOCUMENTAL',
  observacion: '',
  error: ''
})

function manejarAtajoTeclado(e: KeyboardEvent) {
  if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
    e.preventDefault()
    buscadorInputRef.value?.focus()
  }
}

onMounted(() => {
  cargarTickets()
  window.addEventListener('keydown', manejarAtajoTeclado)
})

onUnmounted(() => {
  window.removeEventListener('keydown', manejarAtajoTeclado)
})

async function cargarTickets() {
  const cached = teleopsStore.queryTickets()
  if (cached.length > 0 && tickets.value.length === 0) {
    tickets.value = cached
  }
  cargando.value = tickets.value.length === 0
  try {
    const todos = await api.getTickets()
    tickets.value = todos
    teleopsStore.upsertTickets(todos, true)
  } catch (err) {
    console.error('Error cargando tickets de auditoría:', err)
  } finally {
    cargando.value = false
  }
}

function cambiarModoVista(vista: ModoVistaAuditoria) {
  modoVista.value = vista
  try {
    localStorage.setItem(STORAGE_VIEW_MODE_KEY, vista)
  } catch {
    // noop
  }
}

// Conjuntos por estado de revisión
const ticketsPorAuditar = computed(() => tickets.value.filter(t => esTicketAuditable(t)))
const ticketsRevisorSoporte = computed(() =>
  tickets.value.filter(t => normalizarEstadoKey(t.estado) === 'REVISOR_SOPORTE')
)
const ticketsDebuilt = computed(() =>
  tickets.value.filter(t => normalizarEstadoKey(t.estado) === 'DEBUILT_PENDIENTE')
)
const ticketsTodosRevision = computed(() =>
  tickets.value.filter(t => {
    const k = normalizarEstadoKey(t.estado)
    return k === 'AUDITAR' || k === 'AUDITORIA' || k === 'REVISOR_SOPORTE' || k === 'DEBUILT_PENDIENTE'
  })
)

const opcionesEstadoAuditoria = computed(() => [
  { valor: 'AUDITAR' as EstadoRevisionFiltro, etiqueta: 'Por Auditar', conteo: ticketsPorAuditar.value.length },
  { valor: 'REVISOR_SOPORTE' as EstadoRevisionFiltro, etiqueta: 'En Revisión Soporte', conteo: ticketsRevisorSoporte.value.length },
  { valor: 'DEBUILT_PENDIENTE' as EstadoRevisionFiltro, etiqueta: 'Pendiente Debuilt', conteo: ticketsDebuilt.value.length },
  { valor: 'TODOS_REVISION' as EstadoRevisionFiltro, etiqueta: 'Todos en Revisión', conteo: ticketsTodosRevision.value.length }
])

const etiquetaFiltroEstado = computed(
  () => opcionesEstadoAuditoria.value.find(o => o.valor === filtroEstado.value)?.etiqueta || 'Por Auditar'
)

const ticketsBaseEstado = computed(() => {
  if (filtroEstado.value === 'REVISOR_SOPORTE') return ticketsRevisorSoporte.value
  if (filtroEstado.value === 'DEBUILT_PENDIENTE') return ticketsDebuilt.value
  if (filtroEstado.value === 'TODOS_REVISION') return ticketsTodosRevision.value
  return ticketsPorAuditar.value
})

// KPIs reales sobre Por Auditar
const totalPuntosPorAuditar = computed(() =>
  ticketsPorAuditar.value.reduce((acc, t) => acc + obtenerPuntosTicket(t), 0)
)
const conEvidenciasPorAuditar = computed(
  () => ticketsPorAuditar.value.filter(t => contarEvidenciasTicket(t) > 0).length
)
const porcentajeEvidencias = computed(() =>
  ticketsPorAuditar.value.length > 0
    ? Math.round((conEvidenciasPorAuditar.value / ticketsPorAuditar.value.length) * 100)
    : 0
)
const altaBonifPorAuditar = computed(
  () => ticketsPorAuditar.value.filter(t => obtenerPuntosTicket(t) >= 1.0).length
)

// Contadores dinámicos en pestañas y drawer
const conteoTabs = computed(() => {
  let fotos = 0
  let sinFotos = 0
  let altaBonif = 0
  for (const t of ticketsBaseEstado.value) {
    if (contarEvidenciasTicket(t) > 0) fotos++
    else sinFotos++
    if (obtenerPuntosTicket(t) >= 1.0) altaBonif++
  }
  return { fotos, sinFotos, altaBonif }
})

const zonasDisponibles = computed(() => {
  const mapa = new Map<string, number>()
  ticketsBaseEstado.value.forEach(t => {
    if (t.zona) mapa.set(t.zona, (mapa.get(t.zona) || 0) + 1)
  })
  return Array.from(mapa.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([nombre, conteo]) => ({ nombre, conteo }))
})

const tecnicosDisponibles = computed(() => {
  const mapa = new Map<string, number>()
  ticketsBaseEstado.value.forEach(t => {
    const nom = (t.tecnico_nombre || '').trim() || 'Sin asignar'
    mapa.set(nom, (mapa.get(nom) || 0) + 1)
  })
  return Array.from(mapa.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([nombre, conteo]) => ({ nombre, conteo }))
})

const filtrosActivosCount = computed(() => {
  let c = 0
  if (filtroEstado.value !== 'AUDITAR') c++
  if (filtroZona.value) c++
  if (filtroTecnico.value) c++
  if (filtroFoto.value !== 'todas') c++
  if (filtroTab.value !== 'todos') c++
  return c
})

const hayFiltrosActivos = computed(() => Boolean(busqueda.value.trim()) || filtrosActivosCount.value > 0)

const ticketsFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const z = filtroZona.value.trim()
  const tec = filtroTecnico.value.trim()

  return ticketsBaseEstado.value
    .filter(t => {
      if (q) {
        const matchId = (t.numero_ticket || '').toLowerCase().includes(q)
        const matchEntidad = (t.cliente_nombre || '').toLowerCase().includes(q)
        const matchAct = (t.actividad || '').toLowerCase().includes(q)
        const matchTec = (t.tecnico_nombre || '').toLowerCase().includes(q)
        const matchZona = (t.zona || '').toLowerCase().includes(q)
        if (!matchId && !matchEntidad && !matchAct && !matchTec && !matchZona) return false
      }

      if (z && t.zona !== z) return false

      if (tec) {
        const tecTicket = (t.tecnico_nombre || '').trim() || 'Sin asignar'
        if (tecTicket !== tec) return false
      }

      const hasFotos = contarEvidenciasTicket(t) > 0
      if (filtroTab.value === 'fotos' && !hasFotos) return false
      if (filtroTab.value === 'sin_fotos' && hasFotos) return false
      if (filtroTab.value === 'alta_bonif' && obtenerPuntosTicket(t) < 1.0) return false

      if (filtroFoto.value === 'con_fotos' && !hasFotos) return false
      if (filtroFoto.value === 'sin_fotos' && hasFotos) return false

      return true
    })
    .sort((a, b) => {
      if (orden.value === 'puntos') return obtenerPuntosTicket(b) - obtenerPuntosTicket(a)
      if (orden.value === 'recientes') return String(b.fecha_creacion || '').localeCompare(String(a.fecha_creacion || ''))
      if (orden.value === 'antiguos') return String(a.fecha_creacion || '').localeCompare(String(b.fecha_creacion || ''))
      return (b.sla_dias || 0) - (a.sla_dias || 0)
    })
})

const ticketsAuditablesVisibles = computed(() =>
  ticketsFiltrados.value.filter(t => esTicketAuditable(t))
)

const todosVisiblesSeleccionados = computed(() => {
  if (ticketsAuditablesVisibles.value.length === 0) return false
  return ticketsAuditablesVisibles.value.every(t => seleccionados.value.has(t.ticket_id))
})

const algunosVisiblesSeleccionados = computed(() => {
  const n = ticketsAuditablesVisibles.value.filter(t => seleccionados.value.has(t.ticket_id)).length
  return n > 0 && n < ticketsAuditablesVisibles.value.length
})

const ticketsSeleccionadosLista = computed(() =>
  tickets.value.filter(t => seleccionados.value.has(t.ticket_id))
)

const puntosSeleccionadosTotal = computed(() =>
  ticketsSeleccionadosLista.value.reduce((acc, t) => acc + obtenerPuntosTicket(t), 0)
)

const ticketsParaCsv = computed(() =>
  ticketsFiltrados.value.length > 0 ? ticketsFiltrados.value : ticketsPorAuditar.value
)

const indiceInspector = computed(() => {
  if (!inspectorTicket.value) return -1
  return ticketsFiltrados.value.findIndex(t => t.ticket_id === inspectorTicket.value?.ticket_id)
})

function toggleSelect(id: string) {
  if (seleccionados.value.has(id)) {
    seleccionados.value.delete(id)
  } else {
    seleccionados.value.add(id)
  }
}

function toggleSelectAll(checked: boolean) {
  if (checked) {
    ticketsAuditablesVisibles.value.forEach(t => seleccionados.value.add(t.ticket_id))
  } else {
    ticketsAuditablesVisibles.value.forEach(t => seleccionados.value.delete(t.ticket_id))
  }
}

function resetearFiltros() {
  busqueda.value = ''
  filtroEstado.value = 'AUDITAR'
  filtroZona.value = ''
  filtroTecnico.value = ''
  filtroFoto.value = 'todas'
  filtroTab.value = 'todos'
  orden.value = 'sla'
  drawerFiltrosAbierto.value = false
}

function abrirSmartHub(id: string) {
  ticketIdSmartHub.value = id
  modalSmartHubAbierto.value = true
}

function abrirFrecuencias(torre?: string) {
  navStore.abrirFrecuencias(torre)
}

async function abrirInspectorEvidencias(t: Ticket) {
  inspectorTicket.value = t
  cargandoInspector.value = true
  errorInspector.value = ''
  inspectorDetalle.value = null
  try {
    const res = await api.getTicketDetalle(t.ticket_id)
    inspectorDetalle.value = {
      ticket: res.ticket || t,
      asignaciones: Array.isArray(res.asignaciones) ? res.asignaciones : [],
      cambios: Array.isArray(res.cambios) ? res.cambios : []
    }
  } catch (err: any) {
    errorInspector.value = err?.message || 'No fue posible consultar el detalle y evidencias.'
  } finally {
    cargandoInspector.value = false
  }
}

function navegarInspector(delta: number) {
  const nuevoIdx = indiceInspector.value + delta
  const target = ticketsFiltrados.value[nuevoIdx]
  if (target) abrirInspectorEvidencias(target)
}

function cerrarInspector() {
  inspectorTicket.value = null
  inspectorDetalle.value = null
  errorInspector.value = ''
}

function inicialesTecnico(nombre?: string): string {
  const clean = String(nombre || '').trim()
  if (!clean) return 'TQ'
  return clean
    .split(/\s+/)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase() || 'TQ'
}

function copiarTelefono(tel: string) {
  const fallback = () => {
    const ta = document.createElement('textarea')
    ta.value = tel
    ta.setAttribute('readonly', '')
    ta.style.position = 'fixed'
    ta.style.opacity = '0'
    document.body.appendChild(ta)
    ta.select()
    document.execCommand('copy')
    document.body.removeChild(ta)
  }
  if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
    navigator.clipboard.writeText(tel).catch(fallback)
  } else {
    try { fallback() } catch { /* noop */ }
  }
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Teléfono copiado: ${tel}` } }))
}

function agregarMotivoRapidoRechazo(texto: string) {
  const actual = modalAuditoria.value.observacion.trim()
  if (!actual) {
    modalAuditoria.value.observacion = texto
  } else if (!actual.includes(texto)) {
    modalAuditoria.value.observacion = `${actual} · ${texto}`
  }
}

function abrirModalAuditoria(t: Ticket, modo: 'aprobar' | 'rechazar') {
  if (modo === 'aprobar' && !authStore.can('aprobarAuditoria')) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Sin permiso para aprobar en Auditoría.' } }))
    return
  }
  if (modo === 'rechazar' && !authStore.can('rechazarAuditoria')) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Sin permiso para rechazar en Auditoría.' } }))
    return
  }
  const base = obtenerPuntosTicket(t)
  modalAuditoria.value = {
    abierto: true,
    modo,
    ticket: t,
    baremoBase: base,
    puntos: base,
    tipoRechazo: 'DOCUMENTAL',
    observacion: '',
    error: ''
  }
}

function cerrarModalAuditoria() {
  if (procesandoAuditoria.value) return
  modalAuditoria.value.abierto = false
  modalAuditoria.value.error = ''
}

async function confirmarModalAuditoria() {
  const t = modalAuditoria.value.ticket
  if (!t || procesandoAuditoria.value) return
  modalAuditoria.value.error = ''

  if (modalAuditoria.value.modo === 'rechazar' && !modalAuditoria.value.observacion.trim()) {
    modalAuditoria.value.error = 'El motivo de rechazo es obligatorio.'
    return
  }

  procesandoAuditoria.value = true
  const prevEstado = t.estado
  try {
    if (modalAuditoria.value.modo === 'aprobar') {
      const pts = Number.isFinite(modalAuditoria.value.puntos) ? modalAuditoria.value.puntos : obtenerPuntosTicket(t)
      t.estado = 'Cerrado'
      seleccionados.value.delete(t.ticket_id)
      await teleopsStore.optimisticMutate({
        fn: () => api.aprobarTicket(t.ticket_id, {
          puntos: pts,
          feedback: modalAuditoria.value.observacion.trim() || undefined
        }),
        ticketId: t.ticket_id,
        patch: { estado: 'Cerrado', puntos: pts },
        onRollback: () => { t.estado = prevEstado }
      })
      teleopsStore.invalidateAfterMutation('tickets')
      window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Orden ${t.numero_ticket} aprobada y liquidada (${pts} pts).` } }))
    } else {
      const tipoRechazo = modalAuditoria.value.tipoRechazo
      const estadoDestino = tipoRechazo === 'DOCUMENTAL' ? 'REVISOR_SOPORTE' : 'PENDIENTE_REPROGRAMACION'
      const motivo = modalAuditoria.value.observacion.trim()
      t.estado = estadoDestino as any
      seleccionados.value.delete(t.ticket_id)
      await teleopsStore.optimisticMutate({
        fn: () => api.rechazarTicketDetallado(t.ticket_id, { tipoRechazo, motivo }),
        ticketId: t.ticket_id,
        patch: { estado: estadoDestino },
        onRollback: () => { t.estado = prevEstado }
      })
      teleopsStore.invalidateAfterMutation('tickets')
      window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Orden devuelta a ${formatearEstadoLegible(estadoDestino)}.` } }))
    }

    if (inspectorTicket.value?.ticket_id === t.ticket_id) {
      cerrarInspector()
    }
    modalAuditoria.value.abierto = false
  } catch (err: any) {
    modalAuditoria.value.error = err?.message || 'Error procesando decisión de auditoría.'
  } finally {
    procesandoAuditoria.value = false
  }
}

async function ejecutarAprobacionLote() {
  if (!authStore.can('aprobarAuditoria') || procesandoLote.value) return
  const ids = Array.from(seleccionados.value)
  if (ids.length === 0) return
  procesandoLote.value = true
  let exitosos = 0
  let fallidos = 0
  const feedback = feedbackLote.value.trim() || undefined

  try {
    for (const id of ids) {
      const t = tickets.value.find(item => item.ticket_id === id)
      const prevEstado = t ? t.estado : 'Auditar'
      if (t) t.estado = 'Cerrado'
      seleccionados.value.delete(id)
      try {
        await teleopsStore.optimisticMutate({
          fn: () => api.aprobarTicket(id, {
            puntos: t ? obtenerPuntosTicket(t) : undefined,
            feedback
          }),
          ticketId: id,
          patch: { estado: 'Cerrado' },
          onRollback: () => { if (t) t.estado = prevEstado }
        })
        exitosos++
      } catch {
        fallidos++
      }
    }
    teleopsStore.invalidateAfterMutation('tickets')
    const msg = fallidos > 0
      ? `${exitosos} orden(es) aprobadas en lote (${fallidos} fallaron).`
      : `${exitosos} orden(es) aprobadas en lote.`
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: msg } }))
    abrirModalLote.value = false
    feedbackLote.value = ''
  } finally {
    procesandoLote.value = false
  }
}

function escaparCeldaCsv(val: unknown): string {
  const s = String(val ?? '').replace(/"/g, '""')
  return `"${s}"`
}

function exportarCSV() {
  const fuente = ticketsParaCsv.value
  if (!fuente.length) return
  const headers = ['ID Ticket', 'Tipo', 'Entidad', 'Actividad', 'Zona', 'Técnicos', 'Estado', 'Puntos', 'Fecha']
  const rows = fuente.map(t => [
    escaparCeldaCsv(t.numero_ticket),
    escaparCeldaCsv(normalizarTipoServicio(t.tipo_servicio)),
    escaparCeldaCsv(t.cliente_nombre),
    escaparCeldaCsv(t.actividad),
    escaparCeldaCsv(t.zona),
    escaparCeldaCsv(t.tecnico_nombre || ''),
    escaparCeldaCsv(formatearEstadoLegible(t.estado)),
    escaparCeldaCsv(obtenerPuntosTicket(t)),
    escaparCeldaCsv(t.fecha_creacion)
  ])
  const csv = '\uFEFF' + [headers.join(','), ...rows.map(r => r.join(','))].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.setAttribute('download', `Bitacora_Auditoria_OCATICS_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(url)
}
</script>
