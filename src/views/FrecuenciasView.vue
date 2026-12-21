<template>
  <div class="space-y-4">
    <!-- 1. HEADER COMPACTO RESPONSIVE (LIGHT CORPORATIVO) -->
    <div class="bg-white rounded-2xl border border-slate-200 shadow-2xs p-3.5 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t-4 border-t-[#FF5E14]">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF5E14] shrink-0">
          <Radio class="w-5 h-5" />
        </div>
        <div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="px-1.5 py-0.5 rounded text-[9px] font-mono font-bold uppercase bg-orange-50 text-[#FF5E14] border border-orange-200">
              OCA TICS • 5 GHz NOC
            </span>
            <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-slate-100 text-slate-700 border border-slate-200">
              {{ torresDisponibles.length }} torres · {{ totalRadiosGlobal }} radios
            </span>
            <h1 class="text-base sm:text-lg font-bold font-['Space_Grotesk',sans-serif] text-slate-900 tracking-tight">
              Torre: <span class="text-sky-700 font-mono">{{ torreSeleccionada }}</span>
            </h1>
            <span
              v-if="kpis.criticas > 0"
              class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-rose-50 text-rose-700 border border-rose-200 items-center gap-1.5"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse"></span>
              <span>{{ kpis.criticas }} Críticas</span>
            </span>
            <span
              v-else
              class="inline-flex px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 items-center gap-1"
            >
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>Limpio</span>
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5">Analizador espectral y prevención de interferencias cocanal en enlaces troncales</p>
        </div>
      </div>

      <div class="flex items-center gap-2 shrink-0 self-end sm:self-auto">
        <button
          type="button"
          @click="cargarDatos"
          class="bg-white hover:bg-slate-50 active:scale-95 text-slate-700 border border-slate-200 text-xs px-3 py-1.5 rounded-xl flex items-center gap-1.5 cursor-pointer transition-all shadow-2xs font-semibold"
          title="Sincronizar telemetría espectral"
        >
          <RefreshCw class="w-3.5 h-3.5 text-slate-500" :class="{ 'animate-spin': cargando }" />
          <span>Sync</span>
        </button>
        <button
          type="button"
          class="bg-[#FF5E14] hover:bg-[#ea580c] active:scale-95 text-white text-xs px-3.5 py-1.5 rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer font-bold transition-all"
        >
          <Plus class="w-3.5 h-3.5" />
          <span>+ AP</span>
        </button>
      </div>
    </div>

    <!-- 2. SUB-BARRA: SELECTOR DE TORRE REACTIVO + 4 MICRO-KPIS -->
    <div class="p-3 bg-white rounded-2xl border border-slate-200 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
      <!-- Selector de Torre con Dropdown -->
      <div class="w-full sm:w-80 relative">
        <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-400 mb-1">Nodo / Infraestructura</label>
        <div class="relative">
          <input
            type="text"
            v-model="busquedaTorre"
            @focus="mostrarDropdown = true"
            class="w-full bg-slate-50 border border-slate-300 rounded-xl px-3 py-1.5 pr-8 text-xs font-semibold font-mono text-slate-800 placeholder:text-slate-400 focus:bg-white focus:ring-2 focus:ring-[#FF5E14] focus:outline-none transition-all shadow-2xs"
            placeholder="Seleccionar torre o nodo..."
          />
          <ChevronDown class="w-4 h-4 text-slate-400 absolute right-2.5 top-2.5 pointer-events-none" />
          <div
            v-if="mostrarDropdown"
            class="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100 z-50"
          >
            <div
              v-for="t in torresFiltradas"
              :key="t"
              @click="seleccionarTorre(t)"
              class="px-3 py-2 text-xs font-mono font-medium hover:bg-orange-50 hover:text-[#FF5E14] cursor-pointer transition-colors flex items-center justify-between"
            >
              <span>{{ t }}</span>
              <span v-if="t === torreSeleccionada" class="text-[10px] font-bold text-[#FF5E14]">Activa</span>
            </div>
          </div>
        </div>
      </div>

      <!-- Quick KPI Cards Grid: 4 Columnas Compactas -->
      <div class="grid grid-cols-4 gap-2 w-full sm:w-auto font-mono text-center">
        <div class="bg-slate-50 border border-slate-200 rounded-xl py-1.5 px-2.5 shadow-2xs">
          <span class="text-[9px] uppercase font-bold text-slate-500 block leading-tight">Radios</span>
          <span class="text-xs sm:text-sm font-bold text-slate-800 leading-tight">
            {{ kpis.totalRadios }}/<span class="text-slate-400 font-normal">{{ kpis.totalRadios }}</span>
          </span>
        </div>
        <div class="bg-rose-50 border border-rose-200 rounded-xl py-1.5 px-2.5 shadow-2xs">
          <span class="text-[9px] uppercase font-bold text-rose-700 block leading-tight">Críticas</span>
          <span class="text-xs sm:text-sm font-extrabold text-rose-700 leading-tight">{{ kpis.criticas }}</span>
        </div>
        <div class="bg-amber-50 border border-amber-200 rounded-xl py-1.5 px-2.5 shadow-2xs">
          <span class="text-[9px] uppercase font-bold text-amber-700 block leading-tight">Leves</span>
          <span class="text-xs sm:text-sm font-extrabold text-amber-700 leading-tight">{{ kpis.leves }}</span>
        </div>
        <div class="bg-sky-50 border border-sky-200 rounded-xl py-1.5 px-2.5 shadow-2xs">
          <span class="text-[9px] uppercase font-bold text-sky-700 block leading-tight">Ocupado</span>
          <span class="text-xs sm:text-sm font-bold text-sky-800 leading-tight">
            {{ kpis.ocupadoMhz }} <span class="text-[9px] text-slate-500 font-normal">MHz</span>
          </span>
        </div>
      </div>
    </div>

    <!-- 3. SECCIÓN HERO: ANALIZADOR DE ESPECTRO RF — CAMPANAS AIRVIEW SVG -->
    <section class="bg-white rounded-2xl border border-slate-200 p-3.5 sm:p-5 shadow-2xs relative text-slate-800">
      <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3 pb-2.5 border-b border-slate-100">
        <div class="flex items-center gap-2">
          <Activity class="w-4 h-4 text-[#FF5E14]" />
          <h3 class="text-xs sm:text-sm font-bold uppercase tracking-wider font-['Space_Grotesk',sans-serif] text-slate-900">
            Analizador de Espectro 5 GHz — AirView
          </h3>
        </div>
        <div class="flex items-center gap-3 text-[10px] font-mono text-slate-600 shrink-0 flex-wrap">
          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-rose-500"></span> Colisión</span>
          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-amber-500"></span> Leve</span>
          <span class="flex items-center gap-1"><span class="w-2 h-2 rounded-full bg-emerald-500"></span> Limpio</span>
          <button
            type="button"
            @click="espectroMaximizada = !espectroMaximizada"
            class="ml-1 px-2.5 py-1 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-700 flex items-center gap-1.5 cursor-pointer transition-all text-[11px] font-semibold"
          >
            <Maximize2 v-if="!espectroMaximizada" class="w-3.5 h-3.5" />
            <Minimize2 v-else class="w-3.5 h-3.5" />
            <span>{{ espectroMaximizada ? 'Reducir' : 'Maximizar' }}</span>
          </button>
        </div>
      </div>

      <!-- BARRA DE BÚSQUEDA Y FILTROS DE ESTADO UNIFICADA -->
      <div class="flex flex-col md:flex-row md:items-center justify-between gap-2 mb-3 p-2 rounded-xl bg-slate-50 border border-slate-200/80">
        <div class="relative flex-1">
          <Search class="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
          <input
            type="text"
            v-model="busquedaTexto"
            class="w-full h-8 pl-8 pr-3 rounded-lg bg-white border border-slate-200 text-xs font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-1 focus:ring-[#FF5E14] transition-colors"
            placeholder="Buscar por AP, frecuencia o canal..."
          />
        </div>

        <!-- Filtros de Severidad -->
        <div class="flex items-center gap-1 overflow-x-auto pb-0.5 text-[10px] font-mono shrink-0">
          <button
            type="button"
            @click="filtroActivo = 'TODOS'"
            :class="filtroActivo === 'TODOS' ? 'bg-[#FF5E14] text-white shadow-2xs' : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'"
            class="px-2.5 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
          >
            <span>Todos</span>
            <span class="px-1.5 py-0.2 rounded bg-black/20 text-[9px]">{{ radios.length }}</span>
          </button>
          <button
            type="button"
            @click="filtroActivo = 'ROJO'"
            :class="filtroActivo === 'ROJO' ? 'bg-rose-600 text-white shadow-2xs' : 'bg-white text-rose-700 border border-slate-200 hover:bg-slate-50'"
            class="px-2 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="filtroActivo === 'ROJO' ? 'bg-white' : 'bg-rose-500'"></span>
            <span>Críticos ({{ kpis.criticas }})</span>
          </button>
          <button
            type="button"
            @click="filtroActivo = 'NARANJA'"
            :class="filtroActivo === 'NARANJA' ? 'bg-amber-600 text-white shadow-2xs' : 'bg-white text-amber-700 border border-slate-200 hover:bg-slate-50'"
            class="px-2 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="filtroActivo === 'NARANJA' ? 'bg-white' : 'bg-amber-500'"></span>
            <span>Leves ({{ kpis.leves }})</span>
          </button>
          <button
            type="button"
            @click="filtroActivo = 'VERDE'"
            :class="filtroActivo === 'VERDE' ? 'bg-emerald-600 text-white shadow-2xs' : 'bg-white text-emerald-700 border border-slate-200 hover:bg-slate-50'"
            class="px-2 py-1 rounded-lg font-bold flex items-center gap-1 cursor-pointer transition-all"
          >
            <span class="w-1.5 h-1.5 rounded-full" :class="filtroActivo === 'VERDE' ? 'bg-white' : 'bg-emerald-500'"></span>
            <span>Limpios ({{ kpis.limpios }})</span>
          </button>
        </div>
      </div>

      <!-- Barra de Enfoque por Zonas Espectrales (Zoom por Banda) -->
      <div class="flex items-center justify-between gap-1.5 mb-2.5 overflow-x-auto pb-1 text-[11px] font-mono select-none">
        <div class="flex items-center gap-1 shrink-0">
          <span class="text-[10px] text-slate-500 uppercase font-bold flex items-center gap-0.5 mr-1">
            <Sliders class="w-3.5 h-3.5 text-[#FF5E14]" /> Zona:
          </span>
          <button
            v-for="b in bandasZoom"
            :key="b.id"
            type="button"
            @click="zoomBanda = b.id"
            :class="zoomBanda === b.id ? 'bg-[#FF5E14] border-orange-400 text-white shadow-xs' : 'bg-white border-slate-200 text-slate-700 hover:border-[#FF5E14] hover:text-[#FF5E14]'"
            class="px-2 py-1 rounded-lg border font-bold text-[10px] transition-all cursor-pointer"
          >
            {{ b.nombre }}
          </button>
        </div>
        <div class="shrink-0 hidden md:flex items-center gap-2 text-[10px] text-slate-500 font-mono">
          <span>Ventana Activa:</span>
          <span class="text-sky-700 font-bold font-mono">{{ rangoActivo.min }} - {{ rangoActivo.max }} MHz</span>
        </div>
      </div>

      <!-- Contenedor del Espectro SVG AirView -->
      <div class="w-full overflow-x-auto rounded-xl bg-white border border-slate-200 shadow-inner p-1">
        <div class="relative min-w-[750px] flex flex-col justify-center">
          <svg
            :viewBox="`0 0 ${svgWidth} ${svgHeight}`"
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
                <stop offset="0%" stop-color="#64748b" stop-opacity="0.3" />
                <stop offset="100%" stop-color="#64748b" stop-opacity="0.03" />
              </linearGradient>
            </defs>

            <!-- Fondo Blanco Base -->
            <rect x="0" y="0" :width="svgWidth" :height="svgHeight" fill="#ffffff" />

            <!-- 1. Bandas Espectrales UNII -->
            <g v-for="b in bandasCalculadas" :key="b.id">
              <rect
                :x="b.x"
                y="0"
                :width="b.w"
                :height="yBase"
                :fill="b.bg"
                :stroke="b.borderCol"
                stroke-width="0.75"
              />
              <rect
                :x="b.x"
                y="0"
                :width="b.w"
                height="20"
                :fill="b.headerBg"
                class="cursor-pointer"
                @click="zoomBanda = b.id"
              />
              <text
                :x="b.x + b.w / 2"
                y="14"
                text-anchor="middle"
                font-size="9"
                font-family="'JetBrains Mono', monospace"
                font-weight="700"
                :fill="b.textCol"
                letter-spacing="0.5"
                class="cursor-pointer select-none"
                @click="zoomBanda = b.id"
              >
                {{ b.nombre }}
              </text>
            </g>

            <!-- 2. Grid y Ticks de Frecuencia -->
            <g v-for="t in ticksCalculados" :key="t.freq">
              <line
                :x1="t.x"
                y1="20"
                :x2="t.x"
                :y2="yBase"
                stroke="#e2e8f0"
                stroke-dasharray="2,3"
              />
              <line
                :x1="t.x"
                :y1="yBase"
                :x2="t.x"
                :y2="yBase + 5"
                stroke="#64748b"
                stroke-width="1.2"
              />
              <text
                :x="t.x"
                :y="yBase + 16"
                text-anchor="middle"
                font-size="9"
                font-family="'JetBrains Mono', monospace"
                fill="#64748b"
                font-weight="600"
              >
                {{ t.freq }}
              </text>
            </g>

            <!-- Línea Base Horizontal -->
            <line x1="0" :y1="yBase" :x2="svgWidth" :y2="yBase" stroke="#94a3b8" stroke-width="1.5" />

            <!-- 3. Domos Espectrales Gaussianos y Etiquetas Flotantes -->
            <g v-for="(r, idx) in domosCalculados" :key="r.radio_id || idx" class="cursor-pointer group">
              <title>{{ r.ap_nombre }} | {{ r.frecuencia_mhz }} MHz | BW: {{ r.canal_mhz }} MHz | Estado: {{ r.nivel_alerta }}</title>
              
              <!-- Curva Gaussiana OFDM -->
              <path
                :d="r.pathD"
                :fill="r.fillGrad"
                :stroke="r.strokeCol"
                :stroke-width="r.nivel_alerta === 'ROJO' ? 2 : 1.3"
                opacity="0.88"
                class="transition-opacity group-hover:opacity-100"
              />

              <!-- Eje Central Vertical Punteado -->
              <line
                :x1="r.xMid"
                :y1="r.yTop"
                :x2="r.xMid"
                :y2="yBase"
                :stroke="r.strokeCol"
                stroke-dasharray="1.5,2.5"
                stroke-width="0.9"
                opacity="0.35"
              />

              <!-- Baliza Luminosa en la Cúspide -->
              <circle :cx="r.xMid" :cy="r.yTop" r="2.8" :fill="r.strokeCol" />
              <circle :cx="r.xMid" :cy="r.yTop" r="1.2" fill="#ffffff" />

              <!-- Línea Guía Vertical (Leader Line) -->
              <line
                v-if="r.leaderLineY"
                :x1="r.xMid"
                :y1="r.leaderLineY"
                :x2="r.xMid"
                :y2="r.yTop"
                :stroke="r.strokeCol"
                stroke-width="1.2"
                stroke-dasharray="2,2"
                opacity="0.6"
              />

              <!-- Píldora Flotante Técnica Anti-Colisión -->
              <g :transform="`translate(${r.badgeLeft}, ${r.badgeY})`">
                <rect
                  x="0"
                  y="0"
                  :width="r.badgeW"
                  :height="r.badgeH"
                  rx="5"
                  fill="#ffffff"
                  :stroke="r.strokeCol"
                  stroke-width="1.2"
                  filter="drop-shadow(0 2px 4px rgba(0,0,0,0.06))"
                />
                <circle cx="8" cy="11" r="2.5" :fill="r.strokeCol" />
                <text
                  x="14"
                  y="9.5"
                  font-size="7.5"
                  font-family="'JetBrains Mono', monospace"
                  font-weight="700"
                  :fill="r.labelText"
                >
                  {{ r.nombreCorto }}
                </text>
                <text
                  x="14"
                  y="18"
                  font-size="6.8"
                  font-family="'JetBrains Mono', monospace"
                  font-weight="600"
                  fill="#64748b"
                >
                  {{ r.frecuencia_mhz }}M · {{ r.canal_mhz }}M
                </text>
              </g>
            </g>
          </svg>
        </div>
      </div>
    </section>

    <!-- 4. SECCIÓN TARJETAS DE RADIOS AP (ALTA DENSIDAD EN GRID 4 COLUMNAS) -->
    <div class="space-y-3">
      <div class="flex items-center justify-between pb-1 border-b border-slate-200 text-xs font-bold text-slate-800">
        <div class="flex items-center gap-2">
          <Radio class="w-4 h-4 text-slate-500" />
          <span>Radios AP / PTP</span>
          <span class="px-2 py-0.5 rounded-full bg-slate-200 text-slate-700 text-[10px] font-mono font-bold">
            {{ radiosFiltrados.length }}
          </span>
        </div>
        <span class="text-[10px] font-mono text-slate-500 font-normal">
          Mostrando {{ radiosFiltrados.length }} de {{ radios.length }} enlaces
        </span>
      </div>

      <!-- Grid de 4 Columnas Responsivo -->
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3">
        <div
          v-for="r in radiosFiltrados"
          :key="r.radio_id || r.id"
          class="bg-white rounded-2xl border p-3.5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between"
          :class="{
            'border-rose-300 ring-1 ring-rose-100': r.nivel_alerta === 'ROJO',
            'border-amber-300 ring-1 ring-amber-100': r.nivel_alerta === 'NARANJA',
            'border-slate-200': r.nivel_alerta === 'VERDE' || !r.nivel_alerta,
            'opacity-60 bg-slate-50': !r.esta_activo
          }"
        >
          <div>
            <!-- Header Tarjeta: Nombre Radio + Toggle Activo -->
            <div class="flex items-start justify-between gap-2 mb-2 pb-2 border-b border-slate-100">
              <div class="min-w-0">
                <span class="text-[9px] font-mono uppercase font-bold text-slate-400 block leading-tight">{{ r.tecnologia || 'Radio 5 GHz' }}</span>
                <h4 class="text-xs font-bold text-slate-900 truncate font-mono mt-0.5" :title="r.ap_ptp_nombre || r.ap_nombre">
                  {{ r.ap_ptp_nombre || r.ap_nombre }}
                </h4>
              </div>
              <button
                type="button"
                @click="conmutarActivo(r)"
                class="w-6 h-6 rounded-lg flex items-center justify-center transition-all cursor-pointer"
                :class="r.esta_activo ? 'bg-emerald-50 text-emerald-600 hover:bg-emerald-100' : 'bg-slate-100 text-slate-400 hover:bg-slate-200'"
                :title="r.esta_activo ? 'Desactivar radio' : 'Activar radio'"
              >
                <Power class="w-3.5 h-3.5" />
              </button>
            </div>

            <!-- Especificaciones Técnicas (Frecuencia, Canal, Banda) -->
            <div class="grid grid-cols-3 gap-1.5 font-mono text-center mb-2.5">
              <div class="bg-slate-50 rounded-lg py-1 px-1 border border-slate-100">
                <span class="text-[8px] uppercase text-slate-400 font-bold block">Frecuencia</span>
                <span class="text-[11px] font-bold text-slate-800">{{ r.frecuencia_mhz }}M</span>
              </div>
              <div class="bg-slate-50 rounded-lg py-1 px-1 border border-slate-100">
                <span class="text-[8px] uppercase text-slate-400 font-bold block">Ancho</span>
                <span class="text-[11px] font-bold text-slate-800">{{ r.ancho_mhz || r.canal_mhz }}M</span>
              </div>
              <div class="bg-slate-50 rounded-lg py-1 px-1 border border-slate-100">
                <span class="text-[8px] uppercase text-slate-400 font-bold block">Banda</span>
                <span class="text-[10px] font-bold text-sky-700 truncate block">{{ r.banda_unii || '5 GHz' }}</span>
              </div>
            </div>

            <!-- Mini Barra de Cobertura Espectral -->
            <div class="mb-2.5 bg-slate-100 rounded-lg p-1.5 font-mono text-[9px] text-slate-600 flex items-center justify-between">
              <span class="text-slate-400 font-bold">Rango:</span>
              <span class="font-bold text-slate-700">
                {{ Number(r.frecuencia_mhz) - Number(r.ancho_mhz || r.canal_mhz || 20) / 2 }} -
                {{ Number(r.frecuencia_mhz) + Number(r.ancho_mhz || r.canal_mhz || 20) / 2 }} MHz
              </span>
            </div>

            <!-- Alertas de Colisión / Conflicto -->
            <div v-if="r.colisiones && r.colisiones.length > 0" class="space-y-1 mb-2">
              <div
                v-for="(c, cIdx) in r.colisiones"
                :key="cIdx"
                class="px-2 py-1 rounded-lg text-[9px] font-mono flex items-center gap-1.5"
                :class="c.severidad === 'ROJO' ? 'bg-rose-50 text-rose-800 border border-rose-200' : 'bg-amber-50 text-amber-800 border border-amber-200'"
              >
                <AlertTriangle class="w-3 h-3 shrink-0" :class="c.severidad === 'ROJO' ? 'text-rose-600' : 'text-amber-600'" />
                <span class="truncate">
                  ⚡ Conflicto con <strong>{{ c.ap_objetivo || c.ap_nombre }}</strong> (Solap. {{ c.solapamiento_mhz }} MHz)
                </span>
              </div>
            </div>
            <div v-else class="mb-2">
              <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[9px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                <CheckCircle2 class="w-3 h-3" /> Espectro Limpio
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import type { RadioRF } from '@/types'
import {
  Radio,
  Activity,
  Maximize2,
  Minimize2,
  Search,
  RefreshCw,
  Plus,
  AlertTriangle,
  CheckCircle2,
  Power,
  Sliders,
  ChevronDown
} from 'lucide-vue-next'

const teleopsStore = useTeleOpsStore()
const cargando = ref(false)
const torreSeleccionada = ref('TORRE PLAYON')
const busquedaTorre = ref('TORRE PLAYON')
const mostrarDropdown = ref(false)
const busquedaTexto = ref('')
const filtroActivo = ref<'TODOS' | 'ROJO' | 'NARANJA' | 'VERDE'>('TODOS')
const zoomBanda = ref('TODAS')
const espectroMaximizada = ref(false)

const torresDisponibles = ref<Array<{ nombre: string; total_radios: number }>>([])
const totalRadiosGlobal = computed(() => torresDisponibles.value.reduce((acc, t) => acc + Number(t.total_radios || 0), 0))

const torresFiltradas = computed(() => {
  const q = busquedaTorre.value.trim().toLowerCase()
  const nombres = torresDisponibles.value.map(t => t.nombre)
  if (!q) return nombres
  return nombres.filter(t => t.toLowerCase().includes(q))
})

function seleccionarTorre(t: string) {
  torreSeleccionada.value = t
  busquedaTorre.value = t
  mostrarDropdown.value = false
  cargarDatos()
}

const radios = ref<RadioRF[]>([])
const kpis = ref({
  totalRadios: 33,
  criticas: 13,
  leves: 9,
  limpios: 11,
  ocupadoMhz: 1000
})

const bandasZoom = [
  { id: 'TODAS', nombre: '🌐 Todo 5G', min: 5050, max: 6420, tickStep: 100 },
  { id: 'UNII-1-2A', nombre: 'UNII-1/2A (5.1-5.35G)', min: 5050, max: 5370, tickStep: 20 },
  { id: 'UNII-2C', nombre: 'UNII-2C (5.35-5.7G)', min: 5340, max: 5740, tickStep: 25 },
  { id: 'UNII-3', nombre: 'UNII-3 (5.7-5.8G)', min: 5710, max: 5880, tickStep: 20 },
  { id: 'UNII-5', nombre: 'UNII-5 (5.9-6.4G)', min: 5850, max: 6420, tickStep: 50 }
]

const rangoActivo = computed(() => {
  const b = bandasZoom.find(item => item.id === zoomBanda.value)
  return b || bandasZoom[0]
})

// Dimensiones SVG AirView
const svgWidth = computed(() => (espectroMaximizada.value ? 1600 : 1200))
const svgHeight = computed(() => (espectroMaximizada.value ? 340 : 230))
const yBase = computed(() => svgHeight.value - 32)

function toX(freq: number) {
  const min = rangoActivo.value.min
  const max = rangoActivo.value.max
  const range = max - min
  return Math.max(16, Math.min(svgWidth.value - 16, ((freq - min) / range) * svgWidth.value))
}

// 1. Bandas Espectrales
const bandasBase = [
  { id: 'UNII-1-2A', nombre: 'UNII-1 / 2A (5100-5350)', f1: 5050, f2: 5350, bg: 'rgba(240, 249, 255, 0.65)', headerBg: '#e0f2fe', textCol: '#0369a1', borderCol: '#bae6fd' },
  { id: 'UNII-2C', nombre: 'UNII-2C DFS / Ext (5350-5725)', f1: 5350, f2: 5725, bg: 'rgba(238, 242, 255, 0.65)', headerBg: '#e0e7ff', textCol: '#4338ca', borderCol: '#c7d2fe' },
  { id: 'UNII-3', nombre: 'UNII-3 (5725-5850)', f1: 5725, f2: 5850, bg: 'rgba(255, 251, 235, 0.65)', headerBg: '#fef3c7', textCol: '#b45309', borderCol: '#fde68a' },
  { id: 'UNII-5', nombre: 'UNII-5 / 6G (5850-6420)', f1: 5850, f2: 6420, bg: 'rgba(250, 245, 255, 0.65)', headerBg: '#f3e8ff', textCol: '#7e22ce', borderCol: '#e9d5ff' }
]

const bandasCalculadas = computed(() => {
  const minFrec = rangoActivo.value.min
  const maxFrec = rangoActivo.value.max
  return bandasBase
    .filter(b => b.f2 >= minFrec && b.f1 <= maxFrec)
    .map(b => {
      const x1 = toX(Math.max(b.f1, minFrec))
      const x2 = toX(Math.min(b.f2, maxFrec))
      const w = Math.max(1, x2 - x1)
      return { ...b, x: x1, w }
    })
})

// 2. Ticks de frecuencia
const ticksCalculados = computed(() => {
  const minFrec = rangoActivo.value.min
  const maxFrec = rangoActivo.value.max
  const step = rangoActivo.value.tickStep
  const ticks = []
  const startTick = Math.ceil(minFrec / step) * step
  for (let t = startTick; t <= maxFrec; t += step) {
    ticks.push({ freq: t, x: toX(t) })
  }
  return ticks
})

// 3. Domos Gaussianos y Anti-Colisión de Etiquetas
const domosCalculados = computed(() => {
  const minFrec = rangoActivo.value.min
  const maxFrec = rangoActivo.value.max
  const esMax = espectroMaximizada.value
  const isZoomed = zoomBanda.value !== 'TODAS'

  // Filtrar radios que caen en la ventana
  const visibles = radios.value.filter(r => {
    const canal = Number(r.ancho_mhz || r.canal_mhz || 20)
    const frec = Number(r.frecuencia_mhz || 5180)
    const ini = frec - canal / 2
    const fin = frec + canal / 2
    return fin >= minFrec && ini <= maxFrec
  })

  // Ordenar de menor a mayor frecuencia
  const ordenados = [...visibles].sort((a, b) => Number(a.frecuencia_mhz) - Number(b.frecuencia_mhz))

  const alturas = esMax ? [90, 115, 140, 100, 125] : [60, 80, 100, 70, 90]
  const placedLabels: Array<{ left: number; right: number; tier: number }> = []

  return ordenados.map((r, i) => {
    const canal = Number(r.ancho_mhz || r.canal_mhz || 20)
    const frec = Number(r.frecuencia_mhz || 5180)
    const ini = frec - canal / 2
    const fin = frec + canal / 2
    const xIni = toX(ini)
    const xFin = toX(fin)
    const xMid = toX(frec)

    const wReal = Math.max(1, xFin - xIni)
    const wDomo = Math.max(isZoomed ? 48 : (esMax ? 34 : 26), wReal * 1.35)
    const xLeft = xMid - wDomo / 2
    const xRight = xMid + wDomo / 2

    const hDomo = alturas[i % alturas.length]
    const yTop = yBase.value - hDomo

    const nombreCorto = (r.ap_ptp_nombre || r.ap_nombre || '').replace(/^(AP|PTP)\s+/i, '').slice(0, 13)
    const badgeW = Math.max(76, Math.min(108, nombreCorto.length * 6.6 + 24))
    const badgeH = 22
    const badgeLeft = xMid - badgeW / 2
    const badgeRight = xMid + badgeW / 2

    // Asignación de Tier anti-colisión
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

    const badgeY = Math.max(22, yTop - 12 - tier * 24)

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

    // Curva Gaussiana armónica (Cubic Bezier)
    const cp1x = xLeft + wDomo * 0.32
    const cp1y = yTop + (yBase.value - yTop) * 0.08
    const cp2x = xRight - wDomo * 0.32
    const cp2y = yTop + (yBase.value - yTop) * 0.08
    const pathD = `M ${xLeft.toFixed(1)} ${yBase.value} C ${cp1x.toFixed(1)} ${cp1y.toFixed(1)}, ${cp2x.toFixed(1)} ${cp2y.toFixed(1)}, ${xRight.toFixed(1)} ${yBase.value} Z`

    const leaderLineY = badgeY + badgeH < yTop - 2 ? badgeY + badgeH : null

    return {
      ...r,
      xMid,
      yTop,
      pathD,
      strokeCol,
      fillGrad,
      labelText,
      badgeLeft,
      badgeY,
      badgeW,
      badgeH,
      nombreCorto,
      leaderLineY
    }
  })
})

// 4. Radios filtrados para la rejilla de tarjetas inferior
const radiosFiltrados = computed(() => {
  return radios.value.filter(r => {
    // Filtro severidad
    if (filtroActivo.value === 'ROJO' && r.nivel_alerta !== 'ROJO') return false
    if (filtroActivo.value === 'NARANJA' && r.nivel_alerta !== 'NARANJA') return false
    if (filtroActivo.value === 'VERDE' && r.nivel_alerta !== 'VERDE') return false

    // Filtro texto
    if (busquedaTexto.value) {
      const q = busquedaTexto.value.toLowerCase()
      const nom = (r.ap_ptp_nombre || r.ap_nombre || '').toLowerCase()
      const f = String(r.frecuencia_mhz)
      if (!nom.includes(q) && !f.includes(q)) return false
    }

    return true
  })
})

async function cargarDatos() {
  const cacheKey = 'frecuencias:' + torreSeleccionada.value
  const cached = teleopsStore.getDomain<{ radios: RadioRF[]; kpis: any }>(cacheKey)
  if (cached && Array.isArray(cached.radios)) {
    radios.value = cached.radios
    if (cached.kpis) {
      kpis.value = cached.kpis
    }
    cargando.value = false
  } else {
    cargando.value = true
  }
  try {
    const res = await api.getFrecuenciasEspectro(torreSeleccionada.value)
    radios.value = res.radios || []
    if (res.kpis) {
      kpis.value = res.kpis
    }
    teleopsStore.setDomain(cacheKey, { radios: radios.value, kpis: kpis.value }, true)
  } catch (err) {
    console.error('Error al cargar frecuencias:', err)
  } finally {
    cargando.value = false
  }
}

async function conmutarActivo(radio: RadioRF) {
  try {
    const nuevoEstado = !radio.esta_activo
    radio.esta_activo = nuevoEstado
    radio.activo = nuevoEstado ? 'SI' : 'NO'
    await api.toggleRadioRF(String(radio.radio_id || (radio as any).id || ''))
    teleopsStore.invalidateDomain('frecuencias:')
    await cargarDatos()
  } catch (err) {
    console.error('Error al conmutar radio:', err)
  }
}

async function cargarTorresReales() {
  try {
    const res = await api.getTorresRF()
    if (res?.ok && Array.isArray(res.torres) && res.torres.length > 0) {
      torresDisponibles.value = res.torres.map(t => ({
        nombre: String(t.nombre || ''),
        total_radios: Number(t.total_radios || 0)
      }))
      const existe = torresDisponibles.value.some(t => t.nombre.toUpperCase() === torreSeleccionada.value.toUpperCase())
      if (!existe && torresDisponibles.value[0]) {
        torreSeleccionada.value = torresDisponibles.value[0].nombre
        busquedaTorre.value = torresDisponibles.value[0].nombre
      }
    }
  } catch (err) {
    console.error('Error al cargar torres RF:', err)
  }
}

onMounted(async () => {
  await cargarTorresReales()
  await cargarDatos()
  window.addEventListener('teleops:refrescar', cargarTorresReales)
})
</script>