<template>
  <div>
    <!-- =====================================================================
         VISTA PRINCIPAL DE LA TORRE (MONITOR DE ESPECTRO 5 GHz + TARJETAS)
         ===================================================================== -->
    <div
      v-if="modoActual === 'monitor'"
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-[9000]"
      :class="espectroMaximizado ? 'p-0' : 'p-0 sm:p-4'"
      @click.self="$emit('cerrar')"
    >
      <div
        class="bg-white flex flex-col overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-150 relative border border-slate-200 shadow-2xl"
        :class="espectroMaximizado
          ? 'w-full h-full max-w-none max-h-none rounded-none border-none'
          : 'w-full sm:max-w-6xl h-full sm:h-auto sm:max-h-[94vh] sm:rounded-2xl'"
      >
      <div class="h-1 w-full bg-gradient-to-r from-[#0B132B] via-[#FF5E14] to-[#00A8E8] shrink-0"></div>

      <!-- TOAST NOTIFICACIÓN IN-MODAL -->
      <div
        v-if="toastMsg"
        class="absolute top-14 right-5 z-[9999] px-3.5 py-2 rounded-xl text-xs font-semibold shadow-lg border flex items-center gap-2 transition-all"
        :class="toastError ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-slate-900 text-white border-slate-700'"
      >
        <span class="material-symbols-outlined text-[16px]" :class="toastError ? 'text-rose-600' : 'text-emerald-400'">
          {{ toastError ? 'error' : 'check_circle' }}
        </span>
        <span>{{ toastMsg }}</span>
      </div>

      <!-- 1. HEADER COMPACTO -->
      <div class="px-3.5 sm:px-5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-[#0B132B] text-white flex items-center justify-center shadow-2xs shrink-0 relative">
            <span class="material-symbols-outlined text-[18px]">cell_tower</span>
            <span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FF5E14] border-2 border-white"></span>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-2 flex-wrap">
              <h2 class="text-xs sm:text-base font-bold font-['Space_Grotesk',sans-serif] text-slate-900 tracking-tight truncate max-w-[180px] sm:max-w-none">
                Torre: <span class="text-sky-700 font-data-mono">{{ torreActual }}</span>
              </h2>
              <span
                v-if="kpiColisionesCriticas > 0"
                class="max-sm:hidden inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-data-mono font-semibold bg-rose-50 text-rose-700 border border-rose-200 items-center gap-1 animate-pulse"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                <span>{{ kpiColisionesCriticas }} Colisión(es) Crítica(s)</span>
              </span>
              <span
                v-else-if="kpiColisionesLeves > 0"
                class="max-sm:hidden inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-data-mono font-semibold bg-amber-50 text-amber-700 border border-amber-200 items-center gap-1"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                <span>{{ kpiColisionesLeves }} Advertencia(s) Leve(s)</span>
              </span>
              <span
                v-else
                class="max-sm:hidden inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-data-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 items-center gap-1"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Espectro Limpio</span>
              </span>
            </div>
            <p class="text-[10.5px] text-slate-500 leading-tight max-sm:hidden">
              Monitor de Espectro 5 GHz &amp; Gestión de Canales AP/PTP
            </p>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            @click="sincronizarTorre"
            class="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs px-2.5 py-1.5 rounded-lg flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            title="Sincronizar telemetría de espectro"
          >
            <span class="material-symbols-outlined text-[15px] text-slate-500" :class="{ 'animate-spin': cargando }">sync</span>
            <span class="max-md:hidden inline text-[11px] font-semibold">Sync</span>
          </button>
          <button
            type="button"
            @click="abrirModalNuevaTorre"
            class="max-sm:hidden inline-flex bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs px-2.5 py-1.5 rounded-lg items-center gap-1 cursor-pointer transition-colors shadow-2xs font-semibold"
            title="Crear nuevo nodo en Catálogo de Infraestructura"
          >
            <span class="material-symbols-outlined text-[15px] text-[#0B132B]">domain_add</span>
            <span>+ Torre</span>
          </button>
          <button
            type="button"
            @click="abrirFormAP(null)"
            class="bg-[#FF5E14] hover:bg-[#ea580c] active:scale-95 text-white text-xs px-3 py-1.5 rounded-lg inline-flex items-center gap-1 shadow-xs cursor-pointer font-semibold transition-all"
            title="Agregar nuevo enlace AP/PTP a esta torre"
          >
            <span class="material-symbols-outlined text-[15px]">add</span>
            <span>AP</span>
          </button>
          <button
            type="button"
            class="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:w-8 sm:h-8 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 flex items-center justify-center cursor-pointer transition-colors ml-0.5"
            @click="$emit('cerrar')"
            title="Cerrar modal (Esc)"
          >
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      </div>

      <!-- 2. SUB-BARRA UNIFICADA: BUSCADOR DE TORRE + MICRO-KPIS -->
      <div class="px-3 sm:px-5 py-2 bg-slate-50 border-b border-slate-200 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div class="w-full sm:w-80 relative" ref="dropdownTorresRef">
          <div class="relative">
            <span class="material-symbols-outlined absolute left-2.5 top-2 text-[15px] text-[#FF5E14] pointer-events-none">cell_tower</span>
            <input
              type="text"
              v-model="busquedaTorreInput"
              @focus="dropdownTorresVisible = true"
              class="w-full bg-white border border-slate-300 rounded-lg pl-8 pr-8 py-1.5 text-xs font-semibold font-data-mono text-slate-800 placeholder:text-slate-400 shadow-2xs focus:ring-2 focus:ring-[#FF5E14] focus:outline-none"
              placeholder="Buscar torre o nodo..."
              autocomplete="off"
            />
            <span class="absolute right-2.5 top-2 text-slate-400 pointer-events-none">
              <span class="material-symbols-outlined text-[15px]">expand_more</span>
            </span>

            <div
              v-if="dropdownTorresVisible"
              class="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-60 overflow-y-auto divide-y divide-slate-100 z-50"
            >
              <div
                v-for="torre in torresFiltradas"
                :key="torre.nombre"
                @click="seleccionarTorre(torre.nombre)"
                class="px-3.5 py-2 hover:bg-slate-50 cursor-pointer flex items-center justify-between text-xs transition-colors gap-2"
                :class="torre.nombre === torreActual ? 'bg-orange-50/50' : ''"
              >
                <div class="min-w-0">
                  <span class="font-bold text-slate-800 font-data-mono">{{ torre.nombre }}</span>
                  <span v-if="torre.municipio" class="text-[10px] text-slate-500 ml-1">({{ torre.municipio }})</span>
                  <span class="text-[10px] px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 font-data-mono ml-1">{{ torre.tipo || 'TORRE' }}</span>
                </div>
                <div class="flex items-center gap-2 shrink-0">
                  <span class="text-[10px] font-data-mono text-slate-500">{{ torre.total_radios }} APs</span>
                  <span
                    class="text-[10px] px-1.5 py-0.5 rounded-full border font-semibold whitespace-nowrap"
                    :class="(torre.colisiones_rojo || 0) > 0
                      ? 'bg-rose-50 text-rose-700 border-rose-200'
                      : (torre.advertencias_naranja || 0) > 0
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
                  >
                    {{ (torre.colisiones_rojo || 0) > 0
                      ? `${torre.colisiones_rojo} crítico(s)`
                      : (torre.advertencias_naranja || 0) > 0
                        ? `${torre.advertencias_naranja} leve(s)`
                        : 'Limpio' }}
                  </span>
                </div>
              </div>
              <div v-if="torresFiltradas.length === 0" class="px-3.5 py-3 text-center text-xs text-slate-400">
                Sin torres coincidentes.
                <button type="button" @click="abrirModalNuevaTorre" class="text-[#FF5E14] font-bold hover:underline ml-1 cursor-pointer">+ Crear</button>
              </div>
            </div>
          </div>
        </div>

        <!-- Quick KPI Chips Compactos -->
        <div class="grid grid-cols-4 gap-1.5 w-full sm:w-auto font-data-mono text-center">
          <div class="bg-white border border-slate-200 rounded-lg py-1 px-2.5 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-slate-500 block leading-tight">Radios</span>
            <span class="text-xs font-bold text-slate-800 leading-tight">
              <span>{{ radiosActivosCount }}</span>/<span class="text-slate-400 font-normal">{{ radios.length }}</span>
            </span>
          </div>
          <div class="bg-rose-50 border border-rose-200 rounded-lg py-1 px-2.5 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-rose-700 block leading-tight">Críticas</span>
            <span class="text-xs font-extrabold text-rose-700 leading-tight">{{ kpiColisionesCriticas }}</span>
          </div>
          <div class="bg-amber-50/90 border border-amber-200 rounded-lg py-1 px-2.5 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-amber-700 block leading-tight">Leves</span>
            <span class="text-xs font-extrabold text-amber-700 leading-tight">{{ kpiColisionesLeves }}</span>
          </div>
          <div class="bg-sky-50 border border-sky-200 rounded-lg py-1 px-2.5 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-sky-700 block leading-tight">Ocupado</span>
            <span class="text-xs font-bold text-sky-900 leading-tight">
              <span>{{ anchoBandaOcupado }}</span> <span class="text-[9px] text-slate-500 font-normal">MHz</span>
            </span>
          </div>
        </div>
      </div>

      <!-- 3. PESTAÑAS SEGMENTADAS PARA MÓVIL (sm:hidden) -->
      <div class="sm:hidden px-2.5 pt-2 pb-1.5 shrink-0 bg-slate-100 border-b border-slate-200">
        <div class="flex bg-slate-200/80 p-0.5 rounded-xl gap-1 select-none font-semibold text-xs text-slate-600">
          <button
            type="button"
            @click="tabMovil = 'radios'"
            class="flex-1 py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all font-semibold"
            :class="tabMovil === 'radios' ? 'bg-[#FF5E14] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[16px]">cell_wifi</span>
            <span>Radios ({{ radios.length }})</span>
          </button>
          <button
            type="button"
            @click="tabMovil = 'espectro'"
            class="flex-1 py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 cursor-pointer transition-all font-semibold"
            :class="tabMovil === 'espectro' ? 'bg-[#FF5E14] text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[16px]">waterfall_chart</span>
            <span>Espectro 5 GHz</span>
          </button>
        </div>
      </div>

      <!-- 4. CONTENIDO PRINCIPAL SCROLLABLE -->
      <div class="p-2.5 sm:p-4 overflow-y-auto space-y-3 flex-1 bg-slate-50">
        <!-- SECCIÓN 1: ANALIZADOR DE ESPECTRO RF — CAMPANAS AIRVIEW -->
        <section
          class="bg-white rounded-xl border border-slate-200 p-3 sm:p-3.5 shadow-xs relative text-slate-800 transition-all"
          :class="{ 'max-sm:hidden': tabMovil !== 'espectro' }"
        >
          <!-- Fila 1 -->
          <div class="flex flex-col lg:flex-row lg:items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-100">
            <div class="flex items-center gap-2 flex-wrap min-w-0">
              <span class="material-symbols-outlined text-[#FF5E14] text-[18px] shrink-0">equalizer</span>
              <h3 class="text-xs font-bold uppercase tracking-wider font-['Space_Grotesk',sans-serif] text-slate-900">
                Analizador AirView 5 GHz
              </h3>
              <span class="px-2 py-0.5 rounded-md bg-slate-100 border border-slate-200 text-[10px] font-data-mono font-bold text-slate-700 truncate max-w-[240px]">
                {{ rangoActivo.label }}
              </span>
              <span class="px-2 py-0.5 rounded-full bg-orange-50 border border-orange-200 text-[#FF5E14] text-[10px] font-data-mono font-bold shrink-0">
                {{ campanasSvg.length }} Radios
              </span>
            </div>

            <div class="flex items-center gap-2 sm:gap-3 text-[10px] font-data-mono text-slate-600 shrink-0 flex-wrap">
              <button
                type="button"
                @click="filtrarPorZoom = !filtrarPorZoom"
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border text-[10.5px] font-semibold cursor-pointer transition-all shadow-2xs"
                :class="filtrarPorZoom ? 'bg-orange-50 border-orange-300 text-orange-900' : 'bg-slate-100 border-slate-200 text-slate-600'"
                title="Al estar activo, las tarjetas de abajo se sincronizan con la zona que estás mirando en el gráfico"
              >
                <span
                  class="w-7 h-4 rounded-full p-0.5 transition-colors relative flex items-center"
                  :class="filtrarPorZoom ? 'bg-[#FF5E14]' : 'bg-slate-300'"
                >
                  <span
                    class="w-3 h-3 bg-white rounded-full shadow-xs transition-transform transform"
                    :class="filtrarPorZoom ? 'translate-x-3' : 'translate-x-0'"
                  ></span>
                </span>
                <span>{{ filtrarPorZoom ? 'Filtrar tarjetas por zoom' : 'Ver todos los APs (Sin filtro)' }}</span>
              </button>
              <span class="max-md:hidden flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-rose-500"></span> Colisión</span>
              <span class="max-md:hidden flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span> Leve</span>
              <span class="max-md:hidden flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Limpio</span>
              <button
                type="button"
                @click="espectroMaximizado = !espectroMaximizado"
                class="px-2.5 py-1 rounded-lg border flex items-center gap-1 cursor-pointer transition-all text-[11px] font-semibold"
                :class="espectroMaximizado ? 'border-orange-300 bg-orange-50 hover:bg-orange-100 text-[#FF5E14] shadow-xs' : 'border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700'"
                title="Maximizar / Reducir gráfico"
              >
                <span class="material-symbols-outlined text-[15px]">{{ espectroMaximizado ? 'fullscreen_exit' : 'fullscreen' }}</span>
                <span>{{ espectroMaximizado ? 'Reducir' : 'Maximizar' }}</span>
              </button>
            </div>
          </div>

          <!-- Fila 2 Unificada: Búsqueda + Filtros Severidad + Zoom UNII -->
          <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-2 mb-2.5 p-1.5 rounded-xl bg-slate-50 border border-slate-200/80">
            <div class="flex flex-col sm:flex-row sm:items-center gap-1.5 flex-1 min-w-0">
              <div class="relative flex-1 min-w-[160px]">
                <span class="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[15px] text-slate-400">search</span>
                <input
                  type="text"
                  v-model="busquedaTextoAP"
                  class="w-full h-7 pl-8 pr-2.5 rounded-lg bg-white border border-slate-200 text-xs font-data-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#FF5E14] transition-colors"
                  placeholder="Buscar AP, MHz o canal..."
                />
              </div>

              <div class="flex flex-wrap items-center gap-1 text-[10px] font-data-mono shrink-0">
                <button
                  type="button"
                  @click="filtroSeveridad = 'TODOS'"
                  class="px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                  :class="filtroSeveridad === 'TODOS' ? 'bg-[#FF5E14] text-white font-bold shadow-2xs' : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'"
                >
                  <span>Todos</span>
                  <span class="px-1 rounded bg-black/20 text-[9px]">{{ radios.length }}</span>
                </button>
                <button
                  type="button"
                  @click="filtroSeveridad = 'ROJO'"
                  class="px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                  :class="filtroSeveridad === 'ROJO' ? 'bg-[#FF5E14] text-white font-bold shadow-2xs' : 'bg-white hover:bg-slate-50 text-rose-700 border border-slate-200'"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span>
                  <span>Críticos</span> (<span>{{ kpiColisionesCriticas }}</span>)
                </button>
                <button
                  type="button"
                  @click="filtroSeveridad = 'NARANJA'"
                  class="px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                  :class="filtroSeveridad === 'NARANJA' ? 'bg-[#FF5E14] text-white font-bold shadow-2xs' : 'bg-white hover:bg-slate-50 text-amber-700 border border-slate-200'"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                  <span>Leves</span> (<span>{{ kpiColisionesLeves }}</span>)
                </button>
                <button
                  type="button"
                  @click="filtroSeveridad = 'VERDE'"
                  class="px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                  :class="filtroSeveridad === 'VERDE' ? 'bg-[#FF5E14] text-white font-bold shadow-2xs' : 'bg-white hover:bg-slate-50 text-emerald-700 border border-slate-200'"
                >
                  <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                  <span>Limpios</span> (<span>{{ kpiLimpios }}</span>)
                </button>
                <button
                  type="button"
                  @click="filtroSeveridad = 'APAGADO'"
                  class="px-2 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors"
                  :class="filtroSeveridad === 'APAGADO' ? 'bg-[#FF5E14] text-white font-bold shadow-2xs' : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'"
                >
                  <span>OFF</span> (<span>{{ kpiApagados }}</span>)
                </button>
              </div>
            </div>

            <!-- Zoom UNII Compacto -->
            <div class="flex flex-wrap items-center gap-1 text-[10px] font-data-mono select-none shrink-0">
              <button
                v-for="b in bandasDisponibles"
                :key="b.id"
                type="button"
                @click="seleccionarBanda(b.id)"
                class="px-2 py-1 rounded-lg border font-bold text-[10px] transition-all cursor-pointer"
                :class="bandaActiva === b.id && !rangoPersonalizado
                  ? 'bg-[#FF5E14] border-orange-400 text-white shadow-xs'
                  : 'bg-white border-slate-200 text-slate-700 hover:border-[#FF5E14] hover:text-[#FF5E14]'"
              >
                {{ b.btnLabel }}
              </button>
              <button
                v-if="rangoPersonalizado"
                type="button"
                @click="resetearZoom"
                class="px-2 py-1 rounded-lg border font-bold text-[10px] bg-sky-50 border-sky-200 text-sky-800 shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
              >
                <span>{{ rangoPersonalizado.min }} - {{ rangoPersonalizado.max }} MHz</span>
                <span class="text-sky-700 hover:text-slate-900 font-bold">✕</span>
              </button>
            </div>
          </div>

          <!-- Contenedor del Espectro SVG AirView -->
          <div class="w-full overflow-x-auto rounded-xl bg-white border border-slate-200 shadow-xs">
            <div
              v-if="radios.length === 0 && !cargando"
              class="text-center text-xs text-slate-500 py-10 flex flex-col items-center justify-center gap-2.5 font-data-mono cursor-pointer group"
              @click="abrirFormAP(null)"
            >
              <div class="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF5E14] group-hover:scale-110 transition-transform shadow-xs">
                <span class="material-symbols-outlined text-2xl">settings_input_antenna</span>
              </div>
              <div class="space-y-0.5 text-center">
                <div class="font-bold text-slate-800 text-sm">Esta infraestructura aún no tiene radios asignados</div>
                <div class="text-xs text-slate-400 font-sans">Haz clic aquí o en el botón para registrar el primer radio AP o PTP</div>
              </div>
              <button
                type="button"
                @click.stop="abrirFormAP(null)"
                class="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF5E14] hover:bg-orange-600 active:scale-95 text-white font-semibold text-xs shadow-md shadow-orange-500/20 cursor-pointer transition-all"
              >
                <span class="material-symbols-outlined text-[16px]">add</span>
                <span>+ Agregar el primer radio AP/PTP a esta torre</span>
              </button>
            </div>

            <div
              v-else-if="campanasSvg.length === 0"
              class="text-center text-xs text-slate-500 py-10 font-data-mono flex flex-col items-center justify-center gap-2"
            >
              <span>No hay enlaces visibles en la ventana actual ({{ rangoActivo.min }}-{{ rangoActivo.max }} MHz).</span>
              <button type="button" @click="resetearZoom" class="text-[#FF5E14] font-semibold text-xs hover:underline cursor-pointer">
                Ver espectro completo
              </button>
            </div>

            <div
              v-else
              ref="svgContainerRef"
              class="relative min-w-[700px] sm:min-w-0 flex flex-col justify-center cursor-crosshair select-none"
              @dblclick="resetearZoom"
              @pointerdown="iniciarDragZoom"
              @pointermove="moverDragZoom"
              @pointerup="finalizarDragZoom"
              @pointercancel="finalizarDragZoom"
            >
              <!-- Marquee Drag-to-Zoom -->
              <div
                v-if="dragZoom.activo && Math.abs(dragZoom.xActual - dragZoom.xInicio) > 8"
                class="absolute top-2 bottom-8 border-2 border-[#FF5E14] bg-[#FF5E14]/15 pointer-events-none rounded z-20"
                :style="{
                  left: Math.min(dragZoom.xInicio, dragZoom.xActual) + 'px',
                  width: Math.abs(dragZoom.xActual - dragZoom.xInicio) + 'px'
                }"
              >
                <div class="absolute -top-7 left-1/2 -translate-x-1/2 bg-white border border-[#FF5E14] text-[#FF5E14] font-data-mono text-[10px] font-bold px-2 py-0.5 rounded shadow-md whitespace-nowrap">
                  {{ dragZoomPreviewLabel }}
                </div>
              </div>

              <svg
                :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
                width="100%"
                :height="svgHeight"
                class="w-full select-none overflow-visible"
              >
                <defs>
                  <linearGradient id="gradAirViewVerdeModal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#10b981" stop-opacity="0.46" />
                    <stop offset="100%" stop-color="#10b981" stop-opacity="0.04" />
                  </linearGradient>
                  <linearGradient id="gradAirViewRojoModal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.54" />
                    <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.05" />
                  </linearGradient>
                  <linearGradient id="gradAirViewAmbarModal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.46" />
                    <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.04" />
                  </linearGradient>
                  <linearGradient id="gradAirViewGrisModal" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#64748b" stop-opacity="0.28" />
                    <stop offset="100%" stop-color="#64748b" stop-opacity="0.03" />
                  </linearGradient>
                </defs>

                <rect x="0" y="0" :width="svgWidth" :height="svgHeight" fill="#ffffff" />

                <!-- 1. Bandas UNII -->
                <g v-for="b in bandasSvg" :key="b.id">
                  <rect :x="b.x1" y="0" :width="b.w" :height="yBase" :fill="b.bg" :stroke="b.borderCol" stroke-width="0.75" />
                  <rect :x="b.x1" y="0" :width="b.w" height="22" :fill="b.headerBg" class="cursor-pointer" @click.stop="seleccionarBanda(b.id)" />
                  <text :x="b.x1 + b.w / 2" y="14.5" text-anchor="middle" font-size="9" font-family="'JetBrains Mono', monospace" font-weight="700" :fill="b.textCol" letter-spacing="0.4" class="cursor-pointer" @click.stop="seleccionarBanda(b.id)">
                    {{ b.nombre }}
                  </text>
                </g>

                <!-- Guías dBm -->
                <g v-for="g in dbmGuides" :key="g.label">
                  <line x1="0" :y1="g.y" :x2="svgWidth" :y2="g.y" stroke="#cbd5e1" stroke-dasharray="3,4" stroke-width="0.7" opacity="0.65" />
                  <text x="6" :y="g.y - 3" font-size="7.5" font-family="'JetBrains Mono', monospace" fill="#94a3b8" font-weight="600">{{ g.label }}</text>
                </g>

                <!-- 2. Grid y Ticks -->
                <g v-for="t in ticksFrecuencia" :key="t.frec">
                  <line :x1="t.x" y1="22" :x2="t.x" :y2="yBase" stroke="#e2e8f0" stroke-dasharray="2,3" />
                  <line :x1="t.x" :y1="yBase" :x2="t.x" :y2="yBase + 5" stroke="#64748b" stroke-width="1.2" />
                  <text :x="t.x" :y="yBase + 16" text-anchor="middle" font-size="9" font-family="'JetBrains Mono', monospace" fill="#64748b" font-weight="600">
                    {{ t.frec }}
                  </text>
                </g>

                <line x1="0" :y1="yBase" :x2="svgWidth" :y2="yBase" stroke="#94a3b8" stroke-width="1.5" />

                <!-- 3. Campanas Gaussianas Armónicas + Píldoras Anti-Colisión -->
                <g
                  v-for="c in campanasSvg"
                  :key="c.id"
                  :data-frec-id="c.id"
                  class="cursor-pointer group pointer-events-auto transition-opacity hover:opacity-90"
                  @click.stop="enfocarRadioDesdeEspectro(c.id)"
                >
                  <title>{{ c.apNombre }} | {{ c.frec }} MHz ({{ c.chStr }}) | BW: {{ c.canal }} MHz | Estado: {{ c.nivelAlerta }} (Clic para enfocar)</title>
                  <path :d="c.pathD" :fill="c.fillGrad" :stroke="c.strokeCol" :stroke-width="c.nivelAlerta === 'ROJO' ? '2' : '1.4'" opacity="0.9" />
                  <line :x1="c.xMid" :y1="c.yTop" :x2="c.xMid" :y2="yBase" :stroke="c.strokeCol" stroke-dasharray="1.5,2.5" stroke-width="0.9" opacity="0.35" />
                  <circle :cx="c.xMid" :cy="c.yTop" r="2.8" :fill="c.strokeCol" />
                  <circle :cx="c.xMid" :cy="c.yTop" r="1.2" fill="#ffffff" />
                  <line
                    :x1="c.labelAnchorX"
                    :y1="c.labelY + 20"
                    :x2="c.xMid"
                    :y2="c.yTop"
                    :stroke="c.strokeCol"
                    stroke-width="1.1"
                    stroke-dasharray="2,2"
                    opacity="0.58"
                  />
                  <g :transform="`translate(${c.labelX.toFixed(1)}, ${c.labelY.toFixed(1)})`">
                    <rect x="0" y="0" :width="c.labelW" height="20" rx="5" fill="#ffffff" :stroke="c.strokeCol" stroke-width="1.15" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.06))" />
                    <circle cx="7.5" cy="10" r="2.3" :fill="c.strokeCol" />
                    <text x="13" y="8.8" font-size="7.3" font-family="'JetBrains Mono', monospace" font-weight="700" :fill="c.labelText">
                      {{ c.labelShort }}
                    </text>
                    <text x="13" y="16.8" font-size="6.6" font-family="'JetBrains Mono', monospace" font-weight="600" fill="#64748b">
                      {{ c.frec }}M · {{ c.canal }}M
                    </text>
                  </g>
                </g>
              </svg>
            </div>
          </div>

          <div class="flex items-center justify-between mt-1.5 text-[10px] font-data-mono text-slate-400">
            <span class="sm:hidden">Desliza horizontalmente para explorar el espectro.</span>
            <span class="max-sm:hidden flex items-center gap-1">
              <span class="material-symbols-outlined text-[12px] text-[#FF5E14]">crop</span>
              Arrastra sobre el gráfico para ampliar • Doble clic para restablecer
            </span>
            <span class="max-sm:hidden">Clic en una campana para ubicar el radio</span>
          </div>
        </section>

        <!-- SECCIÓN 2: TARJETAS DE RADIOS AP -->
        <div class="space-y-2" :class="{ 'max-sm:hidden': tabMovil !== 'radios' }">
          <div class="flex items-center justify-between pb-1 border-b border-slate-200 text-xs font-bold text-slate-800">
            <div class="flex items-center gap-1.5">
              <span class="material-symbols-outlined text-[16px] text-[#0B132B]">router</span>
              <span>Radios AP / PTP</span>
              <span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-data-mono font-bold">
                {{ radiosFiltrados.length }} de {{ radios.length }}
              </span>
            </div>
            <span class="text-[10px] font-data-mono text-slate-500 font-normal">
              (Zona: {{ rangoActivo.label }})
            </span>
          </div>

          <div v-if="radios.length === 0 && !cargando" class="py-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2.5 p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/50 cursor-pointer hover:border-[#FF5E14]/40 hover:bg-orange-50/20 transition-all" @click="abrirFormAP(null)">
            <span class="text-slate-500 font-medium">Sin radios registrados aún en esta torre.</span>
            <button type="button" @click.stop="abrirFormAP(null)" class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-[#FF5E14] text-[#FF5E14] hover:bg-orange-50 font-semibold text-xs cursor-pointer transition-all shadow-2xs">
              <span class="material-symbols-outlined text-[15px]">add</span>
              <span>+ Agregar Radio AP / PTP</span>
            </button>
          </div>

          <div v-else-if="radiosFiltrados.length === 0" class="py-8 text-center text-slate-500 text-xs flex flex-col items-center justify-center gap-2">
            <span class="text-slate-400 italic">No hay enlaces que coincidan con la búsqueda o filtro activo.</span>
            <div class="flex items-center gap-2">
              <button type="button" @click="filtroSeveridad = 'TODOS'; busquedaTextoAP = ''; resetearZoom()" class="text-xs text-sky-600 hover:underline cursor-pointer">
                Ver todos los radios
              </button>
              <span class="text-slate-300">&bull;</span>
              <button type="button" @click="abrirFormAP(null)" class="text-xs text-[#FF5E14] hover:underline font-semibold cursor-pointer">
                + Agregar nuevo radio
              </button>
            </div>
          </div>

          <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5">
            <div
              v-for="r in radiosFiltrados"
              :key="obtenerIdRadio(r)"
              :id="'card_rf_' + obtenerIdRadio(r)"
              class="bg-white rounded-xl border p-3 shadow-xs flex flex-col gap-2 text-left hover:shadow-md transition-all text-slate-800"
              :class="[
                radioDestacadoId === obtenerIdRadio(r) ? 'ring-2 ring-[#FF5E14] bg-orange-50/80 border-[#FF5E14]' : (
                  !r.esta_activo ? 'border-slate-200 opacity-80 hover:opacity-100' :
                  r.nivel_alerta === 'ROJO' ? 'border-rose-300 ring-1 ring-rose-200/70' :
                  r.nivel_alerta === 'NARANJA' ? 'border-amber-300 ring-1 ring-amber-200/70' :
                  'border-slate-200 hover:border-[#FF5E14]/50'
                )
              ]"
            >
              <!-- Fila 1 -->
              <div class="flex items-start justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    @click="conmutarEstadoRadio(r)"
                    class="w-7 h-7 rounded-lg flex items-center justify-center border shrink-0 cursor-pointer transition-colors"
                    :class="r.esta_activo ? 'bg-orange-50 border-orange-200 text-[#FF5E14] hover:bg-orange-100' : 'bg-slate-100 border-slate-200 text-slate-400 hover:bg-slate-200'"
                    :title="r.esta_activo ? 'Radio encendido (clic para apagar)' : 'Radio apagado (clic para encender)'"
                  >
                    <span class="material-symbols-outlined text-[15px]">{{ r.esta_activo ? 'sensors' : 'power_settings_new' }}</span>
                  </button>
                  <div class="min-w-0">
                    <div class="font-bold text-xs text-slate-900 truncate leading-tight" :title="r.ap_nombre || r.ap_ptp_nombre">
                      {{ r.ap_nombre || r.ap_ptp_nombre }}
                    </div>
                    <div class="text-[10px] text-slate-500 truncate font-data-mono leading-tight">
                      {{ obtenerRefEquipo(r) }}
                      <template v-if="obtenerIpAntena(r)">
                        · <span class="text-sky-700 font-semibold">{{ obtenerIpAntena(r) }}</span>
                      </template>
                    </div>
                  </div>
                </div>

                <div class="flex items-center gap-1 shrink-0">
                  <button
                    v-if="obtenerIpAntena(r)"
                    type="button"
                    @click.stop="abrirAntenaAP(r)"
                    class="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-sky-50 hover:bg-sky-100 text-sky-700 border border-sky-200 flex items-center justify-center cursor-pointer transition-colors"
                    :title="`Abrir antena: ${normalizarUrlAntena(obtenerIpAntena(r))}`"
                  >
                    <span class="material-symbols-outlined text-[15px]">open_in_new</span>
                  </button>
                  <button
                    v-else
                    type="button"
                    @click.stop="abrirFormAP(r, true)"
                    class="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-slate-50 hover:bg-orange-50 text-slate-400 hover:text-[#FF5E14] border border-dashed border-slate-300 hover:border-[#FF5E14] flex items-center justify-center cursor-pointer transition-colors"
                    title="Sin IP asignada · Clic para agregar IP de la antena"
                  >
                    <span class="material-symbols-outlined text-[15px]">add_link</span>
                  </button>
                  <button
                    type="button"
                    @click="abrirFormAP(r)"
                    class="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                    title="Editar enlace"
                  >
                    <span class="material-symbols-outlined text-[15px]">edit</span>
                  </button>
                  <button
                    type="button"
                    @click="solicitarEliminarRadio(r)"
                    class="w-9 h-9 sm:w-8 sm:h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200 flex items-center justify-center cursor-pointer transition-colors"
                    title="Eliminar radio AP"
                  >
                    <span class="material-symbols-outlined text-[15px]">delete</span>
                  </button>
                </div>
              </div>

              <!-- Fila 2: Posición espectral + Mini-Barra -->
              <div class="space-y-1">
                <div class="flex items-center justify-between gap-2 text-[10.5px] font-data-mono">
                  <span class="font-bold text-slate-700">{{ obtenerIni(r) }}-{{ obtenerFin(r) }} MHz</span>
                  <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border" :class="obtenerBadgeColisionClase(r)">
                    <span class="w-1.5 h-1.5 rounded-full" :class="obtenerDotColisionClase(r)"></span>
                    <span>{{ !r.esta_activo ? 'Apagado' : (r.nivel_alerta === 'ROJO' ? 'Colisión' : (r.nivel_alerta === 'NARANJA' ? 'Solapado' : 'Limpio')) }}</span>
                  </span>
                </div>
                <div class="h-1.5 w-full bg-slate-100 rounded-full relative overflow-hidden border border-slate-200">
                  <div
                    class="absolute h-full rounded-full"
                    :class="!r.esta_activo ? 'bg-slate-400' : (r.nivel_alerta === 'ROJO' ? 'bg-rose-500 shadow-xs shadow-rose-500/50' : (r.nivel_alerta === 'NARANJA' ? 'bg-amber-500' : 'bg-emerald-500'))"
                    :style="{ left: calcularMiniLeft(r) + '%', width: calcularMiniWidth(r) + '%' }"
                  ></div>
                </div>
              </div>

              <!-- Fila 3: Bento 3 Columnas -->
              <div class="grid grid-cols-3 gap-1.5 p-1.5 bg-slate-50 rounded-lg text-center font-data-mono border border-slate-100">
                <div>
                  <span class="text-[8px] text-slate-400 font-bold block uppercase">Centro</span>
                  <span class="text-xs font-bold text-sky-700">{{ r.frecuencia_mhz }} MHz</span>
                </div>
                <div>
                  <span class="text-[8px] text-slate-400 font-bold block uppercase">Ancho</span>
                  <span class="text-xs font-bold text-slate-800">{{ obtenerCanal(r) }} MHz</span>
                </div>
                <div>
                  <span class="text-[8px] text-slate-400 font-bold block uppercase">Banda</span>
                  <span class="text-[10px] font-bold text-orange-600 truncate block">{{ calcularCanalYUnii(r.frecuencia_mhz).unii }}</span>
                </div>
              </div>

              <!-- Fila 4: Conflictos -->
              <div v-if="Array.isArray(r.colisiones) && r.colisiones.length > 0" class="pt-1 border-t border-slate-100 text-[10px] font-data-mono space-y-1">
                <div
                  v-for="(col, idx) in r.colisiones"
                  :key="idx"
                  class="flex items-center justify-between text-amber-800 bg-amber-50/70 px-2 py-1 rounded-lg border border-amber-200/80"
                >
                  <span class="truncate">⚠ Conflicto con <strong>{{ col.ap_objetivo || col.ap_nombre }}</strong> ({{ col.frecuencia_objetivo }}M)</span>
                  <span class="font-bold shrink-0 ml-1">-{{ col.solapamiento_mhz }}MHz</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <!-- 5. FOOTER STICKY COMPACTO -->
      <div class="px-3.5 sm:px-5 py-2.5 bg-white border-t border-slate-200 flex items-center justify-between shrink-0">
        <div class="text-[10px] sm:text-[11px] text-slate-500 truncate mr-2 flex items-center gap-1.5">
          <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
          <span class="font-data-mono font-semibold text-slate-700">TeleOps NOC</span>
          <span class="text-slate-400">&bull; Espectro 5 GHz</span>
        </div>
        <button
          type="button"
          class="text-xs font-semibold px-4 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 cursor-pointer transition-colors"
          @click="$emit('cerrar')"
        >
          Cerrar
        </button>
      </div>
      </div>
    </div>

    <!-- =====================================================================
         MODAL 1: CREAR / EDITAR ENLACE AP/PTP (1:1 PRINCIPAL/Views_Frecuencias.html)
         ===================================================================== -->
    <div
      v-if="modalFormAPAbierto"
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 z-[9650]"
      @click.self="cerrarModalFormAP"
    >
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150 flex flex-col max-h-[92vh]">
      <div class="h-1 w-full bg-gradient-to-r from-[#0B132B] via-[#FF5E14] to-[#00A8E8] shrink-0"></div>

      <!-- Header limpio -->
      <div class="px-4 py-3 bg-white border-b border-slate-200 text-slate-800 flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-9 h-9 rounded-xl bg-[#0B132B] text-white flex items-center justify-center shadow-2xs shrink-0 relative">
            <span class="material-symbols-outlined text-[18px]">settings_input_antenna</span>
            <span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FF5E14] border-2 border-white"></span>
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold font-['Space_Grotesk',sans-serif] text-slate-900 leading-tight truncate">
              {{ formAP.frecuencia_id ? `Editar Enlace: ${formAP.ap_nombre || 'AP'}` : 'Nuevo Enlace AP / PTP' }}
            </h3>
            <p class="text-[11px] text-slate-500 leading-tight truncate">
              {{ formAP.frecuencia_id
                ? `${formAP.nodo_nombre || torreActual || 'Torre'} • Modificación de canal`
                : `${formAP.nodo_nombre || torreActual || 'Torre activa'} • Asignación de canal 5 GHz` }}
            </p>
          </div>
        </div>
        <button
          type="button"
          class="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:w-8 sm:h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center cursor-pointer transition-colors shrink-0"
          @click="cerrarModalFormAP"
          title="Cerrar"
        >
          <span class="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>

      <!-- Toast si estamos en modo solo formulario -->
      <div
        v-if="modoActual !== 'monitor' && toastMsg"
        class="mx-3.5 mt-3 px-3 py-2 rounded-xl text-xs font-semibold border flex items-center gap-2"
        :class="toastError ? 'bg-rose-50 text-rose-800 border-rose-200' : 'bg-slate-900 text-white border-slate-700'"
      >
        <span class="material-symbols-outlined text-[15px]" :class="toastError ? 'text-rose-600' : 'text-emerald-400'">
          {{ toastError ? 'error' : 'check_circle' }}
        </span>
        <span>{{ toastMsg }}</span>
      </div>

      <form @submit.prevent="guardarEnlaceAP" class="p-3.5 sm:p-4 space-y-3 overflow-y-auto bg-slate-50/60">
        <!-- Card 1: Torre, Estado, AP, Equipo y IP/URL -->
        <div class="bg-white rounded-xl border border-slate-200/90 p-3 space-y-2.5 shadow-2xs">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5 items-end">
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">
                TORRE / NODO *
              </label>
              <input
                type="text"
                v-model="formAP.nodo_nombre"
                required
                class="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold font-data-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF5E14]"
                placeholder="Ej. TORRE PLAYON"
              />
            </div>

            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">
                ESTADO DEL RADIO
              </label>
              <div class="grid grid-cols-2 gap-1 p-0.5 rounded-lg bg-slate-100 border border-slate-200">
                <button
                  type="button"
                  @click="formAP.activo = 'SI'"
                  class="py-1 px-2 rounded-md text-[11px] cursor-pointer transition-all"
                  :class="formAP.activo === 'SI' ? 'font-bold bg-emerald-600 text-white shadow-2xs' : 'font-semibold text-slate-600 hover:text-slate-800'"
                >
                  Activo
                </button>
                <button
                  type="button"
                  @click="formAP.activo = 'NO'"
                  class="py-1 px-2 rounded-md text-[11px] cursor-pointer transition-all"
                  :class="formAP.activo === 'NO' ? 'font-bold bg-slate-700 text-white shadow-2xs' : 'font-semibold text-slate-600 hover:text-slate-800'"
                >
                  Apagado
                </button>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">
                NOMBRE DEL AP / ENLACE *
              </label>
              <input
                type="text"
                v-model="formAP.ap_nombre"
                required
                class="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF5E14]"
                placeholder="Ej. AP SECTORIAL NORTE"
              />
            </div>
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">
                EQUIPO / RADIO
              </label>
              <input
                type="text"
                v-model="formAP.referencia_equipo"
                list="dlEquiposRF"
                class="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF5E14]"
                placeholder="Ej. Rocket Prism 5AC"
              />
              <datalist id="dlEquiposRF">
                <option value="Ubiquiti Rocket Prism 5AC" />
                <option value="Ubiquiti AirFiber 5XHD" />
                <option value="Ubiquiti LiteBeam 5AC" />
                <option value="Ubiquiti PowerBeam 5AC" />
                <option value="Ubiquiti LTU Rocket" />
                <option value="MikroTik NetMetal 5" />
                <option value="Mimosa B5c / C5c" />
                <option value="Cambium ePMP 3000" />
              </datalist>
            </div>
          </div>

          <div>
            <div class="flex items-center justify-between gap-2 mb-1">
              <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide">
                IP / URL DE ANTENA (ACCESO WEB)
              </label>
              <span class="text-[10px] font-data-mono text-slate-400">Por defecto usa https://</span>
            </div>
            <div class="relative">
              <span class="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[15px] text-slate-400">lan</span>
              <input
                ref="ipAntenaInputRef"
                type="text"
                v-model.trim="formAP.ip_antena"
                class="w-full bg-white border border-slate-200 rounded-lg pl-8 pr-2.5 py-1.5 text-xs font-data-mono font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF5E14]"
                placeholder="Ej. 172.16.96.2 o http://172.16.96.2:8080"
              />
            </div>
          </div>
        </div>

        <!-- Card 2: Configuración de Espectro + Telemetría en Vivo -->
        <div class="bg-white rounded-xl border border-slate-200/90 p-3 space-y-2.5 shadow-2xs">
          <div class="flex items-center justify-between gap-2">
            <span class="text-[11px] font-bold uppercase tracking-wider text-[#0B132B] flex items-center gap-1.5">
              <span class="w-2 h-2 rounded-full bg-[#FF5E14]"></span>
              <span>CONFIGURACIÓN DE ESPECTRO</span>
            </span>
            <button
              type="button"
              @click="sugerirFrecuenciaLibre"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-700 text-[10.5px] font-semibold cursor-pointer transition-colors"
              title="Busca una frecuencia libre sin colisiones en esta torre"
            >
              <span class="material-symbols-outlined text-[13px]">auto_fix_high</span>
              <span>Sugerir libre</span>
            </button>
          </div>

          <div class="grid grid-cols-2 gap-2.5">
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">
                ANCHO (BW) *
              </label>
              <select
                v-model.number="formAP.canal_mhz"
                class="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-semibold font-data-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-[#FF5E14]"
              >
                <option v-for="bw in anchosDisponibles" :key="bw" :value="bw">{{ bw }} MHz</option>
              </select>
            </div>
            <div>
              <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">
                FREC. CENTRAL (MHZ) *
              </label>
              <input
                type="number"
                v-model.number="formAP.frecuencia_mhz"
                required
                min="4000"
                max="7000"
                step="5"
                class="w-full bg-white border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs font-bold font-data-mono text-sky-800 focus:outline-none focus:ring-2 focus:ring-[#FF5E14]"
                placeholder="5180"
              />
            </div>
          </div>

          <!-- Telemetría Espectral en Vivo -->
          <div class="bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-2">
            <div class="flex items-center justify-between text-[10.5px] font-data-mono gap-2">
              <span class="text-slate-500">
                Ocupación:
                <strong class="text-slate-800">{{ previewEspectro.iniLabel }}</strong>
                –
                <strong class="text-slate-800">{{ previewEspectro.finLabel }}</strong>
              </span>
              <span class="px-2 py-0.5 rounded-full bg-white border border-slate-200 text-[10px] font-bold text-[#0B132B] shrink-0">
                {{ previewEspectro.uniiBadge }}
              </span>
            </div>

            <div class="h-1.5 w-full bg-slate-200/80 rounded-full relative overflow-hidden">
              <div
                class="absolute h-full rounded-full transition-all"
                :class="previewEspectro.barClass"
                :style="{ left: previewEspectro.leftPct + '%', width: previewEspectro.widthPct + '%' }"
              ></div>
            </div>

            <div class="text-[10.5px] font-data-mono flex items-center gap-1.5" :class="previewEspectro.statusClass">
              <span class="material-symbols-outlined text-[14px]">{{ previewEspectro.icon }}</span>
              <span class="truncate">{{ previewEspectro.mensaje }}</span>
            </div>
          </div>
        </div>

        <!-- Footer -->
        <div class="pt-1 flex items-center justify-between gap-2">
          <div>
            <button
              v-if="formAP.frecuencia_id"
              type="button"
              @click="abrirConfirmacionEliminarDesdeForm"
              :disabled="guardandoAP"
              class="inline-flex text-xs font-semibold px-3 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg cursor-pointer transition-all items-center gap-1 disabled:opacity-50"
            >
              <span class="material-symbols-outlined text-[15px]">delete</span>
              <span>Eliminar AP</span>
            </button>
          </div>
          <div class="flex items-center gap-2 ml-auto">
            <button
              type="button"
              class="inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 transition-all cursor-pointer"
              @click="cerrarModalFormAP"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="guardandoAP"
              class="inline-flex items-center justify-center gap-1 text-xs font-bold px-4 py-2 bg-[#0B132B] hover:bg-slate-900 active:scale-95 text-white rounded-xl shadow-md cursor-pointer transition-all disabled:opacity-50"
            >
              <span>{{ guardandoAP ? 'Guardando...' : 'Guardar Enlace' }}</span>
              <span class="material-symbols-outlined text-[15px] text-[#FF5E14]">arrow_forward</span>
            </button>
          </div>
        </div>
      </form>
      </div>
    </div>

    <!-- =====================================================================
         MODAL 2: CREAR NUEVA TORRE / NODO INFRAESTRUCTURA
         ===================================================================== -->
    <div
      v-if="abrirModalTorre"
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 z-[9990]"
      @click.self="cerrarModalTorre"
    >
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      <div class="h-1 w-full bg-gradient-to-r from-[#0B132B] via-[#FF5E14] to-[#00A8E8] shrink-0"></div>
      <div class="px-4 py-3 bg-white border-b border-slate-200 text-slate-800 flex items-center justify-between">
        <h3 class="text-sm font-bold font-['Space_Grotesk',sans-serif] text-slate-900 flex items-center gap-2">
          <span class="material-symbols-outlined text-[18px] text-[#FF5E14]">domain_add</span>
          <span>Nueva Torre / Nodo Infraestructura</span>
        </h3>
        <button type="button" class="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center" @click="cerrarModalTorre">
          <span class="material-symbols-outlined text-[18px]">close</span>
        </button>
      </div>
      <form @submit.prevent="guardarNuevaTorre" class="p-4 space-y-3 bg-slate-50/60">
        <div>
          <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">Nombre de la Torre o Nodo *</label>
          <input type="text" v-model="formTorre.nombre" required class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 uppercase font-data-mono" placeholder="Ej. TORRE LAS PALMAS" />
        </div>
        <div>
          <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">Municipio *</label>
          <input type="text" v-model="formTorre.municipio" required class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 uppercase" placeholder="Ej. CURITI" />
        </div>
        <div>
          <label class="block text-[10.5px] font-bold text-slate-600 uppercase tracking-wide mb-1">Tipo de Infraestructura</label>
          <select v-model="formTorre.tipo" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800">
            <option value="TORRES">TORRES</option>
            <option value="NODOS">NODOS</option>
            <option value="REBOTES">REBOTES</option>
            <option value="SALTOS">SALTOS</option>
          </select>
        </div>
        <div class="p-2.5 bg-white rounded-xl border border-slate-200 text-[11px] text-slate-500 flex items-center gap-2">
          <span class="material-symbols-outlined text-[16px] text-amber-500">lightbulb</span>
          <span>Se creará la entidad en infraestructura y podrás agregarle sus frecuencias AP/PTP de inmediato.</span>
        </div>
        <div class="pt-1 flex justify-end gap-2">
          <button type="button" class="inline-flex items-center justify-center px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer" @click="cerrarModalTorre">
            Cancelar
          </button>
          <button type="submit" :disabled="guardandoTorre" class="inline-flex items-center justify-center text-xs font-bold px-4 py-2 bg-[#0B132B] hover:bg-slate-900 active:scale-95 text-white rounded-xl shadow-md cursor-pointer transition-all disabled:opacity-50">
            {{ guardandoTorre ? 'Creando...' : 'Crear Torre y Continuar' }}
          </button>
        </div>
      </form>
      </div>
    </div>

    <!-- =====================================================================
         MODAL 3: CONFIRMACIÓN ELIMINACIÓN AP (0 window.confirm)
         ===================================================================== -->
    <div
      v-if="modalConfirmEliminar.abierto"
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4 z-[9995]"
      @click.self="cancelarConfirmEliminar"
    >
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 w-full max-w-sm overflow-hidden animate-in fade-in zoom-in-95 duration-150">
      <div class="h-1 w-full bg-rose-600 shrink-0"></div>
      <div class="p-4 space-y-3">
        <div class="flex items-start gap-3">
          <div class="w-10 h-10 rounded-xl bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[20px]">warning</span>
          </div>
          <div class="min-w-0">
            <h3 class="text-sm font-bold font-['Space_Grotesk',sans-serif] text-slate-900">
              ¿Eliminar Radio AP?
            </h3>
            <p class="text-xs text-slate-600 mt-1">
              ¿Estás seguro de eliminar el enlace <strong class="text-slate-900 font-data-mono">{{ modalConfirmEliminar.apNombre }}</strong>?
            </p>
            <p class="text-[11px] text-slate-400 mt-1">
              Esta acción liberará de inmediato el canal en el espectro.
            </p>
          </div>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            @click="cancelarConfirmEliminar"
            :disabled="guardandoAP"
            class="px-3.5 py-1.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200 cursor-pointer transition-colors"
          >
            Cancelar
          </button>
          <button
            type="button"
            @click="confirmarEliminarAP"
            :disabled="guardandoAP"
            class="inline-flex items-center gap-1 px-3.5 py-1.5 rounded-xl text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 cursor-pointer transition-all shadow-sm disabled:opacity-50"
          >
            <span class="material-symbols-outlined text-[15px]">delete</span>
            <span>{{ guardandoAP ? 'Eliminando...' : 'Sí, eliminar AP' }}</span>
          </button>
        </div>
      </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, nextTick, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'
import { esIpv4ValidaOVacia } from '@/utils/geoCoords'
import type { RadioRF } from '@/types'

const props = withDefaults(defineProps<{
  torreInicial?: string
  modoInicial?: 'monitor' | 'formulario' | 'torre' | 'eliminar'
  enlaceEditar?: RadioRF | null
  focusIp?: boolean
  radiosTorre?: RadioRF[]
}>(), {
  torreInicial: 'TORRE PLAYON',
  modoInicial: 'monitor',
  enlaceEditar: null,
  focusIp: false,
  radiosTorre: () => []
})

const emit = defineEmits<{
  (e: 'cerrar'): void
  (e: 'actualizado', payload?: { torre?: string }): void
}>()

const modoActual = ref<'monitor' | 'formulario' | 'torre' | 'eliminar'>(props.modoInicial)
const tabMovil = ref<'radios' | 'espectro'>('radios')
const cargando = ref(false)
const torreActual = ref(props.torreInicial || 'TORRE PLAYON')
const busquedaTorreInput = ref(props.torreInicial || 'TORRE PLAYON')
const dropdownTorresVisible = ref(false)
const dropdownTorresRef = ref<HTMLElement | null>(null)
const svgContainerRef = ref<HTMLElement | null>(null)
const ipAntenaInputRef = ref<HTMLInputElement | null>(null)

const espectroMaximizado = ref(false)
const busquedaTextoAP = ref('')
const filtroSeveridad = ref<'TODOS' | 'ROJO' | 'NARANJA' | 'VERDE' | 'APAGADO'>('TODOS')
const bandaActiva = ref('TODAS')
const filtrarPorZoom = ref(true)
const rangoPersonalizado = ref<{ min: number; max: number; label: string; tickStep: number } | null>(null)
const radioDestacadoId = ref<string | null>(null)

const anchosDisponibles = [5, 10, 20, 30, 40, 50, 60, 80, 160]

// Toast in-modal
const toastMsg = ref('')
const toastError = ref(false)
let toastTimer: any = null
function notificar(msg: string, esError = false) {
  toastMsg.value = msg
  toastError.value = esError
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastMsg.value = '' }, 3200)
}

// Torres y Radios
const torresLista = ref<Array<{
  nodo_id: string
  nombre: string
  municipio: string
  tipo: string
  total_radios: number
  colisiones_rojo?: number
  advertencias_naranja?: number
}>>([])
const radios = ref<RadioRF[]>(Array.isArray(props.radiosTorre) && props.radiosTorre.length > 0 ? [...props.radiosTorre] : [])
const kpiData = ref<any>(null)

// Modal 1: Crear / Editar AP
const modalFormAPAbierto = ref(false)
const guardandoAP = ref(false)
const formAP = reactive({
  frecuencia_id: '',
  nodo_nombre: '',
  ap_nombre: '',
  canal_mhz: 20,
  frecuencia_mhz: 5500,
  referencia_equipo: '',
  ip_antena: '',
  activo: 'SI'
})

// Modal 2: Nueva Torre
const abrirModalTorre = ref(false)
const guardandoTorre = ref(false)
const formTorre = reactive({
  nombre: '',
  municipio: '',
  tipo: 'TORRES'
})

// Modal 3: Confirmación Eliminar AP
const modalConfirmEliminar = reactive({
  abierto: false,
  frecuenciaId: '',
  apNombre: ''
})

function obtenerIdRadio(r: RadioRF): string {
  return String(r.frecuencia_id || r.radio_id || r.id || '')
}

function obtenerCanal(r: RadioRF): number {
  return Number(r.canal_mhz || r.ancho_mhz || 20)
}

function obtenerIni(r: RadioRF): number {
  if (r.ini_mhz != null) return Number(r.ini_mhz)
  return Number(r.frecuencia_mhz || 0) - obtenerCanal(r) / 2
}

function obtenerFin(r: RadioRF): number {
  if (r.fin_mhz != null) return Number(r.fin_mhz)
  return Number(r.frecuencia_mhz || 0) + obtenerCanal(r) / 2
}

function obtenerRefEquipo(r: RadioRF): string {
  return String((r as any).referencia_equipo || r.tecnologia || 'Radio Estándar')
}

function obtenerIpAntena(r: RadioRF): string {
  return String((r as any).ip_antena || '').trim()
}

function calcularCanalYUnii(frec: number): { canal: string; unii: string } {
  const f = Number(frec || 0)
  if (f <= 0) return { canal: '—', unii: '—' }
  const unii =
    f < 4900 ? 'Sub-4.9G' :
    f < 5150 ? 'UNII-0 / Sub-5G' :
    f < 5250 ? 'UNII-1' :
    f < 5350 ? 'UNII-2A' :
    f <= 5725 ? 'UNII-2C DFS' :
    f <= 5850 ? 'UNII-3' : 'UNII-4 / 5'
  const ch = Math.round((f - 5000) / 5)
  return { canal: ch > 0 && ch < 200 ? `CH ${ch}` : `${f} MHz`, unii }
}

function normalizarUrlAntena(raw: unknown): string {
  let s = String(raw ?? '').trim().replace(/\s+/g, '')
  if (!s) return ''
  if (!/^https?:\/\//i.test(s)) {
    s = 'https://' + s
  }
  if (/^https?:\/\/[^/]+$/i.test(s)) {
    s += '/'
  }
  return s
}

function esIpOUrlAntenaValidaOVacia(raw: unknown): boolean {
  const s = String(raw ?? '').trim()
  if (!s) return true
  if (esIpv4ValidaOVacia(s)) return true
  if (/\s/.test(s)) return false
  try {
    const parsed = new URL(normalizarUrlAntena(s))
    if (!parsed.hostname) return false
    if (/^\d{1,3}(\.\d{1,3}){3}$/.test(parsed.hostname)) {
      return esIpv4ValidaOVacia(parsed.hostname)
    }
    return /^[a-zA-Z0-9.-]+$/.test(parsed.hostname)
  } catch {
    return false
  }
}

function abrirAntenaAP(r: RadioRF) {
  const url = normalizarUrlAntena(obtenerIpAntena(r))
  if (url) {
    window.open(url, '_blank', 'noopener,noreferrer')
  }
}

// Preview en vivo del formulario (UNII + Min/Max + Colisiones en la torre actual)
const previewEspectro = computed(() => {
  const canal = Number(formAP.canal_mhz || 20)
  const frec = Number(formAP.frecuencia_mhz || 0)
  const half = canal / 2
  const ini = frec > 0 ? frec - half : 0
  const fin = frec > 0 ? frec + half : 0

  if (frec <= 0) {
    return {
      iniLabel: '—',
      finLabel: '—',
      uniiBadge: 'Sin frecuencia',
      leftPct: 0,
      widthPct: 0,
      barClass: 'bg-slate-400',
      statusClass: 'text-slate-500',
      icon: 'info',
      mensaje: 'Ingresa frecuencia o usa "Sugerir libre".'
    }
  }

  const { canal: chStr, unii } = calcularCanalYUnii(frec)
  const minScale = 4900
  const rangeScale = 6400 - 4900
  const leftPct = Math.max(0, Math.min(100, ((ini - minScale) / rangeScale) * 100))
  const widthPct = Math.max(3.5, Math.min(100 - leftPct, ((fin - ini) / rangeScale) * 100))

  const editId = String(formAP.frecuencia_id || '')
  const choques = radios.value.filter(e => {
    if (!e.esta_activo || obtenerIdRadio(e) === editId) return false
    const i2 = obtenerIni(e)
    const fx2 = obtenerFin(e)
    return ini < fx2 && fin > i2
  })

  if (choques.length > 0) {
    const exacto = choques.some(e => Math.abs(Number(e.frecuencia_mhz) - frec) < 10)
    const resumen = choques
      .slice(0, 2)
      .map(x => `${x.ap_nombre || x.ap_ptp_nombre} (${x.frecuencia_mhz}M)`)
      .join(', ')
    return {
      iniLabel: `${ini} MHz`,
      finLabel: `${fin} MHz`,
      uniiBadge: `${unii} • ${chStr}`,
      leftPct: Number(leftPct.toFixed(1)),
      widthPct: Number(widthPct.toFixed(1)),
      barClass: exacto ? 'bg-rose-500' : 'bg-amber-500',
      statusClass: exacto ? 'text-rose-700 font-semibold' : 'text-amber-700 font-semibold',
      icon: 'warning',
      mensaje: `Solapa con ${resumen}`
    }
  }

  return {
    iniLabel: `${ini} MHz`,
    finLabel: `${fin} MHz`,
    uniiBadge: `${unii} • ${chStr}`,
    leftPct: Number(leftPct.toFixed(1)),
    widthPct: Number(widthPct.toFixed(1)),
    barClass: 'bg-emerald-500',
    statusClass: 'text-emerald-700 font-semibold',
    icon: 'check_circle',
    mensaje: 'Canal despejado sin interferencias en esta torre.'
  }
})

function sugerirFrecuenciaLibre() {
  const canal = Number(formAP.canal_mhz || 20)
  const editId = String(formAP.frecuencia_id || '')
  const ocupados = radios.value
    .filter(e => e.esta_activo && obtenerIdRadio(e) !== editId)
    .map(e => ({ ini: obtenerIni(e), fin: obtenerFin(e) }))

  const half = canal / 2
  const step = canal >= 40 ? 20 : 10
  const bandasPreferidas: Array<[number, number]> = [
    [5160, 5330],
    [5490, 5710],
    [5735, 5840],
    [5880, 6200]
  ]

  let libre: number | null = null
  for (let b = 0; b < bandasPreferidas.length && libre === null; b++) {
    for (let f = bandasPreferidas[b][0]; f <= bandasPreferidas[b][1]; f += step) {
      const ini = f - half
      const fin = f + half
      const choca = ocupados.some(o => ini < o.fin && fin > o.ini)
      if (!choca) {
        libre = f
        break
      }
    }
  }

  if (libre !== null) {
    formAP.frecuencia_mhz = libre
  } else {
    notificar(`Espectro saturado en esta torre para BW ${canal} MHz.`, true)
  }
}

// Drag-to-Zoom interactivo en SVG
const dragZoom = reactive({
  activo: false,
  xInicio: 0,
  xActual: 0,
  justDragged: false
})

const dragZoomPreviewLabel = computed(() => {
  if (!svgContainerRef.value) return ''
  const w = svgContainerRef.value.clientWidth || 1000
  const { min, max } = rangoActivo.value
  const f1 = Math.round(min + (Math.min(dragZoom.xInicio, dragZoom.xActual) / w) * (max - min))
  const f2 = Math.round(min + (Math.max(dragZoom.xInicio, dragZoom.xActual) / w) * (max - min))
  return `${f1} - ${f2} MHz (${f2 - f1} MHz)`
})

function iniciarDragZoom(e: PointerEvent) {
  if (e.button !== 0 || !svgContainerRef.value) return
  const target = e.target as HTMLElement | null
  if (target?.closest('button, a, [data-frec-id], .cursor-pointer')) return
  const rect = svgContainerRef.value.getBoundingClientRect()
  dragZoom.activo = true
  dragZoom.xInicio = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
  dragZoom.xActual = dragZoom.xInicio
}

function moverDragZoom(e: PointerEvent) {
  if (!dragZoom.activo || !svgContainerRef.value) return
  const rect = svgContainerRef.value.getBoundingClientRect()
  dragZoom.xActual = Math.max(0, Math.min(rect.width, e.clientX - rect.left))
}

function finalizarDragZoom() {
  if (!dragZoom.activo) return
  dragZoom.activo = false
  if (!svgContainerRef.value) return
  const dx = Math.abs(dragZoom.xActual - dragZoom.xInicio)
  if (dx < 20) return
  const w = svgContainerRef.value.clientWidth || 1000
  const { min, max } = rangoActivo.value
  const f1 = Math.round(min + (Math.min(dragZoom.xInicio, dragZoom.xActual) / w) * (max - min))
  const f2 = Math.round(min + (Math.max(dragZoom.xInicio, dragZoom.xActual) / w) * (max - min))
  if (f2 - f1 >= 15) {
    dragZoom.justDragged = true
    setTimeout(() => { dragZoom.justDragged = false }, 150)
    rangoPersonalizado.value = {
      min: f1,
      max: f2,
      label: `Área (${f1} - ${f2} MHz)`,
      tickStep: calcTickStep(f2 - f1)
    }
  }
}

const torresFiltradas = computed(() => {
  const q = busquedaTorreInput.value.toLowerCase().trim()
  if (!q || q === torreActual.value.toLowerCase()) return torresLista.value
  return torresLista.value.filter(t => t.nombre.toLowerCase().includes(q) || t.municipio.toLowerCase().includes(q))
})

const bandasDisponibles = [
  { id: 'TODAS', btnLabel: 'Todo (4.9-6.4)', label: 'Espectro Completo (4900 - 6400 MHz)', min: 4900, max: 6400, tickStep: 100 },
  { id: 'UNII-0', btnLabel: 'Sub-5G', label: 'Sub-5G / Licenciada (4900 - 5150 MHz)', min: 4900, max: 5150, tickStep: 25 },
  { id: 'UNII-1-2A', btnLabel: 'UNII-1/2A', label: 'UNII-1 / 2A (5150 - 5350 MHz)', min: 5150, max: 5350, tickStep: 20 },
  { id: 'UNII-2C', btnLabel: 'UNII-2C', label: 'UNII-2C DFS (5350 - 5725 MHz)', min: 5350, max: 5725, tickStep: 25 },
  { id: 'UNII-3', btnLabel: 'UNII-3', label: 'UNII-3 Outdoor (5725 - 5850 MHz)', min: 5725, max: 5850, tickStep: 15 },
  { id: 'UNII-5', btnLabel: 'UNII-4/5', label: 'UNII-4 / 5 (5850 - 6400 MHz)', min: 5850, max: 6400, tickStep: 50 }
]

function calcTickStep(span: number) {
  return span <= 80 ? 10 : span <= 160 ? 20 : span <= 300 ? 25 : span <= 600 ? 50 : 100
}

const rangoActivo = computed(() => {
  if (rangoPersonalizado.value) return rangoPersonalizado.value
  if (bandaActiva.value !== 'TODAS') {
    const b = bandasDisponibles.find(x => x.id === bandaActiva.value)
    if (b) return b
  }
  let minReal = 4900
  let maxReal = 6400
  radios.value.forEach(f => {
    const frec = Number(f.frecuencia_mhz || 0)
    if (!frec) return
    const ini = obtenerIni(f)
    const fin = obtenerFin(f)
    if (ini < minReal) minReal = Math.floor((ini - 20) / 50) * 50
    if (fin > maxReal) maxReal = Math.ceil((fin + 20) / 50) * 50
  })
  minReal = Math.max(4000, minReal)
  maxReal = Math.min(7000, maxReal)
  if (minReal === 4900 && maxReal === 6400) return bandasDisponibles[0]
  return {
    id: 'TODAS',
    btnLabel: 'Todo (4.9-6.4)',
    min: minReal,
    max: maxReal,
    label: `Espectro Completo (${minReal} - ${maxReal} MHz)`,
    tickStep: calcTickStep(maxReal - minReal)
  }
})

function handleClickFuera(e: MouseEvent) {
  if (dropdownTorresRef.value && !dropdownTorresRef.value.contains(e.target as Node)) {
    dropdownTorresVisible.value = false
  }
}

function handleEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (modalConfirmEliminar.abierto) { cancelarConfirmEliminar(); return }
  if (modalFormAPAbierto.value) { cerrarModalFormAP(); return }
  if (abrirModalTorre.value) { cerrarModalTorre(); return }
  emit('cerrar')
}

onMounted(async () => {
  document.addEventListener('click', handleClickFuera)
  document.addEventListener('keydown', handleEscape)

  if (modoActual.value === 'formulario') {
    abrirFormAP(props.enlaceEditar || null, props.focusIp)
    if (radios.value.length === 0) {
      await cargarDatosTorre(torreActual.value)
    }
    return
  }
  if (modoActual.value === 'torre') {
    abrirModalNuevaTorre()
    return
  }
  if (modoActual.value === 'eliminar' && props.enlaceEditar) {
    solicitarEliminarRadio(props.enlaceEditar)
    return
  }

  await cargarTorres()
  await cargarDatosTorre(torreActual.value)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickFuera)
  document.removeEventListener('keydown', handleEscape)
  clearTimeout(toastTimer)
})

async function cargarTorres() {
  try {
    const res = await api.getTorresRF()
    if (res?.ok && Array.isArray(res.torres) && res.torres.length > 0) {
      torresLista.value = res.torres
    }
  } catch (_) {}
}

async function cargarDatosTorre(nombre: string) {
  cargando.value = true
  torreActual.value = nombre
  busquedaTorreInput.value = nombre
  dropdownTorresVisible.value = false
  try {
    const res = await api.getFrecuenciasEspectro(nombre)
    radios.value = res.radios || []
    kpiData.value = (res as any).kpis || null
  } catch (err) {
    console.error('Error cargando espectro RF:', err)
    notificar('Error cargando espectro RF', true)
  } finally {
    cargando.value = false
  }
}

async function sincronizarTorre() {
  await cargarTorres()
  await cargarDatosTorre(torreActual.value)
  notificar('Espectro RF sincronizado correctamente')
}

function seleccionarTorre(nombre: string) {
  resetearZoom()
  cargarDatosTorre(nombre)
}

function seleccionarBanda(id: string) {
  bandaActiva.value = id
  rangoPersonalizado.value = null
}

function resetearZoom() {
  bandaActiva.value = 'TODAS'
  rangoPersonalizado.value = null
}

function enfocarRadioDesdeEspectro(id: string) {
  if (dragZoom.justDragged) return
  tabMovil.value = 'radios'
  radioDestacadoId.value = id
  nextTick(() => {
    const el = document.getElementById('card_rf_' + id)
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  })
  setTimeout(() => {
    if (radioDestacadoId.value === id) radioDestacadoId.value = null
  }, 2400)
}

async function conmutarEstadoRadio(r: RadioRF) {
  try {
    const res = await api.toggleRadioRF(obtenerIdRadio(r))
    if (!res.ok) return notificar(res.error || 'No se pudo cambiar estado del radio', true)
    notificar(res.mensaje || 'Estado eléctrico actualizado')
    await cargarDatosTorre(torreActual.value)
    emit('actualizado', { torre: torreActual.value })
  } catch (err: any) {
    notificar(err.message || 'Error cambiando estado del radio', true)
  }
}

function abrirFormAP(r: RadioRF | null, focusIpField = false) {
  if (r) {
    formAP.frecuencia_id = obtenerIdRadio(r)
    formAP.nodo_nombre = r.nodo_nombre || torreActual.value
    formAP.ap_nombre = r.ap_nombre || r.ap_ptp_nombre || ''
    formAP.canal_mhz = obtenerCanal(r)
    formAP.frecuencia_mhz = Number(r.frecuencia_mhz || 5500)
    formAP.referencia_equipo = (r as any).referencia_equipo || r.tecnologia || ''
    formAP.ip_antena = (r as any).ip_antena || ''
    formAP.activo = (r.esta_activo === false || String(r.activo || 'SI').toUpperCase() === 'NO') ? 'NO' : 'SI'
  } else {
    formAP.frecuencia_id = ''
    formAP.nodo_nombre = torreActual.value
    formAP.ap_nombre = ''
    formAP.canal_mhz = 20
    formAP.frecuencia_mhz = 5500
    formAP.referencia_equipo = ''
    formAP.ip_antena = ''
    formAP.activo = 'SI'
  }
  modalFormAPAbierto.value = true
  if (focusIpField) {
    nextTick(() => {
      ipAntenaInputRef.value?.focus()
      ipAntenaInputRef.value?.select()
    })
  }
}

function cerrarModalFormAP() {
  modalFormAPAbierto.value = false
  if (modoActual.value !== 'monitor') {
    emit('cerrar')
  }
}

async function guardarEnlaceAP() {
  guardandoAP.value = true
  try {
    if (!esIpOUrlAntenaValidaOVacia(formAP.ip_antena)) {
      throw new Error('IP o URL de antena inválida (ej. 172.16.96.2 o http://172.16.96.2:8080)')
    }
    const res = await api.guardarFrecuenciaRF({
      frecuencia_id: formAP.frecuencia_id || undefined,
      nodo_nombre: formAP.nodo_nombre.trim().toUpperCase(),
      ap_nombre: formAP.ap_nombre.trim().toUpperCase(),
      canal_mhz: Number(formAP.canal_mhz || 20),
      frecuencia_mhz: Number(formAP.frecuencia_mhz || 0),
      referencia_equipo: formAP.referencia_equipo.trim(),
      ip_antena: formAP.ip_antena.trim(),
      activo: formAP.activo
    })
    if (!res.ok) return notificar(res.error || 'Error guardando enlace', true)
    const nodoGuardado = formAP.nodo_nombre.trim().toUpperCase()
    modalFormAPAbierto.value = false
    notificar(res.mensaje || 'Frecuencia guardada exitosamente')
    emit('actualizado', { torre: nodoGuardado })
    if (modoActual.value !== 'monitor') {
      emit('cerrar')
      return
    }
    await cargarTorres()
    await cargarDatosTorre(nodoGuardado)
  } catch (err: any) {
    notificar(err.message || 'Error guardando enlace', true)
  } finally {
    guardandoAP.value = false
  }
}

function solicitarEliminarRadio(r: RadioRF) {
  modalConfirmEliminar.frecuenciaId = obtenerIdRadio(r)
  modalConfirmEliminar.apNombre = r.ap_nombre || r.ap_ptp_nombre || obtenerIdRadio(r)
  modalConfirmEliminar.abierto = true
}

function abrirConfirmacionEliminarDesdeForm() {
  if (!formAP.frecuencia_id) return
  modalConfirmEliminar.frecuenciaId = formAP.frecuencia_id
  modalConfirmEliminar.apNombre = formAP.ap_nombre || formAP.frecuencia_id
  modalConfirmEliminar.abierto = true
}

function cancelarConfirmEliminar() {
  modalConfirmEliminar.abierto = false
  if (modoActual.value === 'eliminar') {
    emit('cerrar')
  }
}

async function confirmarEliminarAP() {
  if (!modalConfirmEliminar.frecuenciaId) return
  guardandoAP.value = true
  try {
    const res = await api.eliminarRadioRF(modalConfirmEliminar.frecuenciaId)
    if (!res.ok) return notificar(res.error || 'No se pudo eliminar el enlace', true)
    modalConfirmEliminar.abierto = false
    modalFormAPAbierto.value = false
    notificar('Enlace eliminado del espectro')
    emit('actualizado', { torre: torreActual.value })
    if (modoActual.value !== 'monitor') {
      emit('cerrar')
      return
    }
    await cargarTorres()
    await cargarDatosTorre(torreActual.value)
  } catch (err: any) {
    notificar(err.message || 'Error eliminando enlace', true)
  } finally {
    guardandoAP.value = false
  }
}

function abrirModalNuevaTorre() {
  formTorre.nombre = ''
  formTorre.municipio = ''
  formTorre.tipo = 'TORRES'
  dropdownTorresVisible.value = false
  abrirModalTorre.value = true
}

function cerrarModalTorre() {
  abrirModalTorre.value = false
  if (modoActual.value === 'torre') {
    emit('cerrar')
  }
}

async function guardarNuevaTorre() {
  guardandoTorre.value = true
  try {
    const res = await api.crearTorreRF({
      nombre: formTorre.nombre,
      municipio: formTorre.municipio,
      tipo: formTorre.tipo
    })
    if (!res.ok) return notificar(res.error || 'No se pudo crear la torre', true)
    abrirModalTorre.value = false
    const nombreCreado = (res.nombre || formTorre.nombre).trim().toUpperCase()
    notificar(`Torre ${nombreCreado} creada con éxito`)
    emit('actualizado', { torre: nombreCreado })
    if (modoActual.value === 'torre') {
      torreActual.value = nombreCreado
      radios.value = []
      modoActual.value = 'formulario'
      abrirFormAP(null)
      return
    }
    await cargarTorres()
    await cargarDatosTorre(nombreCreado)
    abrirFormAP(null)
  } catch (err: any) {
    notificar(err.message || 'Error creando torre', true)
  } finally {
    guardandoTorre.value = false
  }
}

// Micro KPIs
const radiosActivosCount = computed(() => radios.value.filter(r => r.esta_activo).length)
const kpiColisionesCriticas = computed(() => kpiData.value?.criticas ?? radios.value.filter(r => r.nivel_alerta === 'ROJO').length)
const kpiColisionesLeves = computed(() => kpiData.value?.leves ?? radios.value.filter(r => r.nivel_alerta === 'NARANJA').length)
const kpiLimpios = computed(() => kpiData.value?.limpios ?? radios.value.filter(r => r.nivel_alerta === 'VERDE').length)
const kpiApagados = computed(() => kpiData.value?.apagados ?? radios.value.filter(r => !r.esta_activo).length)

const anchoBandaOcupado = computed(() => {
  if (kpiData.value?.ocupadoMhz != null) return kpiData.value.ocupadoMhz
  return radios.value.filter(r => r.esta_activo).reduce((acc, r) => acc + obtenerCanal(r), 0)
})

// Filtrado de radios
const radiosFiltrados = computed(() => {
  const sev = filtroSeveridad.value
  const q = busquedaTextoAP.value.toLowerCase().trim()
  const cfg = rangoActivo.value
  const aplicarFiltroZona = filtrarPorZoom.value && (bandaActiva.value !== 'TODAS' || !!rangoPersonalizado.value)

  return radios.value.filter(r => {
    if (sev === 'ROJO' && r.nivel_alerta !== 'ROJO') return false
    if (sev === 'NARANJA' && r.nivel_alerta !== 'NARANJA') return false
    if (sev === 'VERDE' && r.nivel_alerta !== 'VERDE') return false
    if (sev === 'APAGADO' && r.esta_activo) return false

    if (aplicarFiltroZona && cfg) {
      const ini = obtenerIni(r)
      const fin = obtenerFin(r)
      if (fin < cfg.min || ini > cfg.max) return false
    }

    if (q) {
      const nom = (r.ap_nombre || r.ap_ptp_nombre || '').toLowerCase()
      const refEq = String((r as any).referencia_equipo || r.tecnologia || '').toLowerCase()
      const ip = String((r as any).ip_antena || '').toLowerCase()
      const match =
        nom.includes(q) ||
        String(r.frecuencia_mhz).includes(q) ||
        String(obtenerCanal(r)).includes(q) ||
        refEq.includes(q) ||
        ip.includes(q)
      if (!match) return false
    }
    return true
  })
})

// SVG AirView 5 GHz (1:1 Views_Frecuencias_AirViewSVG)
const svgWidth = computed(() => (espectroMaximizado.value ? 1600 : 1200))
const bandTopH = 22
const alturasCampana = computed(() => (espectroMaximizado.value ? [84, 108, 128, 96, 118] : [54, 72, 90, 62, 82]))
const maxDomoH = computed(() => Math.max(...alturasCampana.value))

function toX(frec: number) {
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max
  const range = Math.max(1, maxF - minF)
  return Math.max(16, Math.min(svgWidth.value - 16, ((frec - minF) / range) * svgWidth.value))
}

const layoutCampanas = computed(() => {
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max
  const esMax = espectroMaximizado.value
  const isZoomed = bandaActiva.value !== 'TODAS' || !!rangoPersonalizado.value

  const visibles = radiosFiltrados.value.filter(r => obtenerFin(r) >= minF && obtenerIni(r) <= maxF)
  const ordenados = [...visibles].sort((a, b) => Number(a.frecuencia_mhz || 0) - Number(b.frecuencia_mhz || 0))

  const maxTiers = 24
  const tierStep = 23
  const badgeH = 20
  const minPaddingX = 6
  const xOffsets = [0, -24, 24, -48, 48, -72, 72, -96, 96]
  const placedLabels: Array<{ left: number; right: number; tier: number }> = []
  let maxTierUsed = 0

  const items = ordenados.map((r, i) => {
    const canal = obtenerCanal(r)
    const frec = Number(r.frecuencia_mhz || 5180)
    const xIni = toX(obtenerIni(r))
    const xFin = toX(obtenerFin(r))
    const xMid = toX(frec)
    const wReal = Math.max(1, xFin - xIni)
    const wDomo = Math.max(isZoomed ? 46 : (esMax ? 34 : 26), wReal * 1.35)
    const hDomo = alturasCampana.value[i % alturasCampana.value.length]

    const { canal: chStr } = calcularCanalYUnii(frec)
    const compacto = !isZoomed && ordenados.length >= 22
    const maxChars = compacto ? 10 : 14
    const nombreCorto = (r.ap_nombre || r.ap_ptp_nombre || '').replace(/^(AP|PTP)\s+/i, '').slice(0, maxChars)
    const badgeW = compacto
      ? Math.max(66, Math.min(88, nombreCorto.length * 6.0 + 18))
      : Math.max(76, Math.min(112, nombreCorto.length * 6.4 + 22))

    let elegidoTier = -1
    let elegidoLeft = Math.max(6, Math.min(svgWidth.value - badgeW - 6, xMid - badgeW / 2))

    for (let t = 0; t < maxTiers && elegidoTier < 0; t++) {
      for (let oi = 0; oi < xOffsets.length; oi++) {
        const candLeft = Math.max(6, Math.min(svgWidth.value - badgeW - 6, (xMid + xOffsets[oi]) - badgeW / 2))
        const candRight = candLeft + badgeW
        const choca = placedLabels.some(l => l.tier === t && candLeft < l.right + minPaddingX && candRight > l.left - minPaddingX)
        if (!choca) {
          elegidoTier = t
          elegidoLeft = candLeft
          break
        }
      }
    }
    if (elegidoTier < 0) elegidoTier = maxTiers - 1
    if (elegidoTier > maxTierUsed) maxTierUsed = elegidoTier
    placedLabels.push({ left: elegidoLeft, right: elegidoLeft + badgeW, tier: elegidoTier })

    return { r, canal, frec, xMid, wDomo, hDomo, chStr, nombreCorto, badgeW, badgeLeft: elegidoLeft, tier: elegidoTier }
  })

  return { items, maxTierUsed, tierStep, badgeH }
})

const svgHeight = computed(() => {
  const { maxTierUsed, tierStep, badgeH } = layoutCampanas.value
  const labelZoneH = (maxTierUsed + 1) * tierStep + badgeH + 14
  const minSvgH = espectroMaximizado.value ? 340 : 245
  return Math.max(minSvgH, bandTopH + labelZoneH + maxDomoH.value + 34)
})

const yBase = computed(() => svgHeight.value - 30)

const dbmGuides = computed(() => [
  { label: '-45 dBm', y: yBase.value - maxDomoH.value },
  { label: '-65 dBm', y: yBase.value - Math.round(maxDomoH.value * 0.66) },
  { label: '-85 dBm', y: yBase.value - Math.round(maxDomoH.value * 0.32) }
])

const bandasSvg = computed(() => {
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max
  const bandas = [
    { id: 'UNII-0', nombre: 'Sub-5G (4900-5150)', f1: Math.min(minF, 4900), f2: 5150, bg: 'rgba(243, 232, 255, 0.40)', headerBg: '#ede9fe', textCol: '#6d28d9', borderCol: '#ddd6fe' },
    { id: 'UNII-1-2A', nombre: 'UNII-1/2A (5150-5350)', f1: 5150, f2: 5350, bg: 'rgba(240, 249, 255, 0.55)', headerBg: '#e0f2fe', textCol: '#0369a1', borderCol: '#bae6fd' },
    { id: 'UNII-2C', nombre: 'UNII-2C DFS (5350-5725)', f1: 5350, f2: 5725, bg: 'rgba(241, 245, 249, 0.65)', headerBg: '#e2e8f0', textCol: '#0B132B', borderCol: '#cbd5e1' },
    { id: 'UNII-3', nombre: 'UNII-3 (5.72-5.85)', f1: 5725, f2: 5850, bg: 'rgba(255, 251, 235, 0.55)', headerBg: '#fef3c7', textCol: '#b45309', borderCol: '#fde68a' },
    { id: 'UNII-5', nombre: 'UNII-4 / 5 (5850-6400)', f1: 5850, f2: Math.max(maxF, 6400), bg: 'rgba(236, 253, 245, 0.55)', headerBg: '#d1fae5', textCol: '#047857', borderCol: '#a7f3d0' }
  ]
  return bandas
    .filter(b => b.f2 > minF && b.f1 < maxF)
    .map(b => {
      const x1 = toX(Math.max(b.f1, minF))
      const x2 = toX(Math.min(b.f2, maxF))
      return { ...b, x1, w: Math.max(1, x2 - x1) }
    })
})

const ticksFrecuencia = computed(() => {
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max
  const step = rangoActivo.value.tickStep || calcTickStep(maxF - minF)
  const ticks = []
  const start = Math.ceil(minF / step) * step
  for (let f = start; f <= maxF; f += step) {
    ticks.push({ frec: f, x: toX(f) })
  }
  return ticks
})

const campanasSvg = computed(() => {
  const { items, tierStep, badgeH } = layoutCampanas.value
  return items.map(({ r, canal, frec, xMid, wDomo, hDomo, chStr, nombreCorto, badgeW, badgeLeft, tier }) => {
    const xLeft = xMid - wDomo / 2
    const xRight = xMid + wDomo / 2
    const yTop = yBase.value - hDomo
    const badgeY = Math.max(bandTopH + 4, yBase.value - maxDomoH.value - badgeH - 10 - tier * tierStep)
    const labelAnchorX = badgeLeft + badgeW / 2

    const cp1x = xLeft + wDomo * 0.30
    const cp1y = yTop + (yBase.value - yTop) * 0.06
    const cp2x = xRight - wDomo * 0.30
    const cp2y = yTop + (yBase.value - yTop) * 0.06
    const pathD = `M ${xLeft.toFixed(1)} ${yBase.value} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${xRight.toFixed(1)} ${yBase.value} Z`

    let strokeCol = '#059669'
    let fillGrad = 'url(#gradAirViewVerdeModal)'
    let labelText = '#065f46'
    if (!r.esta_activo) {
      strokeCol = '#64748b'
      fillGrad = 'url(#gradAirViewGrisModal)'
      labelText = '#475569'
    } else if (r.nivel_alerta === 'ROJO') {
      strokeCol = '#e11d48'
      fillGrad = 'url(#gradAirViewRojoModal)'
      labelText = '#9f1239'
    } else if (r.nivel_alerta === 'NARANJA') {
      strokeCol = '#d97706'
      fillGrad = 'url(#gradAirViewAmbarModal)'
      labelText = '#92400e'
    }

    return {
      id: obtenerIdRadio(r),
      apNombre: r.ap_nombre || r.ap_ptp_nombre || '',
      nivelAlerta: r.nivel_alerta || 'VERDE',
      chStr,
      pathD,
      strokeCol,
      fillGrad,
      labelText,
      labelX: badgeLeft,
      labelY: badgeY,
      labelW: badgeW,
      labelShort: nombreCorto,
      labelAnchorX,
      xMid,
      yTop,
      frec,
      canal
    }
  })
})

function calcularMiniLeft(r: RadioRF) {
  const minScale = 4900
  const rangeScale = 1500
  return Math.max(0, Math.min(100, ((obtenerIni(r) - minScale) / rangeScale) * 100))
}

function calcularMiniWidth(r: RadioRF) {
  const minScale = 4900
  const rangeScale = 1500
  const left = calcularMiniLeft(r)
  return Math.max(3.5, Math.min(100 - left, ((obtenerFin(r) - obtenerIni(r)) / rangeScale) * 100))
}

function obtenerBadgeColisionClase(r: RadioRF) {
  if (!r.esta_activo) return 'bg-slate-100 text-slate-600 border-slate-200'
  if (r.nivel_alerta === 'ROJO') return 'bg-rose-50 text-rose-700 border-rose-200'
  if (r.nivel_alerta === 'NARANJA') return 'bg-amber-50 text-amber-700 border-amber-200'
  return 'bg-emerald-50 text-emerald-700 border-emerald-200'
}

function obtenerDotColisionClase(r: RadioRF) {
  if (!r.esta_activo) return 'bg-slate-400'
  if (r.nivel_alerta === 'ROJO') return 'bg-rose-500'
  if (r.nivel_alerta === 'NARANJA') return 'bg-amber-500'
  return 'bg-emerald-500'
}
</script>
