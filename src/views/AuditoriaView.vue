<template>
  <div class="card space-y-4">
    <!-- HEADER MAESTRO CON RESUMEN Y CONTADORES -->
    <div class="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 pb-3 border-b border-slate-200">
      <div class="flex items-center gap-2">
        <span class="p-1.5 rounded-lg bg-amber-100 text-amber-800 inline-flex items-center justify-center">
          <span class="material-symbols-outlined text-[20px]">verified</span>
        </span>
        <h2 class="text-xl font-bold tracking-tight text-slate-900 m-0 font-['Space_Grotesk',sans-serif]">
          Auditoría de Calidad &amp; Liquidación de Cuadrillas
        </h2>
      </div>
      <div class="flex items-center gap-2 flex-wrap">
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200 shadow-xs">
          <span class="w-2 h-2 rounded-full bg-amber-600 animate-pulse"></span>
          <span class="font-data-mono font-bold">{{ ticketsAuditoria.length }}</span> por auditar
        </span>
        <span class="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-xs">
          <span class="material-symbols-outlined text-[15px] text-emerald-600">check_circle</span>
          <span>Meta: ≥98.5%</span>
        </span>
        <button 
          @click="exportarCSV"
          type="button"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
          title="Descargar bitácora en CSV"
        >
          <span class="material-symbols-outlined text-[16px] text-slate-500">download</span>
          <span>Bitácora CSV</span>
        </button>
        <button 
          @click="cargarTickets"
          type="button"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
          title="Actualizar bandeja"
        >
          <span class="material-symbols-outlined text-[16px] text-slate-500" :class="{ 'animate-spin': cargando }">refresh</span>
          <span>Refrescar</span>
        </button>
      </div>
    </div>

    <!-- TOOLBAR DE AUDITORÍA & TRIAGE DE CALIDAD -->
    <section class="w-full bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] p-3 sm:p-4">
      <!-- Fila Superior: Selección masiva + Buscador amplio + Ordenar + Botón Filtros -->
      <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <!-- Bloque Selección Masiva y Acción de Lote (Exclusivo ADMIN) -->
        <div class="flex items-center gap-2 flex-shrink-0">
          <label class="h-10 px-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 text-slate-700 text-xs font-semibold cursor-pointer select-none transition-all flex items-center gap-2">
            <input 
              type="checkbox" 
              :checked="todosSeleccionados"
              @change="toggleSelectAll(($event.target as HTMLInputElement).checked)"
              class="w-4 h-4 rounded accent-[#0B132B] text-[#0B132B] focus:ring-sky-500 border-slate-300 bg-white cursor-pointer"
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
            <span class="material-symbols-outlined text-[16px] text-amber-300">bolt</span>
            <span class="tracking-tight font-bold">Aprobar Lote</span>
          </button>
        </div>

        <!-- Buscador Amplio con Icono y Atajo ⌘K -->
        <div class="relative flex-1 group min-w-0">
          <span class="material-symbols-outlined text-[18px] absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-700 transition-colors pointer-events-none">search</span>
          <input 
            v-model="busqueda"
            type="text" 
            placeholder="Buscar por ID, abonado, actividad, técnico..." 
            class="w-full h-10 pl-9 pr-16 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-600 focus:ring-2 focus:ring-sky-100 transition-all outline-none"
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

        <!-- Selector de Ordenamiento y Botón Filtros -->
        <div class="flex items-center gap-2 shrink-0 justify-between sm:justify-end flex-wrap">
          <div class="relative">
            <select 
              v-model="orden"
              class="h-10 px-3 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 text-slate-700 text-xs font-medium cursor-pointer outline-none focus:ring-2 focus:ring-sky-100"
            >
              <option value="sla">Ordenar: SLA Próximo</option>
              <option value="recientes">Ordenar: Más recientes</option>
              <option value="puntos">Ordenar: Mayor bonificación</option>
              <option value="antiguos">Ordenar: Más antiguos</option>
            </select>
          </div>

          <!-- Botón Filtros Drawer -->
          <button 
            @click="drawerFiltrosAbierto = true"
            type="button" 
            class="h-10 px-3.5 rounded-xl bg-[#0B132B] hover:bg-[#1b284f] text-white text-xs font-medium flex items-center gap-2 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <span class="material-symbols-outlined text-[17px] text-slate-200">tune</span>
            <span class="tracking-tight font-medium">Filtros</span>
            <span 
              v-if="filtrosActivosCount > 0"
              class="min-w-[18px] h-4.5 px-1 rounded-full bg-amber-600 text-white font-mono text-[10px] flex items-center justify-center font-bold"
            >
              {{ filtrosActivosCount }}
            </span>
          </button>
        </div>
      </div>

      <!-- Fila Inferior: Pestañas rápidas + Contador -->
      <div class="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between gap-3 overflow-x-auto no-scrollbar">
        <div class="flex items-center gap-1.5 min-w-max">
          <!-- Todos en Auditoría -->
          <button 
            type="button" 
            @click="filtroTab = 'todos'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            :class="filtroTab === 'todos' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span>Todos en Auditoría</span>
            <span 
              class="px-1.5 py-0.5 rounded font-mono text-[10px] font-semibold"
              :class="filtroTab === 'todos' ? 'bg-amber-600 text-white' : 'bg-amber-100 text-amber-800'"
            >
              {{ ticketsAuditoria.length }}
            </span>
          </button>

          <!-- Con Evidencias -->
          <button 
            type="button" 
            @click="filtroTab = 'fotos'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            :class="filtroTab === 'fotos' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <Camera class="w-3.5 h-3.5 text-emerald-600" />
            <span>Con Evidencias</span>
          </button>

          <!-- Sin Evidencias -->
          <button 
            type="button" 
            @click="filtroTab = 'sin_fotos'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            :class="filtroTab === 'sin_fotos' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            <span>Sin Evidencias</span>
          </button>

          <!-- Alta Bonificación -->
          <button 
            type="button" 
            @click="filtroTab = 'alta_bonif'"
            class="px-3 py-1 rounded-lg text-xs font-medium flex items-center gap-2 transition-colors cursor-pointer"
            :class="filtroTab === 'alta_bonif' ? 'bg-slate-900 text-white font-semibold' : 'text-slate-600 hover:bg-slate-100'"
          >
            <Award class="w-3.5 h-3.5 text-amber-700" />
            <span>Alta Bonificación (+1 pt)</span>
          </button>
        </div>

        <div class="flex items-center gap-3 shrink-0">
          <span class="text-xs text-slate-500 font-mono">
            Mostrando <strong class="text-slate-800 font-bold">{{ ticketsFiltrados.length }}</strong> de {{ ticketsAuditoria.length }} tickets
          </span>
          <button 
            v-if="busqueda || filtroZona || filtroFoto !== 'todas' || filtroTab !== 'todos'"
            @click="resetearFiltros"
            type="button" 
            class="text-xs text-sky-700 hover:text-slate-900 font-semibold underline underline-offset-2 cursor-pointer"
          >
            Restablecer
          </button>
        </div>
      </div>
    </section>

    <!-- WORKSPACE: REJILLA CANÓNICA DE 3 COLUMNAS -->
    <div v-if="cargando" class="text-center py-12 text-slate-400 font-mono text-xs">
      <RotateCw class="w-6 h-6 animate-spin mx-auto mb-2 text-amber-600" />
      <span>Cargando bandeja de auditoría...</span>
    </div>

    <div v-else-if="ticketsFiltrados.length === 0" class="text-center py-12 px-6 bg-white rounded-2xl border border-dashed border-slate-200 text-slate-500">
      <div class="mb-3">
        <CheckCircle2 class="w-10 h-10 text-emerald-500 mx-auto" />
      </div>
      <strong class="text-slate-800 text-base block font-bold">Bandeja al día</strong>
      <p class="text-xs text-slate-400 mt-1">No hay tickets pendientes de auditoría o revisión técnica en este momento.</p>
    </div>

    <!-- Rejilla Responsive 3 Columnas + Inspector de Evidencias -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 mb-3">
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
          class="w-full py-1.5 px-3 rounded-xl bg-slate-50 hover:bg-sky-50 border border-slate-200 hover:border-sky-300 text-slate-700 hover:text-sky-800 text-[11px] font-mono font-semibold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
        >
          <Camera class="w-3.5 h-3.5 text-sky-600" />
          <span>Ver detalle / Evidencias</span>
        </button>
      </div>
    </div>

    <!-- CAJÓN LATERAL DE FILTROS (DRAWER) -->
    <div 
      v-if="drawerFiltrosAbierto" 
      class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 transition-opacity"
      @click="drawerFiltrosAbierto = false"
    ></div>

    <aside 
      class="fixed right-0 top-0 h-screen w-80 sm:w-96 bg-white shadow-2xl z-50 border-l border-slate-200 flex flex-col justify-between select-none transition-transform duration-300"
      :class="drawerFiltrosAbierto ? 'translate-x-0' : 'translate-x-full'"
    >
      <div class="p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
        <div>
          <div class="flex items-center gap-2">
            <SlidersHorizontal class="w-5 h-5 text-amber-700" />
            <h2 class="text-base font-bold text-slate-900 tracking-tight">Filtros de Auditoría</h2>
          </div>
          <p class="text-xs text-slate-400 mt-0.5">Control de calidad y certificación por zonas</p>
        </div>
        <button 
          @click="drawerFiltrosAbierto = false"
          type="button" 
          class="w-7 h-7 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 flex items-center justify-center cursor-pointer transition-colors"
        >
          <X class="w-4 h-4" />
        </button>
      </div>

      <div class="flex-1 overflow-y-auto p-5 space-y-5">
        <!-- Zonas Operativas -->
        <div class="space-y-2">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Zona Operativa</span>
            <span class="text-[11px] text-amber-800 font-semibold font-mono">{{ filtroZona || 'Todas' }}</span>
          </div>
          <div class="grid grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
            <button 
              type="button"
              @click="filtroZona = ''"
              class="col-span-2 w-full px-3 py-2 rounded-xl text-xs font-medium border flex items-center gap-2 transition-all cursor-pointer"
              :class="!filtroZona ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
            >
              <Globe class="w-4 h-4 text-amber-700" />
              <span class="flex-1 text-left">Todas las zonas</span>
            </button>
            <button 
              v-for="z in zonasDisponibles"
              :key="z"
              type="button"
              @click="filtroZona = z"
              class="w-full px-2.5 py-1.5 rounded-xl text-xs font-medium border flex items-center gap-1.5 transition-all cursor-pointer truncate"
              :class="filtroZona === z ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
            >
              <MapPin class="w-3.5 h-3.5 text-rose-500 shrink-0" />
              <span class="truncate text-left">{{ z }}</span>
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
              class="px-3 py-2 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer"
              :class="filtroFoto === 'todas' ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
            >
              Cualquiera
            </button>
            <button 
              type="button"
              @click="filtroFoto = 'con_fotos'"
              class="px-3 py-2 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer"
              :class="filtroFoto === 'con_fotos' ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
            >
              Con Fotos
            </button>
            <button 
              type="button"
              @click="filtroFoto = 'sin_fotos'"
              class="col-span-2 px-3 py-2 rounded-xl text-xs font-medium border text-center transition-all cursor-pointer"
              :class="filtroFoto === 'sin_fotos' ? 'bg-amber-50 text-amber-800 border-amber-300 font-bold' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'"
            >
              Sin Evidencias
            </button>
          </div>
        </div>
      </div>

      <div class="p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-between gap-3">
        <button 
          @click="drawerFiltrosAbierto = false"
          type="button" 
          class="h-10 px-4 rounded-xl border border-slate-200 bg-white text-slate-700 text-xs font-medium cursor-pointer hover:bg-slate-50"
        >
          Cancelar
        </button>
        <button 
          @click="drawerFiltrosAbierto = false"
          type="button" 
          class="h-10 flex-1 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm flex items-center justify-center gap-2 cursor-pointer transition-all"
        >
          <span>Aplicar Filtros</span>
          <span class="font-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-800 text-slate-200">
            {{ ticketsFiltrados.length }}
          </span>
        </button>
      </div>
    </aside>

    <!-- MODAL BENTO: APROBACIÓN MASIVA POR LOTE -->
    <div 
      v-if="abrirModalLote" 
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 z-[9999]"
      @click.self="abrirModalLote = false"
    >
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <!-- Topbar Boutique -->
        <div class="flex items-center justify-between p-3.5 px-4 sm:px-5 bg-white border-b border-slate-200">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-xl bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-center shadow-2xs">
              <CheckCircle2 class="w-5 h-5 text-amber-700" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-slate-900 leading-tight">Aprobación Masiva por Lote</h3>
              <p class="text-[11px] font-mono text-slate-500 leading-tight">
                {{ seleccionados.size }} orden(es) para certificación
              </p>
            </div>
          </div>
          <button 
            type="button" 
            @click="abrirModalLote = false"
            class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Body -->
        <div class="p-4 sm:p-5 flex flex-col gap-3.5 bg-slate-50/50">
          <div class="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 text-xs flex items-start gap-2 leading-relaxed">
            <CheckCircle class="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <div>
              <strong>Liquidación Automática de Puntos:</strong> Cada orden liquidará los puntos correspondientes a su baremo oficial y pasará al estado <span class="font-mono font-bold">Cerrado</span>.
            </div>
          </div>

          <div>
            <label class="text-[11px] font-bold text-slate-700 uppercase tracking-wider block mb-1">
              Nota de Calidad Institucional (Opcional)
            </label>
            <textarea 
              v-model="feedbackLote"
              class="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:bg-white focus:ring-2 focus:ring-sky-200 focus:border-sky-600 outline-none" 
              placeholder="Aprobación masiva certificada por Jefatura de Soporte..." 
              rows="3"
            ></textarea>
          </div>
        </div>

        <!-- Footer Actions -->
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

    <!-- DRAWER LATERAL INSPECTOR DE DETALLE & EVIDENCIAS -->
    <Teleport to="body">
      <div
        v-if="inspectorTicket"
        class="fixed inset-0 z-[9520] bg-slate-900/50 backdrop-blur-xs flex justify-end"
        @click.self="cerrarInspector"
      >
        <aside class="w-full max-w-xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden font-mono text-xs">
          <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <div class="min-w-0">
              <div class="flex items-center gap-2">
                <span class="font-bold text-sm text-slate-900">{{ inspectorTicket.numero_ticket }}</span>
                <span class="px-2 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                  ⭐ {{ inspectorTicket.puntos ?? 0 }} pts
                </span>
              </div>
              <p class="text-[11px] text-slate-500 truncate mt-0.5">{{ inspectorTicket.cliente_nombre }} · {{ inspectorTicket.actividad }}</p>
            </div>
            <button
              type="button"
              @click="cerrarInspector"
              class="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center cursor-pointer"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <div class="flex-1 overflow-y-auto p-5 space-y-4">
            <div v-if="cargandoInspector" class="py-8 text-center text-slate-500">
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
              <div class="grid grid-cols-2 gap-2.5">
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span class="text-[9px] uppercase font-bold text-slate-400 block">Técnico / Cuadrilla</span>
                  <span class="font-bold text-slate-900">{{ inspectorDetalle?.ticket?.tecnico_nombre || inspectorTicket.tecnico_nombre || 'Sin asignar' }}</span>
                </div>
                <div class="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span class="text-[9px] uppercase font-bold text-slate-400 block">Zona / Servicio</span>
                  <span class="font-bold text-slate-900">{{ inspectorTicket.zona || 'Santander' }} · {{ inspectorTicket.tipo_servicio }}</span>
                </div>
              </div>

              <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
                <span class="text-[9px] uppercase font-bold text-slate-400 block">Descripción / Solución reportada</span>
                <p class="text-[11px] text-slate-700 leading-relaxed">
                  {{ inspectorDetalle?.ticket?.solucion || inspectorDetalle?.ticket?.descripcion || inspectorTicket.motivo_falla || 'Sin descripción registrada.' }}
                </p>
              </div>

              <div class="space-y-2">
                <span class="text-[10px] uppercase font-bold text-slate-700 block">Evidencias Adjuntas</span>
                <EvidenceGallery
                  :evidencias="inspectorEvidencias"
                  empty-text="Esta orden no registra evidencias adjuntas."
                />
              </div>

              <div class="space-y-2">
                <span class="text-[10px] uppercase font-bold text-slate-700 block">
                  Trazabilidad del Ticket ({{ inspectorDetalle?.asignaciones?.length || 0 }})
                </span>
                <div
                  v-if="!inspectorDetalle?.asignaciones?.length"
                  class="p-3 rounded-xl border border-dashed border-slate-200 text-slate-400 text-[11px]"
                >
                  Sin eventos de despacho registrados.
                </div>
                <div
                  v-for="(ev, idx) in (inspectorDetalle?.asignaciones || [])"
                  :key="ev.asignacion_id || idx"
                  class="p-2.5 rounded-xl border border-slate-200 bg-white space-y-1"
                >
                  <div class="flex items-center justify-between gap-2">
                    <span
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                      :class="obtenerBadgeEvento(ev.evento).clases"
                    >
                      {{ obtenerBadgeEvento(ev.evento).etiqueta }}
                    </span>
                    <span class="text-[10px] text-slate-400">{{ String(ev.fecha_registro || '').replace('T', ' ').slice(0, 16) }}</span>
                  </div>
                  <p v-if="ev.observacion" class="text-[11px] text-slate-600">{{ ev.observacion }}</p>
                </div>
              </div>
            </template>
          </div>

          <div class="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <button
              type="button"
              @click="cerrarInspector"
              class="px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-slate-600 font-semibold cursor-pointer"
            >
              Cerrar
            </button>
            <div class="flex items-center gap-2">
              <button
                v-if="authStore.can('rechazarAuditoria')"
                type="button"
                @click="abrirModalAuditoria(inspectorTicket, 'rechazar')"
                class="px-3.5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold cursor-pointer"
              >
                Rechazar
              </button>
              <button
                v-if="authStore.can('aprobarAuditoria')"
                type="button"
                @click="abrirModalAuditoria(inspectorTicket, 'aprobar')"
                class="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold cursor-pointer"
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
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden font-mono text-xs">
          <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
            <div>
              <h3 class="text-sm font-bold text-slate-900">
                {{ modalAuditoria.modo === 'aprobar' ? 'Aprobar & Liquidar Orden' : 'Rechazar / Devolver Orden' }}
              </h3>
              <p class="text-[11px] text-slate-500">
                {{ modalAuditoria.ticket.numero_ticket }} · {{ modalAuditoria.ticket.cliente_nombre }}
              </p>
            </div>
            <button
              type="button"
              @click="cerrarModalAuditoria"
              class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
            >
              <X class="w-4 h-4" />
            </button>
          </div>

          <form @submit.prevent="confirmarModalAuditoria" class="p-5 space-y-4">
            <div class="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-1 text-[11px]">
              <div><span class="text-slate-400">Actividad:</span> <strong class="text-slate-800">{{ modalAuditoria.ticket.actividad }}</strong></div>
              <div><span class="text-slate-400">Cuadrilla:</span> <strong class="text-slate-800">{{ modalAuditoria.ticket.tecnico_nombre || 'Sin asignar' }}</strong></div>
              <div><span class="text-slate-400">Baremo base:</span> <strong class="text-emerald-700">{{ modalAuditoria.baremoBase }} pts</strong></div>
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
                  class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-emerald-600 outline-none disabled:opacity-70"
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
                  class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer"
                  :class="modalAuditoria.tipoRechazo === 'DOCUMENTAL' ? 'border-sky-400 bg-sky-50/60' : 'border-slate-200'"
                >
                  <input type="radio" value="DOCUMENTAL" v-model="modalAuditoria.tipoRechazo" class="mt-0.5" />
                  <div>
                    <span class="font-bold text-slate-900 block">DOCUMENTAL → Revisor Soporte</span>
                    <span class="text-[10px] text-slate-500">Faltan o corregir fotos/evidencias. El técnico no necesita volver a campo.</span>
                  </div>
                </label>
                <label
                  class="flex items-start gap-2.5 p-3 rounded-xl border cursor-pointer"
                  :class="modalAuditoria.tipoRechazo === 'TERRENO' ? 'border-rose-400 bg-rose-50/60' : 'border-slate-200'"
                >
                  <input type="radio" value="TERRENO" v-model="modalAuditoria.tipoRechazo" class="mt-0.5" />
                  <div>
                    <span class="font-bold text-slate-900 block">TERRENO → Pendiente de Reprogramación</span>
                    <span class="text-[10px] text-slate-500">Actividad incompleta o falla técnica en campo. Requiere nueva visita.</span>
                  </div>
                </label>
              </div>

              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Motivo obligatorio del rechazo *</label>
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
import { ref, computed, onMounted } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import { formatearEstadoLegible } from '@/utils/ticketDisplay'
import { obtenerBadgeEvento, extraerListaEvidencias } from '@/utils/eventDisplay'
import type { Ticket } from '@/types'
import { useNavigationStore } from '@/stores/navigation'
import TicketCard from '@/components/tickets/TicketCard.vue'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import EvidenceGallery from '@/components/modals/EvidenceGallery.vue'
import { 
  CheckCircle2, 
  CheckCircle, 
  Download, 
  RotateCw, 
  Zap, 
  Search, 
  X, 
  SlidersHorizontal, 
  Camera, 
  Award, 
  Globe, 
  MapPin 
} from 'lucide-vue-next'

const navStore = useNavigationStore()
const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()

const cargando = ref(false)
const tickets = ref<Ticket[]>(teleopsStore.queryTickets())
const seleccionados = ref<Set<string>>(new Set())
const busqueda = ref('')
const orden = ref('sla')
const filtroTab = ref<'todos' | 'fotos' | 'sin_fotos' | 'alta_bonif'>('todos')
const filtroFoto = ref<'todas' | 'con_fotos' | 'sin_fotos'>('todas')
const filtroZona = ref('')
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

const inspectorEvidencias = computed(() => {
  const urls: string[] = []
  if (inspectorDetalle.value?.ticket?.evidencias_url) {
    urls.push(...extraerListaEvidencias(inspectorDetalle.value.ticket.evidencias_url).map(i => i.url))
  }
  if (inspectorTicket.value?.evidencias_urls) {
    urls.push(...extraerListaEvidencias(inspectorTicket.value.evidencias_urls).map(i => i.url))
  }
  for (const a of inspectorDetalle.value?.asignaciones || []) {
    if (a?.evidencias_url) {
      urls.push(...extraerListaEvidencias(a.evidencias_url).map(i => i.url))
    }
  }
  return urls
})

// Modal estructurado de Aprobación / Rechazo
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

onMounted(() => {
  cargarTickets()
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

// Filtro estricto para tickets en Auditoría (según regla de negocio canonical)
const ticketsAuditoria = computed(() => {
  return tickets.value.filter(t => {
    const est = (t.estado || '').toUpperCase()
    return est === 'AUDITAR' || est === 'AUDITORÍA'
  })
})

const zonasDisponibles = computed(() => {
  const set = new Set<string>()
  ticketsAuditoria.value.forEach(t => {
    if (t.zona) set.add(t.zona)
  })
  return Array.from(set).sort()
})

const filtrosActivosCount = computed(() => {
  let c = 0
  if (filtroZona.value) c++
  if (filtroFoto.value !== 'todas') c++
  if (filtroTab.value !== 'todos') c++
  return c
})

const todosSeleccionados = computed(() => {
  return ticketsAuditoria.value.length > 0 && seleccionados.value.size === ticketsAuditoria.value.length
})

const ticketsFiltrados = computed(() => {
  const q = busqueda.value.trim().toLowerCase()
  const z = filtroZona.value.trim()

  return ticketsAuditoria.value.filter(t => {
    // 1. Buscador amplio
    if (q) {
      const matchId = (t.numero_ticket || '').toLowerCase().includes(q)
      const matchEntidad = (t.cliente_nombre || '').toLowerCase().includes(q)
      const matchAct = (t.actividad || '').toLowerCase().includes(q)
      const matchTec = (t.tecnico_nombre || '').toLowerCase().includes(q)
      if (!matchId && !matchEntidad && !matchAct && !matchTec) return false
    }

    // 2. Zona
    if (z && t.zona !== z) return false

    // 3. Pestaña rápida
    const hasFotos = !!(t.evidencias_urls && t.evidencias_urls.length > 0)
    if (filtroTab.value === 'fotos' && !hasFotos) return false
    if (filtroTab.value === 'sin_fotos' && hasFotos) return false
    if (filtroTab.value === 'alta_bonif' && (t.puntos || 0) < 1.0) return false

    // 4. Filtro por foto del drawer
    if (filtroFoto.value === 'con_fotos' && !hasFotos) return false
    if (filtroFoto.value === 'sin_fotos' && hasFotos) return false

    return true
  }).sort((a, b) => {
    if (orden.value === 'puntos') return (b.puntos || 0) - (a.puntos || 0)
    if (orden.value === 'recientes') return String(b.fecha_creacion || '').localeCompare(String(a.fecha_creacion || ''))
    if (orden.value === 'antiguos') return String(a.fecha_creacion || '').localeCompare(String(b.fecha_creacion || ''))
    // sla / natural
    return (b.sla_dias || 0) - (a.sla_dias || 0)
  })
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
    ticketsAuditoria.value.forEach(t => seleccionados.value.add(t.ticket_id))
  } else {
    seleccionados.value.clear()
  }
}

function resetearFiltros() {
  busqueda.value = ''
  filtroZona.value = ''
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

function cerrarInspector() {
  inspectorTicket.value = null
  inspectorDetalle.value = null
  errorInspector.value = ''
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
  const base = Number(t.puntos ?? 0)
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
      const pts = Number.isFinite(modalAuditoria.value.puntos) ? modalAuditoria.value.puntos : t.puntos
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
  try {
    for (const id of ids) {
      const t = tickets.value.find(item => item.ticket_id === id)
      const prevEstado = t ? t.estado : 'Auditar'
      if (t) t.estado = 'Cerrado'
      seleccionados.value.delete(id)
      await teleopsStore.optimisticMutate({
        fn: () => api.aprobarTicket(id, {
          puntos: t?.puntos,
          feedback: feedbackLote.value.trim() || undefined
        }),
        ticketId: id,
        patch: { estado: 'Cerrado' },
        onRollback: () => { if (t) t.estado = prevEstado }
      })
    }
    teleopsStore.invalidateAfterMutation('tickets')
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `${ids.length} orden(es) aprobadas en lote.` } }))
    abrirModalLote.value = false
    feedbackLote.value = ''
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error aprobando lote.' } }))
  } finally {
    procesandoLote.value = false
  }
}

function exportarCSV() {
  if (!ticketsAuditoria.value.length) return
  const headers = ['ID Ticket', 'Tipo', 'Entidad', 'Actividad', 'Zona', 'Técnicos', 'Fecha Cierre']
  const rows = ticketsAuditoria.value.map(t => [
    t.numero_ticket,
    t.tipo_servicio,
    `"${t.cliente_nombre}"`,
    `"${t.actividad}"`,
    t.zona,
    `"${t.tecnico_nombre || ''}"`,
    t.fecha_creacion
  ])
  const csvContent = 'data:text/csv;charset=utf-8,' + [headers.join(','), ...rows.map(e => e.join(','))].join('\n')
  const encodedUri = encodeURI(csvContent)
  const link = document.createElement('a')
  link.setAttribute('href', encodedUri)
  link.setAttribute('download', `Bitacora_Auditoria_OCATICS_${new Date().toISOString().slice(0, 10)}.csv`)
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
}
</script>
