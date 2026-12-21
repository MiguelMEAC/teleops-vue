<template>
  <div class="flex flex-col w-full pb-8 text-slate-800">
    <!-- 1. HEADER OPERATIVO -->
    <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1 mb-2.5">
      <div>
        <h1 class="text-xl md:text-2xl font-bold text-slate-900 tracking-tight leading-tight font-['Space_Grotesk',sans-serif]">
          Programación &amp; Agenda
        </h1>
      </div>

      <!-- Acciones de Cabecera -->
      <div class="flex items-center gap-2.5 flex-wrap">
        <!-- Botón Bitácora en Vivo -->
        <button 
          @click="mostrarBitacora = true"
          type="button"
          class="h-9 px-3 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
          title="Ver bitácora de interacciones de despacho en vivo"
        >
          <span class="material-symbols-outlined text-[16px] text-sky-700">history</span>
          <span class="hidden md:inline">Bitácora en Vivo</span>
        </button>

        <!-- Botón de Recarga -->
        <button 
          @click="cargarDatos"
          type="button"
          class="h-9 px-3 bg-white hover:bg-slate-50 text-blue-700 border border-slate-200/90 rounded-xl text-xs font-semibold flex items-center gap-1.5 shadow-2xs transition-all cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]" :class="{ 'animate-spin': cargando }">refresh</span>
          <span class="hidden md:inline">Actualizar</span>
        </button>
      </div>
    </header>

    <!-- 2. KPI BENTO BAR INTERACTIVA (5 MÉTRICAS DE DESPACHO COMPACTAS) -->
    <section class="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5 sm:gap-3 mb-3">
      <!-- KPI 1: Capacidad Cuadrillas -->
      <div class="p-2.5 sm:p-3 bg-white border border-slate-200/80 rounded-2xl shadow-2xs flex flex-col justify-between">
        <div class="flex items-center justify-between">
          <span class="font-mono text-[10px] uppercase tracking-wider text-slate-400 font-bold">Cuadrillas Campo</span>
          <HardHat class="w-4 h-4 text-slate-400" />
        </div>
        <div class="flex items-baseline gap-1.5 mt-1.5">
          <span class="text-xl sm:text-2xl font-bold text-slate-900 font-mono">{{ capacidadPct }}%</span>
          <span class="font-mono text-[10px] sm:text-[11px] text-blue-700 font-semibold">{{ cuadrillasAsignadas }} / 14 asignadas</span>
        </div>
        <div class="w-full bg-slate-100 rounded-full h-1.5 mt-2 overflow-hidden">
          <div class="bg-[#0B132B] h-1.5 rounded-full transition-all duration-500" :style="{ width: capacidadPct + '%' }"></div>
        </div>
      </div>

      <!-- KPI 2: Por Despachar (Clicable) -->
      <div 
        @click="filtroTab = 'pendientes'"
        class="p-2.5 sm:p-3 bg-white hover:bg-amber-50/40 border border-slate-200/80 hover:border-amber-300 rounded-2xl shadow-2xs flex flex-col justify-between cursor-pointer transition-all group"
        title="Clic para filtrar órdenes por despachar"
      >
        <div class="flex items-center justify-between">
          <span class="font-mono text-[10px] uppercase tracking-wider text-amber-700 font-bold">Por Despachar</span>
          <Clock class="w-4 h-4 text-amber-500 group-hover:scale-110 transition-transform" />
        </div>
        <div class="flex items-baseline gap-1.5 mt-1.5">
          <span class="text-xl sm:text-2xl font-bold text-amber-700 font-mono">{{ kpiPorDespachar }}</span>
          <span class="font-mono text-[9px] sm:text-[10px] font-semibold text-amber-800 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200">
            Pendientes
          </span>
        </div>
        <div class="text-[10px] sm:text-[11px] text-slate-400 mt-1.5 flex items-center justify-between">
          <span>Sin técnico asignado</span>
          <span class="text-amber-600 font-bold text-xs opacity-0 group-hover:opacity-100 transition-opacity">Ver →</span>
        </div>
      </div>

      <!-- KPI 3: Programadas / En Ruta (Clicable) -->
      <div 
        @click="filtroTab = 'programadas'"
        class="p-2.5 sm:p-3 bg-white hover:bg-blue-50/40 border border-slate-200/80 hover:border-blue-300 rounded-2xl shadow-2xs flex flex-col justify-between cursor-pointer transition-all group"
        title="Clic para filtrar órdenes programadas"
      >
        <div class="flex items-center justify-between">
          <span class="font-mono text-[10px] uppercase tracking-wider text-blue-700 font-bold">Programadas</span>
          <Truck class="w-4 h-4 text-blue-500 group-hover:scale-110 transition-transform" />
        </div>
        <div class="flex items-baseline gap-1.5 mt-1.5">
          <span class="text-xl sm:text-2xl font-bold text-blue-700 font-mono">{{ kpiProgramadas }}</span>
          <span class="font-mono text-[9px] sm:text-[10px] font-semibold text-blue-800 bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">
            En ruta
          </span>
        </div>
        <div class="text-[10px] sm:text-[11px] text-slate-400 mt-1.5 flex items-center justify-between">
          <span>Con cuadrilla en campo</span>
          <span class="text-sky-700 font-bold text-xs opacity-0 group-hover:opacity-100 transition-opacity">Ver →</span>
        </div>
      </div>

      <!-- KPI 4: Con Novedad (Clicable) -->
      <div 
        @click="filtroTab = 'novedades'"
        class="p-2.5 sm:p-3 bg-white hover:bg-rose-50/40 border border-slate-200/80 hover:border-rose-300 rounded-2xl shadow-2xs flex flex-col justify-between cursor-pointer transition-all group"
        title="Clic para filtrar visitas por confirmar o con novedad"
      >
        <div class="flex items-center justify-between">
          <span class="font-mono text-[10px] uppercase tracking-wider text-rose-700 font-bold">Por Confirmar</span>
          <PhoneCall class="w-4 h-4 text-rose-500 group-hover:scale-110 transition-transform" />
        </div>
        <div class="flex items-baseline gap-1.5 mt-1.5">
          <span class="text-xl sm:text-2xl font-bold text-rose-700 font-mono">{{ kpiPorConfirmar }}</span>
          <span class="font-mono text-[9px] sm:text-[10px] font-semibold text-rose-800 bg-rose-50 px-1.5 py-0.5 rounded border border-rose-200">
            Llamada / Novedad
          </span>
        </div>
        <div class="text-[10px] sm:text-[11px] text-slate-400 mt-1.5 flex items-center justify-between">
          <span>Requiere reconfirmar</span>
          <span class="text-rose-600 font-bold text-xs opacity-0 group-hover:opacity-100 transition-opacity">Ver →</span>
        </div>
      </div>

      <!-- KPI 5: Atendidas & Cerradas (Clicable) -->
      <div 
        @click="filtroTab = 'completadas'"
        class="col-span-2 sm:col-span-1 p-2.5 sm:p-3 bg-white hover:bg-emerald-50/40 border border-slate-200/80 hover:border-emerald-300 rounded-2xl shadow-2xs flex flex-col justify-between cursor-pointer transition-all group"
        title="Clic para ver órdenes gestionadas y cerradas"
      >
        <div class="flex items-center justify-between">
          <span class="font-mono text-[10px] uppercase tracking-wider text-emerald-700 font-bold">Atendidas / Cerradas</span>
          <CheckCircle2 class="w-4 h-4 text-emerald-500 group-hover:scale-110 transition-transform" />
        </div>
        <div class="flex items-baseline gap-1.5 mt-1.5">
          <span class="text-xl sm:text-2xl font-bold text-emerald-700 font-mono">{{ kpiAtendidasCerradas }}</span>
          <span class="font-mono text-[9px] sm:text-[10px] font-semibold text-emerald-800 bg-emerald-50 px-1.5 py-0.5 rounded border border-emerald-200">
            Completadas
          </span>
        </div>
        <div class="text-[10px] sm:text-[11px] text-slate-400 mt-1.5 flex items-center justify-between">
          <span>Labor técnica culminada</span>
          <span class="text-emerald-600 font-bold text-xs opacity-0 group-hover:opacity-100 transition-opacity">Ver →</span>
        </div>
      </div>
    </section>

    <!-- 3. BARRA MULTI-FILTRO BOUTIQUE & BÚSQUEDA PRO (TELEOPS ENTERPRISE) -->
    <div class="w-full bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] p-3.5 sm:p-4 mb-4">
      <!-- Fila Superior: Buscador amplio + Ordenar + Botón Filtros Minimalista -->
      <div class="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3 sm:gap-4">
        <!-- Buscador Predictivo en Vivo con ⌘K -->
        <div class="relative flex-1 group">
          <Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-sky-700 transition-colors pointer-events-none" />
          <input 
            v-model="busqueda"
            type="text" 
            class="w-full h-11 pl-11 pr-20 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-sky-700 focus:ring-2 focus:ring-sky-100 transition-all outline-none" 
            placeholder="Buscar por abonado, ID ticket, municipio, actividad, cuadrilla..."
          />
          <div class="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
            <button 
              v-if="busqueda"
              @click="busqueda = ''"
              type="button" 
              class="text-slate-400 hover:text-slate-600 w-5 h-5 rounded-full hover:bg-slate-200/60 flex items-center justify-center text-xs cursor-pointer font-bold transition-colors" 
              title="Borrar búsqueda"
            >
              <X class="w-3.5 h-3.5" />
            </button>
            <kbd class="max-sm:hidden inline-block px-1.5 py-0.5 rounded-md bg-white border border-slate-200 text-slate-400 font-mono text-[10px] shadow-xs pointer-events-none">
              ⌘K
            </kbd>
          </div>
        </div>

        <!-- Acciones Derecha: Ordenar y Disparador de Filtros Minimalista -->
        <div class="flex items-center gap-2.5 shrink-0 justify-between sm:justify-end">
          <!-- Dropdown Ordenar -->
          <div class="relative">
            <select 
              v-model="orden"
              class="h-11 px-3 sm:px-4 rounded-xl bg-slate-50 hover:bg-slate-100/80 border border-slate-200/70 text-slate-700 text-xs font-medium transition-all cursor-pointer outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-500"
            >
              <option value="hora">Ordenar por: Hora de Visita</option>
              <option value="prio">Ordenar por: Mayor Prioridad</option>
              <option value="zona">Ordenar por: Municipio / Zona</option>
              <option value="recientes">Ordenar por: Recientes</option>
            </select>
          </div>

          <!-- Botón Filtros Minimalista con Badge Circular -->
          <button 
            type="button" 
            @click="mostrarDrawerFiltros = true"
            class="h-11 px-4 sm:px-4.5 rounded-xl bg-[#0B132B] hover:bg-[#1b284f] text-white text-xs font-medium flex items-center gap-2.5 transition-all shadow-sm active:scale-[0.98] cursor-pointer"
          >
            <span class="material-symbols-outlined text-[17px] text-slate-200">tune</span>
            <span class="tracking-tight font-medium">Filtros</span>
            <span 
              v-if="filtrosActivosCount > 0"
              class="min-w-[20px] h-5 px-1.5 rounded-full bg-blue-500 text-white font-data-mono text-[11px] flex items-center justify-center font-semibold"
            >
              {{ filtrosActivosCount }}
            </span>
          </button>
        </div>
      </div>

      <!-- Fila Inferior: Pestañas horizontales sobrias tipo e-commerce curado + Contador -->
      <div class="mt-3.5 pt-3 border-t border-slate-100 flex items-center justify-between gap-2 overflow-x-auto no-scrollbar pb-1">
        <div class="flex items-center gap-1 shrink-0">
          <!-- Activas 5 -->
          <button 
            type="button" 
            @click="filtroTab = 'todas'"
            class="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroTab === 'todas' ? 'bg-slate-900 text-white shadow-xs font-bold' : 'text-slate-600 hover:text-slate-900 font-medium'"
          >
            <span>Activas</span>
            <span 
              class="px-1.5 py-0.2 rounded font-mono text-[10px] font-semibold"
              :class="filtroTab === 'todas' ? 'bg-slate-800 text-white' : 'bg-slate-100 text-slate-700'"
            >
              {{ totalActivasCount }}
            </span>
          </button>

          <!-- Por Despachar -->
          <button 
            type="button" 
            @click="filtroTab = 'pendientes'"
            class="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroTab === 'pendientes' ? 'bg-amber-100/80 text-amber-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            <span>Por Despachar</span>
          </button>

          <!-- Programadas -->
          <button 
            type="button" 
            @click="filtroTab = 'programadas'"
            class="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroTab === 'programadas' ? 'bg-blue-100/80 text-blue-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
            <span>Programadas</span>
          </button>

          <!-- Con Novedad -->
          <button 
            type="button" 
            @click="filtroTab = 'novedades'"
            class="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroTab === 'novedades' ? 'bg-rose-100/80 text-rose-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
            <span>Con Novedad</span>
          </button>

          <!-- Atendidas -->
          <button 
            type="button" 
            @click="filtroTab = 'atendidas'"
            class="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroTab === 'atendidas' ? 'bg-sky-100 text-sky-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-sky-600"></span>
            <span>Atendidas</span>
          </button>

          <!-- Cerradas 9 -->
          <button 
            type="button" 
            @click="filtroTab = 'cerradas'"
            class="px-2.5 py-1 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
            :class="filtroTab === 'cerradas' ? 'bg-emerald-100 text-emerald-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900 font-medium'"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>Cerradas</span>
            <span class="px-1.5 py-0.2 rounded bg-emerald-100 text-emerald-800 font-mono text-[10px] font-semibold">
              {{ cerradasCount }}
            </span>
          </button>
        </div>

        <!-- Chips de Fecha Programada (Hoy, Mañana, Semana, Todas) -->
        <div class="flex items-center gap-1 pl-2 border-l border-slate-200/80 shrink-0">
          <CalendarIcon class="w-3.5 h-3.5 text-slate-400 mr-0.5" />
          <button 
            v-for="p in ['todas', 'hoy', 'manana', 'semana'] as const"
            :key="p"
            type="button" 
            @click="presetFecha = p"
            class="px-2 py-0.5 rounded-md text-[11px] font-medium transition-all cursor-pointer capitalize whitespace-nowrap"
            :class="presetFecha === p ? 'bg-slate-100 text-slate-800 font-semibold' : 'text-slate-500 hover:text-slate-800 hover:bg-slate-50'"
          >
            {{ p === 'manana' ? 'Mañana' : p }}
          </button>
        </div>

        <!-- Contador Dinámico y Botón Restablecer -->
        <div class="flex items-center gap-2.5 shrink-0 text-[11px] text-slate-500 whitespace-nowrap pl-2 border-l border-slate-200/80 ml-auto pr-2">
          <button 
            v-if="hayFiltrosActivos"
            @click="resetearFiltros"
            type="button" 
            class="text-xs text-rose-600 hover:text-rose-700 font-medium bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200 transition-colors cursor-pointer flex items-center gap-1"
          >
            <RotateCcw class="w-3 h-3" />
            <span>Restablecer</span>
          </button>
          <div>
            Mostrando <strong class="text-slate-700 font-semibold font-mono">{{ ticketsFiltrados.length }} de {{ totalMostrablesCount }}</strong> visitas
          </div>
        </div>
      </div>
    </div>

    <!-- 4. CONTENEDOR PRINCIPAL DINÁMICO (Grid de Tarjetas Bento) -->
    <div v-if="cargando" class="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <div class="w-7 h-7 border-2 border-sky-700 border-t-transparent rounded-full animate-spin mx-auto mb-3"></div>
      <p class="font-mono text-xs font-semibold text-slate-600">Cargando programación técnica en tiempo real...</p>
    </div>

    <div v-else-if="ticketsFiltrados.length === 0" class="p-12 text-center text-slate-400 bg-white rounded-2xl border border-slate-200/80 shadow-xs">
      <Inbox class="w-10 h-10 text-slate-300 mx-auto mb-2" />
      <p class="text-sm font-bold text-slate-700">No se encontraron órdenes con estos filtros</p>
      <p class="text-xs text-slate-400 mt-1">Pruebe limpiando el buscador o cambiando la zona seleccionada.</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 w-full items-stretch mb-3">
      <TicketCard
        v-for="t in ticketsFiltrados"
        :key="t.ticket_id"
        :ticket="t"
        contexto="programacion"
        @despachar="abrirAsignacion(t)"
        @reagendar="abrirAsignacion(t)"
        @abrir-smarthub="abrirSmartHub(t)"
        @abrir-frecuencias="nav.navegarA('frecuencias')"
      />
    </div>

    <!-- DRAWER LATERAL DE FILTROS PROGRAMACIÓN & CUADRILLAS -->
    <div 
      v-if="mostrarDrawerFiltros" 
      class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs z-50 transition-opacity"
      @click="mostrarDrawerFiltros = false"
    ></div>

    <aside 
      class="fixed right-0 top-0 h-screen w-full sm:w-96 bg-white shadow-2xl border-l border-slate-200 z-50 flex flex-col justify-between select-none transition-transform duration-300 overflow-y-auto"
      :class="mostrarDrawerFiltros ? 'translate-x-0' : 'translate-x-full'"
    >
      <!-- Header Drawer -->
      <div class="p-6 pb-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/60">
        <div>
          <div class="flex items-center gap-2">
            <SlidersHorizontal class="w-5 h-5 text-sky-700" />
            <h2 class="text-base sm:text-lg font-bold text-slate-900 tracking-tight">Filtros de Despacho</h2>
          </div>
          <p class="text-xs text-slate-400 mt-0.5">Segmentación de cuadrillas y zonas en tiempo real</p>
        </div>
        <div class="flex items-center gap-2">
          <button 
            type="button" 
            class="text-xs text-slate-400 hover:text-slate-900 font-medium underline underline-offset-4 transition-colors cursor-pointer" 
            @click="resetearFiltros"
          >
            Restablecer
          </button>
          <button 
            type="button" 
            class="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition-colors cursor-pointer" 
            @click="mostrarDrawerFiltros = false"
          >
            <X class="w-4 h-4" />
          </button>
        </div>
      </div>

      <!-- Contenido Drawer -->
      <div class="flex-1 overflow-y-auto p-6 space-y-6">
        <!-- ZONA & MUNICIPIO -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <MapPin class="w-4 h-4 text-slate-400" />
              Zona &amp; Municipio
            </span>
            <span class="text-[11px] text-sky-700 font-semibold font-mono">{{ filtroZona || 'Todas' }}</span>
          </div>
          <div class="grid grid-cols-2 gap-2 max-h-44 overflow-y-auto pr-1">
            <button 
              type="button" 
              class="col-span-2 w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border transition-all text-left cursor-pointer"
              :class="!filtroZona ? 'bg-blue-50/70 border-blue-200 text-blue-700 font-bold' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'"
              @click="filtroZona = ''"
            >
              <Compass class="w-4 h-4 text-sky-700" />
              <span>Todas las zonas ({{ zonasDisponibles.length }})</span>
            </button>
            <button 
              v-for="z in zonasDisponibles" 
              :key="z"
              type="button"
              class="w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border transition-all text-left cursor-pointer truncate"
              :class="filtroZona === z ? 'bg-blue-50/70 border-blue-200 text-blue-700 font-bold' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'"
              @click="filtroZona = z"
            >
              <MapPin class="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span class="truncate">{{ z }}</span>
            </button>
          </div>
        </div>

        <!-- CUADRILLA / TÉCNICO -->
        <div class="space-y-2.5">
          <div class="flex items-center justify-between">
            <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400 flex items-center gap-1.5">
              <Users class="w-4 h-4 text-slate-400" />
              Cuadrilla / Técnico Asignado
            </span>
            <span class="text-[11px] text-sky-700 font-semibold font-mono">{{ filtroTecnico || 'Todas' }}</span>
          </div>
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-48 overflow-y-auto pr-1">
            <button 
              type="button" 
              class="col-span-1 sm:col-span-2 w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border transition-all text-left cursor-pointer"
              :class="!filtroTecnico ? 'bg-blue-50/70 border-blue-200 text-blue-700 font-bold' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'"
              @click="filtroTecnico = ''"
            >
              <HardHat class="w-4 h-4 text-sky-700" />
              <span>Todas las cuadrillas ({{ tecnicosDisponibles.length }})</span>
            </button>
            <button 
              v-for="tc in tecnicosDisponibles" 
              :key="tc"
              type="button"
              class="w-full px-3 py-2 rounded-xl text-xs font-medium flex items-center gap-2 border transition-all text-left cursor-pointer truncate"
              :class="filtroTecnico === tc ? 'bg-blue-50/70 border-blue-200 text-blue-700 font-bold' : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700'"
              @click="filtroTecnico = tc"
            >
              <Wrench class="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span class="truncate">{{ tc }}</span>
            </button>
          </div>
        </div>
      </div>

      <!-- Footer Drawer -->
      <div class="p-5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-3">
        <button 
          type="button" 
          class="h-11 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-xs font-medium transition-colors cursor-pointer" 
          @click="mostrarDrawerFiltros = false"
        >
          Cancelar
        </button>
        <button 
          type="button" 
          class="h-11 flex-1 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shadow-sm transition-all flex items-center justify-center gap-2 active:scale-[0.99] cursor-pointer" 
          @click="mostrarDrawerFiltros = false"
        >
          <span>Aplicar Filtros</span>
          <span class="font-mono text-[11px] font-normal px-2 py-0.5 rounded-md bg-slate-800 text-slate-200">
            {{ ticketsFiltrados.length }} visitas
          </span>
        </button>
      </div>
    </aside>

    <!-- MODAL DE ASIGNACIÓN / PROGRAMACIÓN -->
    <ModalAsignar
      :visible="modalAsignarVisible"
      :ticket="ticketSeleccionado"
      @close="modalAsignarVisible = false"
      @asignado="onTicketAsignado"
    />

    <!-- MODAL SMARTHUB / DETALLES -->
    <SmartHubModal
      :visible="modalSmartHubVisible"
      :ticket="ticketSeleccionado"
      @close="modalSmartHubVisible = false"
      @actualizado="cargarDatos"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { useNavigationStore } from '@/stores/navigation'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import type { Ticket } from '@/types'
import TicketCard from '@/components/tickets/TicketCard.vue'
import ModalAsignar from '@/components/modals/ModalAsignar.vue'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import { 
  History, 
  RefreshCw, 
  HardHat, 
  Clock, 
  Truck, 
  PhoneCall, 
  CheckCircle2, 
  Search, 
  X, 
  SlidersHorizontal, 
  Calendar as CalendarIcon, 
  RotateCcw, 
  Inbox,
  MapPin,
  Compass,
  Users,
  Wrench
} from 'lucide-vue-next'

const nav = useNavigationStore()
const teleopsStore = useTeleOpsStore()
const tickets = ref<Ticket[]>(teleopsStore.queryTickets())
const cargando = ref(false)

const busqueda = ref('')
const filtroTab = ref<'todas' | 'pendientes' | 'programadas' | 'novedades' | 'atendidas' | 'cerradas' | 'completadas'>('todas')
const orden = ref<'hora' | 'prio' | 'zona' | 'recientes'>('hora')
const presetFecha = ref<'todas' | 'hoy' | 'manana' | 'semana'>('todas')
const filtroZona = ref('')
const filtroTecnico = ref('')

const mostrarDrawerFiltros = ref(false)
const mostrarBitacora = ref(false)

const modalAsignarVisible = ref(false)
const modalSmartHubVisible = ref(false)
const ticketSeleccionado = ref<Ticket | null>(null)

// Métricas Bento KPIs
const capacidadPct = computed(() => {
  const tecsActivos = new Set<string>()
  tickets.value.forEach(t => {
    if (t.tecnico_nombre && (t.estado === 'Programado' || t.estado === 'En Ruta')) {
      tecsActivos.add(t.tecnico_nombre)
    }
  })
  return Math.round((tecsActivos.size / 14) * 100)
})

const cuadrillasAsignadas = computed(() => {
  const tecsActivos = new Set<string>()
  tickets.value.forEach(t => {
    if (t.tecnico_nombre && (t.estado === 'Programado' || t.estado === 'En Ruta')) {
      tecsActivos.add(t.tecnico_nombre)
    }
  })
  return tecsActivos.size
})

const kpiPorDespachar = computed(() => {
  return tickets.value.filter(t => t.estado === 'Creado' || t.estado === 'Pendiente').length
})

const kpiProgramadas = computed(() => {
  return tickets.value.filter(t => t.estado === 'Programado' || t.estado === 'En Ruta').length
})

const kpiPorConfirmar = computed(() => {
  return tickets.value.filter(t => t.estado === 'Programado' && !t.fecha_programada).length
})

const kpiAtendidasCerradas = computed(() => {
  return tickets.value.filter(t => t.estado === 'Auditar' || t.estado === 'Cerrado').length
})

const totalActivasCount = computed(() => {
  return tickets.value.filter(t => t.estado !== 'Cerrado' && t.estado !== 'Cancelado').length
})

const cerradasCount = computed(() => {
  return tickets.value.filter(t => t.estado === 'Cerrado').length
})

const totalMostrablesCount = computed(() => {
  if (filtroTab.value === 'cerradas') return cerradasCount.value
  return totalActivasCount.value
})

const zonasDisponibles = computed(() => {
  const s = new Set<string>()
  tickets.value.forEach(t => { if (t.zona) s.add(t.zona) })
  return Array.from(s).sort()
})

const tecnicosDisponibles = computed(() => {
  const s = new Set<string>()
  tickets.value.forEach(t => { if (t.tecnico_nombre) s.add(t.tecnico_nombre) })
  return Array.from(s).sort()
})

const filtrosActivosCount = computed(() => {
  let c = 0
  if (filtroZona.value) c++
  if (filtroTecnico.value) c++
  if (presetFecha.value !== 'todas') c++
  return c
})

const hayFiltrosActivos = computed(() => {
  return !!(busqueda.value || filtroZona.value || filtroTecnico.value || presetFecha.value !== 'todas' || filtroTab.value !== 'todas')
})

function resetearFiltros() {
  busqueda.value = ''
  filtroTab.value = 'todas'
  orden.value = 'hora'
  presetFecha.value = 'todas'
  filtroZona.value = ''
  filtroTecnico.value = ''
}

// Filtro Reactivo de Tickets
const ticketsFiltrados = computed(() => {
  return tickets.value.filter(t => {
    // 1. Tab de Estado (soporta los 11 estados)
    if (filtroTab.value === 'pendientes') {
      if (!['Creado', 'Pendiente', 'PENDIENTE_REPROGRAMACION', 'POSPONER', 'EN_ESPERA'].includes(t.estado)) return false
    } else if (filtroTab.value === 'programadas') {
      if (t.estado !== 'Programado' && t.estado !== 'En Ruta') return false
    } else if (filtroTab.value === 'novedades') {
      if (t.estado !== 'Programado' || t.fecha_programada) return false
    } else if (filtroTab.value === 'atendidas') {
      if (!['Auditar', 'REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(t.estado)) return false
    } else if (filtroTab.value === 'cerradas') {
      if (t.estado !== 'Cerrado') return false
    } else if (filtroTab.value === 'completadas') {
      if (t.estado !== 'Auditar' && t.estado !== 'Cerrado') return false
    } else {
      // 'todas' (Activas por defecto): Excluir cerradas y canceladas
      if (t.estado === 'Cerrado' || t.estado === 'Cancelado') return false
    }

    // 2. Filtro Zona
    if (filtroZona.value && t.zona !== filtroZona.value) return false

    // 3. Filtro Técnico
    if (filtroTecnico.value && t.tecnico_nombre !== filtroTecnico.value) return false

    // 4. Búsqueda por texto
    if (busqueda.value) {
      const q = busqueda.value.toLowerCase()
      const match = (
        t.numero_ticket.toLowerCase().includes(q) ||
        t.cliente_nombre.toLowerCase().includes(q) ||
        t.actividad.toLowerCase().includes(q) ||
        (t.zona && t.zona.toLowerCase().includes(q)) ||
        (t.tecnico_nombre && t.tecnico_nombre.toLowerCase().includes(q))
      )
      if (!match) return false
    }

    return true
  }).sort((a, b) => {
    if (orden.value === 'hora') {
      const hA = (a.fecha_programada || '') + ' ' + (a.hora_programada || '')
      const hB = (b.fecha_programada || '') + ' ' + (b.hora_programada || '')
      if (hA && hB) return hA.localeCompare(hB)
      if (hA) return 1
      if (hB) return -1
      return 0
    }
    if (orden.value === 'prio') {
      const pMap: Record<string, number> = { 'Crítica': 1, 'Alta': 2, 'Media': 3, 'Baja': 4 }
      return (pMap[a.prioridad] || 99) - (pMap[b.prioridad] || 99)
    }
    if (orden.value === 'zona') {
      return (a.zona || '').localeCompare(b.zona || '')
    }
    return new Date(b.fecha_creacion).getTime() - new Date(a.fecha_creacion).getTime()
  })
})

function abrirAsignacion(t: Ticket) {
  ticketSeleccionado.value = t
  modalAsignarVisible.value = true
}

function abrirSmartHub(t: Ticket) {
  ticketSeleccionado.value = t
  modalSmartHubVisible.value = true
}

async function cargarDatos() {
  const cached = teleopsStore.queryTickets()
  if (cached.length > 0 && tickets.value.length === 0) {
    tickets.value = cached
  }
  cargando.value = tickets.value.length === 0
  try {
    const lista = await api.getTickets()
    tickets.value = lista
    teleopsStore.upsertTickets(lista, true)
  } catch (err) {
    console.error('Error cargando tickets de programación:', err)
  } finally {
    cargando.value = false
  }
}

function onTicketAsignado() {
  modalAsignarVisible.value = false
  cargarDatos()
}

onMounted(() => {
  cargarDatos()
})
</script>
