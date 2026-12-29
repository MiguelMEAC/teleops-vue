<template>
  <div 
    class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 z-[9000]"
    @click.self="$emit('cerrar')"
  >
    <div 
      class="bg-white w-full sm:max-w-6xl h-full sm:h-auto sm:max-h-[94vh] sm:rounded-2xl shadow-2xl border border-slate-200 border-t-4 border-t-[#FF5E14] flex flex-col overflow-hidden text-slate-800 animate-in fade-in zoom-in-95 duration-150 relative"
    >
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

      <!-- 1. HEADER COMPACTO RESPONSIVE (LIGHT CORPORATIVO) -->
      <div class="px-3.5 sm:px-5 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
        <div class="flex items-center gap-2.5 min-w-0">
          <div class="w-8 h-8 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF5E14] shrink-0">
            <span class="material-symbols-outlined text-[18px]">cell_tower</span>
          </div>
          <div class="min-w-0">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="px-1.5 py-0.2 rounded text-[9px] font-data-mono font-bold uppercase bg-orange-50 text-[#FF5E14] border border-orange-200">
                OCA TICS &bull; 5 GHz NOC
              </span>
              <h2 class="text-xs sm:text-base font-bold font-['Space_Grotesk',sans-serif] text-slate-900 tracking-tight truncate max-w-[200px] sm:max-w-none">
                Torre: <span class="text-sky-700 font-data-mono">{{ torreActual }}</span>
              </h2>
              <span
                v-if="kpiColisionesCriticas > 0"
                class="max-sm:hidden inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-data-mono font-semibold bg-rose-50 text-rose-700 border border-rose-200 items-center gap-1"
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
                v-else-if="radios.length > 0"
                class="max-sm:hidden inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-data-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 items-center gap-1"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                <span>Espectro Limpio</span>
              </span>
            </div>
          </div>
        </div>

        <div class="flex items-center gap-1.5 shrink-0">
          <button 
            type="button" 
            @click="sincronizarTorre"
            class="bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs px-2.5 py-1 rounded-lg flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
            title="Sincronizar telemetría de espectro"
          >
            <span class="material-symbols-outlined text-[15px] text-slate-500" :class="{ 'animate-spin': cargando }">sync</span>
            <span class="hidden md:inline text-[11px]">Sync</span>
          </button>
          <button 
            type="button" 
            @click="abrirModalNuevaTorre"
            class="max-sm:hidden inline-flex bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs px-2.5 py-1 rounded-lg items-center gap-1 cursor-pointer transition-colors shadow-2xs"
          >
            <span>+ Torre</span>
          </button>
          <button 
            type="button" 
            @click="abrirFormAP(null)"
            class="bg-[#FF5E14] hover:bg-[#ea580c] text-white text-xs px-2.5 py-1 rounded-lg flex items-center gap-1 shadow-xs cursor-pointer font-semibold transition-all active:scale-95"
          >
            <span class="material-symbols-outlined text-[15px]">add</span>
            <span>AP</span>
          </button>
          <button 
            type="button" 
            class="w-7 h-7 rounded-lg bg-slate-100 hover:bg-rose-50 hover:text-rose-600 text-slate-500 flex items-center justify-center cursor-pointer transition-colors ml-1" 
            @click="$emit('cerrar')" 
            title="Cerrar modal (Esc)"
          >
            <span class="material-symbols-outlined text-[17px]">close</span>
          </button>
        </div>
      </div>

      <!-- 2. SUB-BARRA: BUSCADOR DE TORRE REACTIVO + MICRO-KPIS (LIGHT) -->
      <div class="p-2.5 sm:p-3 bg-slate-50 border-b border-slate-200 shrink-0 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
        <!-- Selector de Torre con buscador -->
        <div class="w-full sm:w-80 relative" ref="dropdownTorresRef">
          <div class="relative">
            <input 
              type="text" 
              v-model="busquedaTorreInput"
              @focus="dropdownTorresVisible = true"
              class="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 pr-8 text-xs font-semibold font-data-mono text-slate-800 placeholder:text-slate-400 shadow-2xs focus:ring-2 focus:ring-[#FF5E14] focus:outline-none"
              placeholder="Escribe para buscar torre o nodo..." 
              autocomplete="off"
            />
            <span class="material-symbols-outlined text-[18px] absolute right-2 top-1.5 text-slate-400 pointer-events-none">expand_more</span>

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
                  <span class="text-[10px] px-1.5 py-0.2 rounded bg-slate-100 text-slate-600 font-data-mono ml-1">{{ torre.tipo || 'TORRE' }}</span>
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

        <!-- Quick KPI Cards Grid: 4 Columnas Compactas -->
        <div class="grid grid-cols-4 gap-1.5 w-full sm:w-auto font-data-mono text-center">
          <div class="bg-white border border-slate-200 rounded-lg py-1 px-2 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-slate-500 block leading-tight">Radios</span>
            <span class="text-xs font-bold text-slate-800 leading-tight">
              <span>{{ radiosActivosCount }}</span>/<span class="text-slate-400 font-normal">{{ radios.length }}</span>
            </span>
          </div>
          <div class="bg-rose-50 border border-rose-200 rounded-lg py-1 px-2 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-rose-700 block leading-tight">Críticas</span>
            <span class="text-xs font-extrabold text-rose-700 leading-tight">{{ kpiColisionesCriticas }}</span>
          </div>
          <div class="bg-amber-50 border border-amber-200 rounded-lg py-1 px-2 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-amber-700 block leading-tight">Leves</span>
            <span class="text-xs font-extrabold text-amber-700 leading-tight">{{ kpiColisionesLeves }}</span>
          </div>
          <div class="bg-sky-50 border border-sky-200 rounded-lg py-1 px-2 shadow-2xs">
            <span class="text-[9px] uppercase font-bold text-[#FF5E14] block leading-tight">Ocupado</span>
            <span class="text-xs font-bold text-sky-800 leading-tight">
              <span>{{ anchoBandaOcupado }}</span> <span class="text-[9px] text-slate-500 font-normal">MHz</span>
            </span>
          </div>
        </div>
      </div>

      <!-- 4. CONTENIDO PRINCIPAL SCROLLABLE -->
      <div class="p-2.5 sm:p-4 overflow-y-auto space-y-3 flex-1 bg-slate-50">
        <!-- SECCIÓN 1: ANALIZADOR DE ESPECTRO RF — AIRVIEW -->
        <section class="bg-white rounded-xl border border-slate-200 p-3 sm:p-4 shadow-xs relative text-slate-800 transition-all">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-2 pb-2 border-b border-slate-100">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[18px] text-[#FF5E14]">equalizer</span>
              <h3 class="text-xs font-bold uppercase tracking-wider font-['Space_Grotesk',sans-serif] text-slate-900">
                Analizador de Espectro 5 GHz &mdash; AirView
              </h3>
            </div>
            <div class="flex items-center gap-2 sm:gap-3 text-[10px] font-data-mono text-slate-600 shrink-0 flex-wrap">
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-rose-500"></span> Colisión</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span> Leve</span>
              <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Limpio</span>
              <button 
                type="button" 
                @click="espectroMaximizado = !espectroMaximizado"
                class="ml-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center gap-1.5 cursor-pointer transition-all text-[11px] font-semibold" 
                title="Maximizar / Reducir gráfico"
              >
                <span class="material-symbols-outlined text-[14px]">{{ espectroMaximizado ? 'close_fullscreen' : 'open_in_full' }}</span>
                <span>{{ espectroMaximizado ? 'Reducir' : 'Maximizar' }}</span>
              </button>
            </div>
          </div>

          <!-- BARRA DE BÚSQUEDA Y FILTROS DE ESTADO UNIFICADA -->
          <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-2.5 p-1.5 sm:p-2 rounded-xl bg-slate-50 border border-slate-200/80">
            <div class="relative flex-1">
              <span class="material-symbols-outlined text-[16px] absolute left-2.5 top-2 text-slate-400">search</span>
              <input 
                type="text" 
                v-model="busquedaTextoAP"
                class="w-full h-8 pl-8 pr-3 rounded-lg bg-white border border-slate-200 text-xs font-data-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#FF5E14] transition-colors"
                placeholder="Buscar por AP, frecuencia o canal..."
              />
            </div>

            <!-- Filtros de Severidad -->
            <div class="flex items-center gap-1 overflow-x-auto pb-0.5 text-[10px] font-data-mono shrink-0">
              <button 
                type="button" 
                @click="filtroSeveridad = 'TODOS'"
                class="px-2.5 py-1 rounded-md font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                :class="filtroSeveridad === 'TODOS' ? 'bg-[#FF5E14] text-white' : 'bg-white hover:bg-slate-50 text-slate-700 border border-slate-200'"
              >
                <span>Todos</span> <span class="px-1.5 py-0.2 rounded bg-black/20 text-[9px]">{{ radios.length }}</span>
              </button>
              <button 
                type="button" 
                @click="filtroSeveridad = 'ROJO'"
                class="px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                :class="filtroSeveridad === 'ROJO' ? 'bg-[#FF5E14] text-white font-bold' : 'bg-white hover:bg-slate-50 text-rose-700 border border-slate-200'"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-rose-500"></span> 
                <span>Críticos</span> (<span>{{ kpiColisionesCriticas }}</span>)
              </button>
              <button 
                type="button" 
                @click="filtroSeveridad = 'NARANJA'"
                class="px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                :class="filtroSeveridad === 'NARANJA' ? 'bg-[#FF5E14] text-white font-bold' : 'bg-white hover:bg-slate-50 text-amber-700 border border-slate-200'"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span> 
                <span>Leves</span> (<span>{{ kpiColisionesLeves }}</span>)
              </button>
              <button 
                type="button" 
                @click="filtroSeveridad = 'VERDE'"
                class="px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                :class="filtroSeveridad === 'VERDE' ? 'bg-[#FF5E14] text-white font-bold' : 'bg-white hover:bg-slate-50 text-emerald-700 border border-slate-200'"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> 
                <span>Limpios</span> (<span>{{ kpiLimpios }}</span>)
              </button>
              <button 
                type="button" 
                @click="filtroSeveridad = 'APAGADO'"
                class="px-2 py-1 rounded-md flex items-center gap-1 cursor-pointer transition-colors"
                :class="filtroSeveridad === 'APAGADO' ? 'bg-slate-700 text-white font-bold' : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'"
              >
                <span>OFF</span> (<span>{{ kpiApagados }}</span>)
              </button>
            </div>
          </div>

          <!-- BARRA DE ZOOM POR BANDA UNII -->
          <div class="flex items-center justify-between gap-2 mb-2 text-[10px] font-data-mono flex-wrap">
            <div class="flex items-center gap-1.5 flex-wrap">
              <span class="text-slate-500 font-bold uppercase flex items-center gap-1">
                <span class="material-symbols-outlined text-[13px] text-[#FF5E14]">track_changes</span>
                ZONA:
              </span>
              <button 
                v-for="b in bandasDisponibles" 
                :key="b.id"
                type="button" 
                @click="seleccionarBanda(b.id)"
                class="px-2.5 py-0.5 rounded-lg border font-semibold cursor-pointer transition-all"
                :class="bandaActiva === b.id && !rangoPersonalizado ? 'bg-[#FF5E14] text-white border-[#FF5E14] shadow-2xs' : 'bg-white hover:bg-slate-50 text-slate-600 border-slate-200'"
              >
                {{ b.label }}
              </button>
              <button 
                v-if="rangoPersonalizado"
                type="button" 
                @click="resetearZoom"
                class="px-2 py-0.5 rounded-lg border font-bold text-[10px] bg-sky-50 border-sky-200 text-sky-800 shadow-2xs transition-all inline-flex items-center gap-1 cursor-pointer"
              >
                <span>🔍 {{ rangoPersonalizado.min }} - {{ rangoPersonalizado.max }} MHz</span>
                <span class="text-sky-700 hover:text-slate-900 text-[12px] ml-0.5 font-bold">✕</span>
              </button>
            </div>
            <div class="shrink-0 hidden md:flex items-center gap-2 text-[10px] text-slate-500">
              <span class="flex items-center gap-0.5">
                <span class="material-symbols-outlined text-[13px] text-[#FF5E14]">crop_free</span>
                Arrastra para ampliar
              </span>
              <span class="text-slate-300">|</span>
              <span>Doble clic:</span>
              <span class="text-sky-700 font-semibold cursor-pointer hover:underline" @click="resetearZoom">Restablecer</span>
            </div>
          </div>

          <!-- Inspector de Zona Activa y Switch de Sincronización -->
          <div class="mb-2 p-1.5 sm:p-2 rounded-xl bg-slate-50 border border-slate-200 text-[11px] font-data-mono flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="w-2 h-2 rounded-full bg-[#FF5E14] shrink-0"></span>
              <span class="text-slate-500 font-bold uppercase text-[9px] sm:text-[10px]">Zona:</span>
              <span class="font-bold text-slate-800 truncate">{{ rangoActivo.label }}</span>
              <span class="px-2 py-0.2 rounded-full bg-white border border-slate-300 text-slate-700 text-[10px] font-bold shrink-0">
                {{ radiosEnZonaCount }} Radios en esta zona
              </span>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button 
                type="button" 
                @click="filtrarPorZoom = !filtrarPorZoom"
                class="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg border text-[11px] font-semibold cursor-pointer transition-all shadow-2xs"
                :class="filtrarPorZoom ? 'bg-orange-50 border-orange-300 text-orange-900' : 'bg-slate-100 border-slate-200 text-slate-600'"
                title="Al estar activo, las tarjetas de abajo se sincronizan con la zona que estás mirando en el gráfico"
              >
                <div 
                  class="w-7 h-4 rounded-full p-0.5 transition-colors relative flex items-center"
                  :class="filtrarPorZoom ? 'bg-[#FF5E14]' : 'bg-slate-300'"
                >
                  <div 
                    class="w-3 h-3 bg-white rounded-full shadow-xs transition-transform transform"
                    :class="filtrarPorZoom ? 'translate-x-3' : 'translate-x-0'"
                  ></div>
                </div>
                <span>Filtrar tarjetas por zoom</span>
              </button>
            </div>
          </div>

          <!-- Contenedor del Espectro SVG AirView (con Drag-to-Zoom interactivo) -->
          <div class="w-full overflow-x-auto rounded-xl bg-white border border-slate-200 shadow-xs">
            <div 
              v-if="radios.length === 0 && !cargando"
              class="text-center text-xs text-slate-500 py-10 flex flex-col items-center justify-center gap-2.5 font-data-mono cursor-pointer group"
              @click="abrirFormAP(null)"
            >
              <div class="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF5E14] group-hover:scale-110 transition-transform shadow-xs">
                <span class="material-symbols-outlined text-[24px]">settings_input_antenna</span>
              </div>
              <div class="space-y-0.5 text-center">
                <div class="font-bold text-slate-800 text-sm">Esta infraestructura aún no tiene radios asignados</div>
                <div class="text-xs text-slate-400 font-sans">Haz clic aquí o en el botón para registrar el primer radio AP o PTP</div>
              </div>
              <button type="button" @click.stop="abrirFormAP(null)" class="mt-1 inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-[#FF5E14] hover:bg-orange-600 active:scale-95 text-white font-semibold text-xs shadow-md shadow-orange-500/20 cursor-pointer transition-all">
                <span class="material-symbols-outlined text-[16px]">add</span>
                <span>+ Agregar el primer radio AP/PTP a esta torre</span>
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
            >
              <!-- Overlay visual de selección al arrastrar -->
              <div 
                v-if="dragZoom.activo && Math.abs(dragZoom.xActual - dragZoom.xInicio) > 8"
                class="absolute top-0 bottom-0 bg-[#FF5E14]/15 border-x-2 border-[#FF5E14] pointer-events-none z-20 flex items-start justify-center pt-6"
                :style="{
                  left: Math.min(dragZoom.xInicio, dragZoom.xActual) + 'px',
                  width: Math.abs(dragZoom.xActual - dragZoom.xInicio) + 'px'
                }"
              >
                <span class="px-2 py-0.5 rounded bg-[#FF5E14] text-white font-data-mono text-[10px] font-bold shadow-sm whitespace-nowrap">
                  {{ dragZoomPreviewLabel }}
                </span>
              </div>

              <!-- SVG AIRVIEW RENDERIZADO REACTIVAMENTE (Calco 1:1 Views_Frecuencias_AirViewSVG) -->
              <svg 
                :viewBox="`0 0 ${svgWidth} ${svgHeight}`" 
                width="100%"
                :height="svgHeight"
                class="w-full select-none overflow-visible" 
                :style="{ height: `${svgHeight}px` }"
              >
                <defs>
                  <linearGradient id="gradAirViewVerde" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#10b981" stop-opacity="0.48" />
                    <stop offset="100%" stop-color="#10b981" stop-opacity="0.04" />
                  </linearGradient>
                  <linearGradient id="gradAirViewRojo" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#f43f5e" stop-opacity="0.55" />
                    <stop offset="100%" stop-color="#f43f5e" stop-opacity="0.05" />
                  </linearGradient>
                  <linearGradient id="gradAirViewAmbar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#f59e0b" stop-opacity="0.48" />
                    <stop offset="100%" stop-color="#f59e0b" stop-opacity="0.04" />
                  </linearGradient>
                  <linearGradient id="gradAirViewGris" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stop-color="#64748b" stop-opacity="0.30" />
                    <stop offset="100%" stop-color="#64748b" stop-opacity="0.03" />
                  </linearGradient>
                </defs>

                <rect x="0" y="0" :width="svgWidth" :height="svgHeight" fill="#ffffff" />

                <!-- 1. BANDAS UNII CON ACENTOS CORPORATIVOS -->
                <g v-for="b in bandasSvg" :key="b.id">
                  <rect :x="b.x1" y="0" :width="b.w" :height="yBase" :fill="b.bg" :stroke="b.borderCol" stroke-width="0.75" />
                  <rect :x="b.x1" y="0" :width="b.w" height="20" :fill="b.headerBg" class="cursor-pointer" @click.stop="seleccionarBanda(b.id)" />
                  <text :x="b.x1 + b.w / 2" y="14" text-anchor="middle" font-size="9" font-family="'JetBrains Mono', monospace" font-weight="700" :fill="b.textCol" letter-spacing="0.5" class="cursor-pointer" @click.stop="seleccionarBanda(b.id)">
                    {{ b.nombre }}
                  </text>
                </g>

                <!-- 2. GRID Y TICKS DE FRECUENCIA VERTICALES -->
                <g v-for="t in ticksFrecuencia" :key="t.frec">
                  <line :x1="t.x" y1="20" :x2="t.x" :y2="yBase" stroke="#e2e8f0" stroke-dasharray="2,3" />
                  <line :x1="t.x" :y1="yBase" :x2="t.x" :y2="yBase + 5" stroke="#64748b" stroke-width="1.2" />
                  <text :x="t.x" :y="yBase + 16" text-anchor="middle" font-size="9" font-family="'JetBrains Mono', monospace" fill="#64748b" font-weight="600">
                    {{ t.frec }}
                  </text>
                </g>

                <!-- Línea base sólida horizontal del espectro -->
                <line x1="0" :y1="yBase" :x2="svgWidth" :y2="yBase" stroke="#94a3b8" stroke-width="1.5" />

                <!-- 3. CAMPANAS GAUSSIANAS ARMÓNICAS CON PÍLDORAS BLANCAS ANTI-COLISIÓN -->
                <g 
                  v-for="c in campanasSvg" 
                  :key="c.id" 
                  class="cursor-pointer group transition-opacity hover:opacity-90"
                  @click.stop="enfocarRadioDesdeEspectro(c.id)"
                >
                  <title>{{ c.apNombre }} | {{ c.frec }} MHz | BW: {{ c.canal }} MHz (Clic para enfocar tarjeta)</title>
                  <!-- Envolvente Espectral -->
                  <path :d="c.pathD" :fill="c.fillGrad" :stroke="c.strokeCol" :stroke-width="c.nivelAlerta === 'ROJO' ? '2' : '1.3'" opacity="0.88" />
                  <!-- Eje vertical de frecuencia central -->
                  <line :x1="c.xMid" :y1="c.yTop" :x2="c.xMid" :y2="yBase" :stroke="c.strokeCol" stroke-dasharray="1.5,2.5" stroke-width="0.9" opacity="0.35" />
                  <!-- Baliza luminosa en el pico -->
                  <circle :cx="c.xMid" :cy="c.yTop" r="2.8" :fill="c.strokeCol" />
                  <circle :cx="c.xMid" :cy="c.yTop" r="1.2" fill="#ffffff" />
                  <!-- Línea guía estrictamente vertical (Leader Line) -->
                  <line 
                    v-if="c.leaderLine"
                    :x1="c.xMid" 
                    :y1="c.labelY + 22" 
                    :x2="c.xMid" 
                    :y2="c.yTop" 
                    :stroke="c.strokeCol" 
                    stroke-width="1.2" 
                    stroke-dasharray="2,2" 
                    opacity="0.6"
                  />
                  <!-- Píldora flotante blanca pura -->
                  <g :transform="`translate(${c.labelX.toFixed(1)}, ${c.labelY.toFixed(1)})`">
                    <rect x="0" y="0" :width="c.labelW" height="22" rx="5" fill="#ffffff" :stroke="c.strokeCol" stroke-width="1.2" filter="drop-shadow(0 2px 4px rgba(0,0,0,0.06))" />
                    <circle cx="8" cy="11" r="2.5" :fill="c.strokeCol" />
                    <text x="14" y="9.5" font-size="7.5" font-family="'JetBrains Mono', monospace" font-weight="700" :fill="c.labelText">
                      {{ c.labelShort }}
                    </text>
                    <text x="14" y="18" font-size="6.8" font-family="'JetBrains Mono', monospace" font-weight="600" fill="#64748b">
                      {{ c.frec }}M · {{ c.canal }}M
                    </text>
                  </g>
                </g>
              </svg>
            </div>
          </div>
        </section>

        <!-- SECCIÓN 2: TARJETAS DE RADIOS AP (4 COLUMNAS CARRIER GRADE) -->
        <div class="space-y-2">
          <div class="flex items-center justify-between pb-1 border-b border-slate-200 text-xs font-bold text-slate-800">
            <div class="flex items-center gap-1.5">
              <span class="material-symbols-outlined text-[16px] text-slate-500">router</span>
              <span>Radios AP / PTP</span>
              <span class="px-2 py-0.2 rounded-full bg-slate-200 text-slate-700 text-[10px] font-data-mono font-bold">
                {{ radiosFiltrados.length }} de {{ radios.length }}
              </span>
            </div>
            <span class="text-[10px] font-data-mono text-slate-500 font-normal">
              (Zona: {{ rangoActivo.label }})
            </span>
          </div>

          <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-2.5">
            <div 
              v-for="r in radiosFiltrados" 
              :key="r.frecuencia_id"
              :id="'card_rf_' + r.frecuencia_id"
              class="bg-white rounded-xl border p-3 shadow-xs flex flex-col gap-2 text-left hover:border-[#FF5E14]/50 hover:shadow-md transition-all text-slate-800"
              :class="radioDestacadoId === r.frecuencia_id ? 'border-[#FF5E14] ring-2 ring-[#FF5E14]/30' : 'border-slate-200'"
            >
              <!-- Fila 1: Conmutador Eléctrico REAL, Nombre AP, BW y Editar -->
              <div class="flex items-center justify-between gap-2">
                <div class="flex items-center gap-2 min-w-0">
                  <button
                    type="button"
                    @click="conmutarEstadoRadio(r)"
                    class="w-6 h-6 rounded flex items-center justify-center border font-bold text-[10px] shrink-0 cursor-pointer transition-colors"
                    :class="r.esta_activo ? 'text-emerald-700 bg-emerald-50 hover:bg-emerald-100 border-emerald-200' : 'text-slate-500 bg-slate-100 hover:bg-slate-200 border-slate-200'"
                    :title="r.esta_activo ? 'Radio encendido (clic para apagar)' : 'Radio apagado (clic para encender)'"
                  >
                    <span class="material-symbols-outlined text-[14px]">{{ r.esta_activo ? 'bolt' : 'power_settings_new' }}</span>
                  </button>
                  <span class="font-bold text-xs text-slate-800 truncate" :title="r.ap_nombre">
                    {{ r.ap_nombre }}
                  </span>
                </div>
                <div class="flex items-center gap-1.5 shrink-0">
                  <span class="px-2 py-0.5 rounded-md text-[10px] font-data-mono font-bold bg-slate-100 text-slate-700 border border-slate-200">
                    BW: {{ r.canal_mhz }} MHz
                  </span>
                  <button 
                    type="button" 
                    @click="abrirFormAP(r)"
                    class="w-6 h-6 rounded bg-slate-100 hover:bg-slate-200 text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
                    title="Editar enlace"
                  >
                    <span class="material-symbols-outlined text-[13px]">edit</span>
                  </button>
                </div>
              </div>

              <!-- Fila 2: Posición espectral + Mini-Barra de Espectro -->
              <div class="space-y-1">
                <div class="flex items-center justify-between text-[10px] font-data-mono text-slate-500">
                  <span class="truncate">
                    Posición: <strong class="text-slate-800">{{ r.ini_mhz || (r.frecuencia_mhz - (r.canal_mhz || 20) / 2) }}-{{ r.fin_mhz || (r.frecuencia_mhz + (r.canal_mhz || 20) / 2) }} MHz</strong>
                    <span class="text-[9px] text-slate-400"> ({{ calcularBandaUnii(r.frecuencia_mhz) }})</span>
                  </span>
                  <span 
                    class="font-bold shrink-0 ml-1"
                    :class="!r.esta_activo ? 'text-slate-500' : (r.nivel_alerta === 'ROJO' ? 'text-rose-700' : (r.nivel_alerta === 'NARANJA' ? 'text-amber-700' : 'text-emerald-700'))"
                  >
                    {{ !r.esta_activo ? 'OFF' : (r.nivel_alerta === 'ROJO' ? 'Colisión' : (r.nivel_alerta === 'NARANJA' ? 'Solapado' : 'Limpio')) }}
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
                  <span class="text-[8px] text-slate-400 font-bold block uppercase">Frecuencia</span>
                  <span class="text-xs font-bold text-sky-700">{{ r.frecuencia_mhz }} MHz</span>
                </div>
                <div>
                  <span class="text-[8px] text-slate-400 font-bold block uppercase">Ancho (BW)</span>
                  <span class="text-xs font-bold text-slate-800">{{ r.canal_mhz }} MHz</span>
                </div>
                <div>
                  <span class="text-[8px] text-slate-400 font-bold block uppercase">Banda</span>
                  <span class="text-[10px] font-bold text-orange-600 truncate block">{{ calcularBandaUnii(r.frecuencia_mhz) }}</span>
                </div>
              </div>

              <!-- Fila 4: Referencia Equipo y Badge Diagnóstico -->
              <div class="flex items-center justify-between gap-2 text-xs pt-0.5">
                <span class="text-[10px] text-slate-500 truncate flex items-center gap-1 font-data-mono">
                  <span class="material-symbols-outlined text-[12px] text-slate-400">router</span>
                  <span>{{ (r as any).tecnologia || 'Estándar' }}</span>
                </span>
                <span 
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                  :class="obtenerBadgeColisionClase(r)"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="obtenerDotColisionClase(r)"></span>
                  <span>{{ !r.esta_activo ? 'Apagado' : (r.nivel_alerta === 'ROJO' ? 'Colisión' : (r.nivel_alerta === 'NARANJA' ? 'Solapado' : 'Limpio')) }}</span>
                </span>
              </div>

              <!-- Fila 5: Conflictos si los hay -->
              <div v-if="Array.isArray(r.colisiones) && r.colisiones.length > 0" class="mt-0.5 pt-1.5 border-t border-slate-100 text-[10px] font-data-mono space-y-1">
                <div 
                  v-for="(col, idx) in r.colisiones" 
                  :key="idx"
                  class="flex items-center justify-between text-rose-700 bg-rose-50 px-2 py-1 rounded border border-rose-200"
                >
                  <span class="truncate">⚡ Conflicto con <strong>{{ col.ap_objetivo }}</strong></span>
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
          <span class="w-1.5 h-1.5 rounded-full bg-[#FF5E14]"></span>
          <span class="font-data-mono font-bold text-slate-700">OCATICS</span>
          <span class="text-slate-400">&bull; Master RF Spectrum Suite</span>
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

    <!-- MODAL ANIDADO 1: CREAR / EDITAR ENLACE AP/PTP (Calco 1:1 Views_Frecuencias_Nodos.html) -->
    <div 
      v-if="modalFormAPAbierto" 
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 z-[9990]"
      @click.self="modalFormAPAbierto = false"
    >
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 border-t-4 border-t-[#FF5E14] w-full max-w-lg overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div class="px-4 py-3 bg-slate-50 border-b border-slate-200 text-slate-800 flex items-center justify-between">
          <h3 class="text-sm font-bold font-['Space_Grotesk',sans-serif] text-slate-900 flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px] text-[#FF5E14]">settings_input_antenna</span>
            <span>{{ formAP.frecuencia_id ? `Editar Enlace: ${formAP.ap_nombre}` : 'Nuevo Enlace de Radiofrecuencia' }}</span>
          </h3>
          <button type="button" class="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center" @click="modalFormAPAbierto = false">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <form @submit.prevent="guardarEnlaceAP" class="p-4 space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Torre / Nodo:</label>
            <input type="text" v-model="formAP.nodo_nombre" required class="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 uppercase font-data-mono" placeholder="Ej. TORRE PLAYON" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Nombre del AP / Enlace:</label>
            <input type="text" v-model="formAP.ap_nombre" required class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 uppercase" placeholder="Ej. AP CLIENTES CURITI" />
          </div>
          <div class="grid grid-cols-2 gap-3">
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Ancho de Canal (MHz):</label>
              <select v-model.number="formAP.canal_mhz" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800">
                <option :value="5">5 MHz</option>
                <option :value="10">10 MHz</option>
                <option :value="20">20 MHz</option>
                <option :value="30">30 MHz</option>
                <option :value="40">40 MHz</option>
                <option :value="50">50 MHz</option>
                <option :value="60">60 MHz</option>
                <option :value="80">80 MHz</option>
                <option :value="160">160 MHz</option>
              </select>
            </div>
            <div>
              <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Frecuencia Central (MHz):</label>
              <input type="number" v-model.number="formAP.frecuencia_mhz" required min="4000" max="7000" step="5" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 font-data-mono" placeholder="Ej. 5180" />
            </div>
          </div>
          <div class="grid grid-cols-2 gap-3 bg-slate-50 p-2 rounded-lg border border-slate-200">
            <div>
              <span class="text-[10px] text-slate-500 uppercase font-semibold">Min (MHz):</span>
              <div class="font-data-mono text-xs font-bold text-slate-700">
                {{ formAP.frecuencia_mhz > 0 ? `${formAP.frecuencia_mhz - formAP.canal_mhz / 2} MHz` : '—' }}
              </div>
            </div>
            <div>
              <span class="text-[10px] text-slate-500 uppercase font-semibold">Max (MHz):</span>
              <div class="font-data-mono text-xs font-bold text-slate-700">
                {{ formAP.frecuencia_mhz > 0 ? `${formAP.frecuencia_mhz + formAP.canal_mhz / 2} MHz` : '—' }}
              </div>
            </div>
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Referencia Equipo / Radio:</label>
            <input type="text" v-model="formAP.referencia_equipo" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800" placeholder="Ej. MikroTik NetMetal 5 / Rocket Prism 5AC" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">IP Antena / Gestión (IPv4):</label>
            <input type="text" v-model.trim="formAP.ip_antena" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-data-mono text-slate-800" placeholder="Ej. 10.10.1.25 (opcional)" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Estado Operativo del AP:</label>
            <select v-model="formAP.activo" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800">
              <option value="SI">Activo (Encendido / En Emisión)</option>
              <option value="NO">Inactivo (Apagado / Desactivado)</option>
            </select>
          </div>
          <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
            <button 
              v-if="formAP.frecuencia_id"
              type="button"
              @click="eliminarEnlaceAP"
              :disabled="guardandoAP"
              class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 cursor-pointer"
            >
              <span class="material-symbols-outlined text-[14px]">delete</span>
              <span>Eliminar</span>
            </button>
            <div class="flex items-center gap-2 ml-auto">
              <button type="button" class="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 cursor-pointer" @click="modalFormAPAbierto = false">
                Cancelar
              </button>
              <button type="submit" :disabled="guardandoAP" class="inline-flex items-center justify-center text-xs font-semibold px-4 py-1.5 bg-[#FF5E14] hover:bg-[#ea580c] active:scale-95 text-white rounded-lg shadow-md shadow-[#FF5E14]/20 cursor-pointer transition-all disabled:opacity-50">
                {{ guardandoAP ? 'Guardando...' : 'Guardar Enlace' }}
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>

    <!-- MODAL ANIDADO 2: CREAR NUEVA TORRE / NODO INFRAESTRUCTURA -->
    <div 
      v-if="abrirModalTorre" 
      class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3 z-[9990]"
      @click.self="abrirModalTorre = false"
    >
      <div class="bg-white rounded-2xl shadow-2xl border border-slate-200 border-t-4 border-t-[#FF5E14] w-full max-w-md overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <div class="px-4 py-3 bg-slate-50 border-b border-slate-200 text-slate-800 flex items-center justify-between">
          <h3 class="text-sm font-bold font-['Space_Grotesk',sans-serif] text-slate-900 flex items-center gap-2">
            <span class="material-symbols-outlined text-[18px] text-[#FF5E14]">domain_add</span>
            <span>Nueva Torre / Nodo Infraestructura</span>
          </h3>
          <button type="button" class="text-slate-400 hover:text-slate-700 cursor-pointer flex items-center" @click="abrirModalTorre = false">
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
        <form @submit.prevent="guardarNuevaTorre" class="p-4 space-y-3">
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Nombre de la Torre o Nodo:</label>
            <input type="text" v-model="formTorre.nombre" required class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 uppercase" placeholder="Ej. TORRE LAS PALMAS" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Municipio:</label>
            <input type="text" v-model="formTorre.municipio" required class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800 uppercase" placeholder="Ej. CURITI" />
          </div>
          <div>
            <label class="block text-xs font-bold text-slate-700 uppercase mb-1">Tipo de Infraestructura:</label>
            <select v-model="formTorre.tipo" class="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-xs font-semibold text-slate-800">
              <option value="TORRES">TORRES</option>
              <option value="NODOS">NODOS</option>
              <option value="REBOTES">REBOTES</option>
              <option value="SALTOS">SALTOS</option>
            </select>
          </div>
          <div class="p-2 bg-slate-50 rounded-lg border border-slate-200 text-[11px] text-slate-500 flex items-center gap-1.5">
            <span class="material-symbols-outlined text-[15px] text-amber-500">lightbulb</span>
            <span>Se creará la entidad en <strong>BD_INFRAESTRUCTURA</strong> y luego podrás agregarle sus frecuencias AP/PTP de inmediato.</span>
          </div>
          <div class="pt-2 flex justify-end gap-2">
            <button type="button" class="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 cursor-pointer" @click="abrirModalTorre = false">
              Cancelar
            </button>
            <button type="submit" :disabled="guardandoTorre" class="inline-flex items-center justify-center text-xs font-semibold px-4 py-1.5 bg-[#FF5E14] hover:bg-[#ea580c] active:scale-95 text-white rounded-lg shadow-md shadow-[#FF5E14]/20 cursor-pointer transition-all disabled:opacity-50">
              {{ guardandoTorre ? 'Creando...' : 'Crear Torre y Continuar' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'
import { esIpv4ValidaOVacia } from '@/utils/geoCoords'
import type { RadioRF } from '@/types'

const props = withDefaults(defineProps<{
  torreInicial?: string
}>(), {
  torreInicial: 'TORRE PLAYON'
})

const emit = defineEmits(['cerrar'])

const cargando = ref(false)
const torreActual = ref(props.torreInicial || 'TORRE PLAYON')
const busquedaTorreInput = ref(props.torreInicial || 'TORRE PLAYON')
const dropdownTorresVisible = ref(false)
const dropdownTorresRef = ref<HTMLElement | null>(null)
const svgContainerRef = ref<HTMLElement | null>(null)

const espectroMaximizado = ref(false)
const busquedaTextoAP = ref('')
const filtroSeveridad = ref<'TODOS' | 'ROJO' | 'NARANJA' | 'VERDE' | 'APAGADO'>('TODOS')
const bandaActiva = ref('TODAS')
const filtrarPorZoom = ref(true)
const rangoPersonalizado = ref<{ min: number; max: number; label: string } | null>(null)
const radioDestacadoId = ref<string | null>(null)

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
}>>([
  { nodo_id: 'INF321', nombre: 'TORRE PLAYON', municipio: 'EL PLAYON', tipo: 'TORRE', total_radios: 33, colisiones_rojo: 11, advertencias_naranja: 8 }
])
const radios = ref<RadioRF[]>([])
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

// Drag-to-Zoom interactivo en SVG
const dragZoom = reactive({
  activo: false,
  xInicio: 0,
  xActual: 0
})

const dragZoomPreviewLabel = computed(() => {
  if (!svgContainerRef.value) return ''
  const w = svgContainerRef.value.clientWidth || 1000
  const { min, max } = rangoActivo.value
  const f1 = Math.round(min + (Math.min(dragZoom.xInicio, dragZoom.xActual) / w) * (max - min))
  const f2 = Math.round(min + (Math.max(dragZoom.xInicio, dragZoom.xActual) / w) * (max - min))
  return `${f1} - ${f2} MHz`
})

function iniciarDragZoom(e: PointerEvent) {
  if (e.button !== 0 || !svgContainerRef.value) return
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
  if (f2 - f1 >= 25) {
    rangoPersonalizado.value = { min: f1, max: f2, label: `Área (${f1} - ${f2} MHz)` }
  }
}

const torresFiltradas = computed(() => {
  const q = busquedaTorreInput.value.toLowerCase().trim()
  if (!q || q === torreActual.value.toLowerCase()) return torresLista.value
  return torresLista.value.filter(t => t.nombre.toLowerCase().includes(q) || t.municipio.toLowerCase().includes(q))
})

const bandasDisponibles = [
  { id: 'TODAS', label: '🌐 Todo 5G', min: 5050, max: 6420 },
  { id: 'UNII-1-2A', label: 'UNII-1/2A (5.1-5.35G)', min: 5050, max: 5370 },
  { id: 'UNII-2C', label: 'UNII-2C (5.35-5.7G)', min: 5340, max: 5740 },
  { id: 'UNII-3', label: 'UNII-3 (5.7-5.8G)', min: 5710, max: 5880 },
  { id: 'UNII-5', label: 'UNII-5 (5.9-6.4G)', min: 5850, max: 6420 }
]

const rangoActivo = computed(() => {
  if (rangoPersonalizado.value) return rangoPersonalizado.value
  const b = bandasDisponibles.find(x => x.id === bandaActiva.value) || bandasDisponibles[0]
  return { min: b.min, max: b.max, label: b.id === 'TODAS' ? 'Espectro Completo (5.1 - 6.4 GHz)' : b.label }
})

function handleClickFuera(e: MouseEvent) {
  if (dropdownTorresRef.value && !dropdownTorresRef.value.contains(e.target as Node)) {
    dropdownTorresVisible.value = false
  }
}

function handleEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (modalFormAPAbierto.value) { modalFormAPAbierto.value = false; return }
  if (abrirModalTorre.value) { abrirModalTorre.value = false; return }
  emit('cerrar')
}

onMounted(async () => {
  document.addEventListener('click', handleClickFuera)
  document.addEventListener('keydown', handleEscape)
  await cargarTorres()
  await cargarDatosTorre(torreActual.value)
})

onUnmounted(() => {
  document.removeEventListener('click', handleClickFuera)
  document.removeEventListener('keydown', handleEscape)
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
  radioDestacadoId.value = id
  const el = document.getElementById('card_rf_' + id)
  if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' })
  setTimeout(() => {
    if (radioDestacadoId.value === id) radioDestacadoId.value = null
  }, 2400)
}

async function conmutarEstadoRadio(r: RadioRF) {
  try {
    const res = await api.toggleRadioRF(r.frecuencia_id)
    if (!res.ok) return notificar(res.error || 'No se pudo cambiar estado del radio', true)
    notificar(res.mensaje || 'Estado eléctrico actualizado')
    await cargarDatosTorre(torreActual.value)
  } catch (err: any) {
    notificar(err.message || 'Error cambiando estado del radio', true)
  }
}

function abrirFormAP(r: RadioRF | null) {
  if (r) {
    formAP.frecuencia_id = r.frecuencia_id
    formAP.nodo_nombre = (r as any).nodo_nombre || torreActual.value
    formAP.ap_nombre = r.ap_nombre
    formAP.canal_mhz = Number(r.canal_mhz || 20)
    formAP.frecuencia_mhz = Number(r.frecuencia_mhz || 5500)
    formAP.referencia_equipo = (r as any).tecnologia || ''
    formAP.activo = r.esta_activo ? 'SI' : 'NO'
  } else {
    formAP.frecuencia_id = ''
    formAP.nodo_nombre = torreActual.value
    formAP.ap_nombre = ''
    formAP.canal_mhz = 20
    formAP.frecuencia_mhz = 5500
    formAP.referencia_equipo = 'Rocket Prism 5AC'
    formAP.activo = 'SI'
  }
  modalFormAPAbierto.value = true
}

async function guardarEnlaceAP() {
  guardandoAP.value = true
  try {
    const res = await api.guardarFrecuenciaRF({
      frecuencia_id: formAP.frecuencia_id || undefined,
      nodo_nombre: formAP.nodo_nombre,
      ap_nombre: formAP.ap_nombre,
      canal_mhz: formAP.canal_mhz,
      frecuencia_mhz: formAP.frecuencia_mhz,
      referencia_equipo: formAP.referencia_equipo,
      ip_antena: esIpv4ValidaOVacia(formAP.ip_antena) ? formAP.ip_antena : (() => { throw new Error('IP de antena inválida (usa formato IPv4, ej. 10.10.1.2)') })(),
      activo: formAP.activo
    })
    if (!res.ok) return notificar(res.error || 'Error guardando enlace', true)
    modalFormAPAbierto.value = false
    notificar(res.mensaje || 'Frecuencia guardada exitosamente')
    await cargarTorres()
    await cargarDatosTorre(formAP.nodo_nombre.toUpperCase())
  } catch (err: any) {
    notificar(err.message || 'Error guardando enlace', true)
  } finally {
    guardandoAP.value = false
  }
}

async function eliminarEnlaceAP() {
  if (!formAP.frecuencia_id) return
  guardandoAP.value = true
  try {
    const res = await api.eliminarRadioRF(formAP.frecuencia_id)
    if (!res.ok) return notificar(res.error || 'No se pudo eliminar el enlace', true)
    modalFormAPAbierto.value = false
    notificar('Enlace eliminado del espectro')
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
    const nombreCreado = res.nombre || formTorre.nombre.toUpperCase()
    notificar(`Torre ${nombreCreado} creada con éxito`)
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
  return radios.value.filter(r => r.esta_activo).reduce((acc, r) => acc + Number(r.canal_mhz || 20), 0)
})

// Filtrado de radios
const radiosFiltrados = computed(() => {
  const sev = filtroSeveridad.value
  const q = busquedaTextoAP.value.toLowerCase().trim()
  const cfg = rangoActivo.value

  return radios.value.filter(r => {
    if (sev === 'ROJO' && r.nivel_alerta !== 'ROJO') return false
    if (sev === 'NARANJA' && r.nivel_alerta !== 'NARANJA') return false
    if (sev === 'VERDE' && r.nivel_alerta !== 'VERDE') return false
    if (sev === 'APAGADO' && r.esta_activo) return false

    if (filtrarPorZoom.value && cfg) {
      const canal = Number(r.canal_mhz || 20)
      const frec = Number(r.frecuencia_mhz || 5180)
      const ini = frec - canal / 2
      const fin = frec + canal / 2
      if (fin < cfg.min || ini > cfg.max) return false
    }

    if (q) {
      const match = (r.ap_nombre || '').toLowerCase().includes(q) ||
                    String(r.frecuencia_mhz).includes(q) ||
                    String(r.canal_mhz).includes(q)
      if (!match) return false
    }
    return true
  })
})

const radiosEnZonaCount = computed(() => {
  const cfg = rangoActivo.value
  return radios.value.filter(r => {
    const canal = Number(r.canal_mhz || 20)
    const frec = Number(r.frecuencia_mhz || 5180)
    return (frec + canal / 2) >= cfg.min && (frec - canal / 2) <= cfg.max
  }).length
})

// Dimensiones SVG AirView (Calco 1:1 Views_Frecuencias_AirViewSVG.js.html)
const svgWidth = computed(() => espectroMaximizado.value ? 1600 : 1200)
const svgHeight = computed(() => espectroMaximizado.value ? 340 : 230)
const yBase = computed(() => svgHeight.value - 32)

function toX(frec: number) {
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max
  const range = Math.max(1, maxF - minF)
  return Math.max(16, Math.min(svgWidth.value - 16, ((frec - minF) / range) * svgWidth.value))
}

const bandasSvg = computed(() => {
  const bandas = [
    { id: 'UNII-1-2A', nombre: 'UNII-1 / 2A (5100-5350)', f1: 5050, f2: 5350, bg: 'rgba(240, 249, 255, 0.65)', headerBg: '#e0f2fe', textCol: '#0369a1', borderCol: '#bae6fd' },
    { id: 'UNII-2C', nombre: 'UNII-2C DFS / Ext (5350-5725)', f1: 5350, f2: 5725, bg: 'rgba(238, 242, 255, 0.65)', headerBg: '#e0e7ff', textCol: '#4338ca', borderCol: '#c7d2fe' },
    { id: 'UNII-3', nombre: 'UNII-3 (5725-5850)', f1: 5725, f2: 5850, bg: 'rgba(255, 251, 235, 0.65)', headerBg: '#fef3c7', textCol: '#b45309', borderCol: '#fde68a' },
    { id: 'UNII-5', nombre: 'UNII-5 / 6G (5850-6420)', f1: 5850, f2: 6420, bg: 'rgba(250, 245, 255, 0.65)', headerBg: '#f3e8ff', textCol: '#7e22ce', borderCol: '#e9d5ff' }
  ]
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max

  return bandas
    .filter(b => b.f2 >= minF && b.f1 <= maxF)
    .map(b => {
      const x1 = toX(Math.max(b.f1, minF))
      const x2 = toX(Math.min(b.f2, maxF))
      return { ...b, x1, w: Math.max(1, x2 - x1) }
    })
})

const ticksFrecuencia = computed(() => {
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max
  const span = maxF - minF
  const step = span <= 80 ? 10 : span <= 160 ? 20 : span <= 300 ? 25 : span <= 600 ? 50 : 100
  const ticks = []
  const start = Math.ceil(minF / step) * step
  for (let f = start; f <= maxF; f += step) {
    ticks.push({ frec: f, x: toX(f) })
  }
  return ticks
})

const campanasSvg = computed(() => {
  const minF = rangoActivo.value.min
  const maxF = rangoActivo.value.max
  const esMax = espectroMaximizado.value
  const isZoomed = bandaActiva.value !== 'TODAS' || !!rangoPersonalizado.value

  const visibles = radiosFiltrados.value.filter(r => {
    const canal = Number(r.canal_mhz || 20)
    const frec = Number(r.frecuencia_mhz || 5180)
    const ini = r.ini_mhz != null ? r.ini_mhz : (frec - canal / 2)
    const fin = r.fin_mhz != null ? r.fin_mhz : (frec + canal / 2)
    return fin >= minF && ini <= maxF
  })

  const ordenados = [...visibles].sort((a, b) => Number(a.frecuencia_mhz || 0) - Number(b.frecuencia_mhz || 0))
  const alturas = esMax ? [90, 115, 140, 100, 125] : [60, 80, 100, 70, 90]
  const placedLabels: Array<{ left: number; right: number; tier: number }> = []

  return ordenados.map((r, i) => {
    const canal = Number(r.canal_mhz || 20)
    const frec = Number(r.frecuencia_mhz || 5180)
    const ini = r.ini_mhz != null ? r.ini_mhz : (frec - canal / 2)
    const fin = r.fin_mhz != null ? r.fin_mhz : (frec + canal / 2)
    const xIni = toX(ini)
    const xFin = toX(fin)
    const xMid = toX(frec)
    const wReal = Math.max(1, xFin - xIni)
    const wDomo = Math.max(isZoomed ? 48 : (esMax ? 34 : 26), wReal * 1.35)
    const xLeft = xMid - wDomo / 2
    const xRight = xMid + wDomo / 2

    const hDomo = alturas[i % alturas.length]
    const yTop = yBase.value - hDomo

    // Curva Gaussiana armónica (Cubic Bezier de pendiente suave)
    const cp1x = xLeft + wDomo * 0.32
    const cp1y = yTop + (yBase.value - yTop) * 0.08
    const cp2x = xRight - wDomo * 0.32
    const cp2y = yTop + (yBase.value - yTop) * 0.08
    const pathD = `M ${xLeft.toFixed(1)} ${yBase.value} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${xRight.toFixed(1)} ${yBase.value} Z`

    let strokeCol = '#059669'
    let fillGrad = 'url(#gradAirViewVerde)'
    let labelText = '#065f46'
    if (!r.esta_activo) {
      strokeCol = '#64748b'
      fillGrad = 'url(#gradAirViewGris)'
      labelText = '#475569'
    } else if (r.nivel_alerta === 'ROJO') {
      strokeCol = '#e11d48'
      fillGrad = 'url(#gradAirViewRojo)'
      labelText = '#9f1239'
    } else if (r.nivel_alerta === 'NARANJA') {
      strokeCol = '#d97706'
      fillGrad = 'url(#gradAirViewAmbar)'
      labelText = '#92400e'
    }

    const nombreCorto = (r.ap_nombre || '').replace(/^(AP|PTP)\s+/i, '').slice(0, 13)
    const badgeW = Math.max(76, Math.min(108, nombreCorto.length * 6.6 + 24))
    const badgeH = 22
    const badgeLeft = Math.max(8, Math.min(svgWidth.value - badgeW - 8, xMid - badgeW / 2))
    const badgeRight = badgeLeft + badgeW

    let tier = 0
    const minPadding = 8
    for (let t = 0; t < 6; t++) {
      const collides = placedLabels.some(l => l.tier === t && badgeLeft < l.right + minPadding && badgeRight > l.left - minPadding)
      if (!collides) {
        tier = t
        break
      }
    }
    placedLabels.push({ left: badgeLeft, right: badgeRight, tier })

    const badgeY = Math.max(22, yTop - 12 - (tier * 24))
    const leaderLine = badgeY + badgeH < yTop - 2

    return {
      id: r.frecuencia_id,
      apNombre: r.ap_nombre,
      nivelAlerta: r.nivel_alerta,
      pathD,
      strokeCol,
      fillGrad,
      labelText,
      labelX: badgeLeft,
      labelY: badgeY,
      labelW: badgeW,
      labelShort: nombreCorto,
      leaderLine,
      xMid,
      yTop,
      frec,
      canal
    }
  })
})

function calcularMiniLeft(r: RadioRF) {
  const minScale = 4900, rangeScale = 1500
  const canal = Number(r.canal_mhz || 20)
  const frec = Number(r.frecuencia_mhz || 5180)
  const ini = r.ini_mhz != null ? r.ini_mhz : (frec - canal / 2)
  return Math.max(0, Math.min(100, ((ini - minScale) / rangeScale) * 100))
}

function calcularMiniWidth(r: RadioRF) {
  const minScale = 4900, rangeScale = 1500
  const canal = Number(r.canal_mhz || 20)
  const frec = Number(r.frecuencia_mhz || 5180)
  const ini = r.ini_mhz != null ? r.ini_mhz : (frec - canal / 2)
  const fin = r.fin_mhz != null ? r.fin_mhz : (frec + canal / 2)
  const left = calcularMiniLeft(r)
  return Math.max(3.5, Math.min(100 - left, ((fin - ini) / rangeScale) * 100))
}

function calcularBandaUnii(frec: number) {
  if (frec >= 5050 && frec < 5250) return 'UNII-1'
  if (frec >= 5250 && frec < 5350) return 'UNII-2A'
  if (frec >= 5350 && frec <= 5725) return 'UNII-2C DFS'
  if (frec > 5725 && frec <= 5850) return 'UNII-3'
  return 'UNII-5 / 6G'
}

function obtenerBadgeColisionClase(r: RadioRF) {
  if (!r.esta_activo) return 'bg-slate-100 text-slate-600 border-slate-200'
  if (r.nivel_alerta === 'ROJO') return 'bg-rose-50 text-rose-700 border-rose-200 animate-pulse'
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
