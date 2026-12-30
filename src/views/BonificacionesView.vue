<template>
  <div class="flex flex-col w-full pb-8 text-slate-900 space-y-4">
    <!-- 1. HEADER EJECUTIVO LUMINOUS BOUTIQUE -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] px-4 py-3.5 sm:px-5 sm:py-4 flex flex-col lg:flex-row justify-between items-start lg:items-center gap-3">
      <div class="flex items-start sm:items-center gap-3 min-w-0">
        <span class="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-200/80 text-emerald-700 flex items-center justify-center shrink-0 shadow-2xs">
          <Award class="w-5 h-5" />
        </span>
        <div class="min-w-0">
          <div class="flex flex-wrap items-center gap-2">
            <h1 class="m-0 text-lg sm:text-xl font-bold font-['Space_Grotesk',sans-serif] tracking-tight text-[#0B132B]">
              Reporte de Bonificaciones por Cuadrilla
            </h1>
            <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/90 whitespace-nowrap">
              <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
              <span>Cerrado + evento CIERRE auditado</span>
            </span>
            <span
              class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-amber-50 text-amber-800 border border-amber-200/90 whitespace-nowrap"
              title="Visible solo para gestión administrativa"
            >
              <Banknote class="w-3.5 h-3.5 text-amber-600" />
              <span>Meta mensual: {{ BONIF_META_PUNTOS }} pts = $200.000 &bull; +$40.000/pt extra</span>
            </span>
          </div>
          <p class="text-xs text-slate-500 m-0 mt-0.5">
            Liquidación operativa mensual por técnico (confidencial: no visible para técnicos)
          </p>
        </div>
      </div>

      <div class="flex items-center gap-2 flex-wrap shrink-0 w-full sm:w-auto justify-end">
        <button
          type="button"
          @click="exportarCSV"
          class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer whitespace-nowrap"
          title="Descargar planilla CSV para nómina"
        >
          <Download class="w-4 h-4 text-emerald-700" />
          <span>Exportar Planilla CSV</span>
        </button>
        <button
          type="button"
          @click="refrescarTodo"
          :disabled="cargando"
          class="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer whitespace-nowrap disabled:opacity-60"
          title="Recalcular liquidación"
        >
          <RefreshCw class="w-4 h-4 text-slate-600" :class="{ 'animate-spin': cargando }" />
          <span>Actualizar</span>
        </button>
      </div>
    </div>

    <!-- AVISO CORTE MULTI-MES -->
    <div
      v-if="!esCorteMensualActivo"
      class="px-3.5 py-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex flex-wrap items-center justify-between gap-2"
    >
      <div class="flex items-center gap-2">
        <Info class="w-4 h-4 text-amber-600 shrink-0" />
        <span>
          La bonificación mensual (<strong>{{ BONIF_META_PUNTOS }} pts = $200.000</strong> + <strong>$40.000 por punto extra</strong>)
          aplica por mes calendario. Selecciona un corte mensual para ver el total en pesos.
        </span>
      </div>
      <button
        type="button"
        @click="aplicarPreset('este_mes')"
        class="px-2.5 py-1 rounded-lg bg-amber-100 hover:bg-amber-200 text-amber-900 font-semibold text-[11px] cursor-pointer transition-colors whitespace-nowrap"
      >
        Ver Este Mes
      </button>
    </div>

    <!-- 2. FILA DE 4 TARJETAS KPI SUPERIORES -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      <!-- KPI 1: Plantilla que califica -->
      <div class="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Plantilla que califica</span>
          <span class="w-7 h-7 rounded-lg bg-sky-50 text-[#00A8E8] border border-sky-100 flex items-center justify-center shrink-0">
            <Users class="w-4 h-4" />
          </span>
        </div>
        <div class="flex items-baseline gap-1.5">
          <span class="font-data-mono text-2xl font-extrabold text-[#0B132B] tracking-tight">
            {{ esCorteMensualActivo ? `${totalCalificanRoster}/${rankingConCop.length}` : rankingConCop.length }}
          </span>
          <span class="text-[11px] font-medium text-slate-500">
            {{ esCorteMensualActivo ? 'bonifican (≥30)' : 'técnicos' }}
          </span>
        </div>
        <p class="text-[11px] text-slate-500 mt-1 m-0 truncate">
          {{
            esCorteMensualActivo
              ? `${totalConPuntos} con cierres • ${Math.max(0, rankingConCop.length - totalCalificanRoster)} bajo meta`
              : `${totalConPuntos} con cierres • ${Math.max(0, rankingConCop.length - totalConPuntos)} sin actividad`
          }}
        </p>
      </div>

      <!-- KPI 2: Tickets cerrados -->
      <div class="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Tickets cerrados</span>
          <span class="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 border border-emerald-100 flex items-center justify-center shrink-0">
            <CheckCircle2 class="w-4 h-4" />
          </span>
        </div>
        <div class="flex items-baseline gap-1.5">
          <span class="font-data-mono text-2xl font-extrabold text-[#0B132B] tracking-tight">
            {{ totalTicketsPeriodo }}
          </span>
          <span class="text-[11px] font-medium text-slate-500">órdenes</span>
        </div>
        <p class="text-[11px] text-emerald-700 font-medium mt-1 m-0 flex items-center gap-1 truncate">
          <CheckCircle2 class="w-3.5 h-3.5 shrink-0" />
          <span>Auditados con evento CIERRE</span>
        </p>
      </div>

      <!-- KPI 3: Puntos totales -->
      <div class="bg-white rounded-2xl border border-slate-200/80 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400">Puntos totales</span>
          <span class="w-7 h-7 rounded-lg bg-orange-50 text-[#FF5E14] border border-orange-100 flex items-center justify-center shrink-0">
            <Sparkles class="w-4 h-4" />
          </span>
        </div>
        <div class="flex items-baseline gap-1.5">
          <span class="font-data-mono text-2xl font-extrabold text-[#FF5E14] tracking-tight">
            +{{ totalPuntosPeriodo.toFixed(1) }}
          </span>
          <span class="text-[11px] font-medium text-slate-500">pts</span>
        </div>
        <p class="text-[11px] text-slate-500 mt-1 m-0 truncate">
          {{
            esCorteMensualActivo
              ? `${totalPuntosExtra.toFixed(1)} pts extra (>30 pts) en este mes`
              : `Promedio ${totalTicketsPeriodo > 0 ? (totalPuntosPeriodo / totalTicketsPeriodo).toFixed(1) : '0.0'} pts/tk`
          }}
        </p>
      </div>

      <!-- KPI 4: Bono total estimado COP -->
      <div class="bg-white rounded-2xl border border-emerald-200/90 p-3.5 sm:p-4 shadow-2xs flex flex-col justify-between">
        <div class="flex items-center justify-between gap-2 mb-1.5">
          <span class="text-[10px] font-bold uppercase tracking-wider text-emerald-700">Bono total estimado COP</span>
          <span class="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center justify-center shrink-0">
            <Banknote class="w-4 h-4" />
          </span>
        </div>
        <div class="flex items-baseline gap-1.5">
          <span class="font-data-mono text-2xl font-extrabold text-emerald-700 tracking-tight truncate">
            {{ esCorteMensualActivo ? formatearCOP(totalBonificacionCop) : 'Solo mensual' }}
          </span>
          <span class="text-[11px] font-medium text-slate-500">COP</span>
        </div>
        <p class="text-[11px] text-slate-500 mt-1 m-0 truncate">
          {{
            esCorteMensualActivo
              ? (cantCalificanFiltrado > 0
                  ? `${cantCalificanFiltrado} técnico${cantCalificanFiltrado !== 1 ? 's' : ''} ≥30 pts ($200k + $40k/extra)`
                  : 'Ningún técnico alcanza 30 pts aún')
              : 'Elige Este Mes o Mes Anterior'
          }}
        </p>
      </div>
    </div>

    <!-- 3. BARRA BOUTIQUE DE FILTROS & PRESETS DE LIQUIDACIÓN -->
    <section class="w-full bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] p-3.5 sm:p-4">
      <!-- Fila Superior: Rango de fechas unificado + Buscador + Restablecer -->
      <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <!-- Selector Unificado de Rango de Fechas -->
        <div class="grid grid-cols-2 sm:flex sm:flex-nowrap items-center gap-1.5 sm:gap-2 p-1.5 bg-slate-50/90 border border-slate-200/80 rounded-xl w-full lg:w-auto shrink-0">
          <div class="flex items-center gap-1.5 min-w-0">
            <Calendar class="w-4 h-4 text-emerald-600 ml-1 max-sm:hidden shrink-0" />
            <label for="repDesde" class="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Desde</label>
            <input
              id="repDesde"
              type="date"
              v-model="fechaDesde"
              @change="onCambioFechaManual"
              class="h-8 sm:h-9 w-full sm:w-auto min-w-0 px-1.5 sm:px-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 transition-all cursor-pointer"
              title="Fecha inicial"
            />
          </div>
          <span class="text-slate-300 font-bold px-0.5 max-sm:hidden inline">→</span>
          <div class="flex items-center gap-1.5 min-w-0 mr-1">
            <label for="repHasta" class="text-[10px] font-bold text-slate-400 uppercase tracking-wider shrink-0">Hasta</label>
            <input
              id="repHasta"
              type="date"
              v-model="fechaHasta"
              @change="onCambioFechaManual"
              class="h-8 sm:h-9 w-full sm:w-auto min-w-0 px-1.5 sm:px-2 rounded-lg bg-white border border-slate-200 text-xs font-medium text-slate-800 outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-200 transition-all cursor-pointer"
              title="Fecha final"
            />
          </div>
        </div>

        <!-- Buscador Rápido de Técnico en Tiempo Real -->
        <div class="relative flex-1 group min-w-[200px]">
          <Search class="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 group-focus-within:text-emerald-600 transition-colors pointer-events-none" />
          <input
            type="text"
            v-model="busqueda"
            placeholder="Filtrar por técnico, zona o especialidad..."
            class="w-full h-11 pl-10 pr-10 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-emerald-600 focus:ring-2 focus:ring-emerald-100 transition-all font-normal outline-none"
          />
          <button
            v-if="busqueda"
            type="button"
            @click="busqueda = ''"
            class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 w-6 h-6 rounded-full hover:bg-slate-200/60 flex items-center justify-center cursor-pointer transition-colors"
            title="Borrar filtro"
          >
            <X class="w-3.5 h-3.5" />
          </button>
        </div>

        <!-- Botón de Restablecimiento Rápido -->
        <div class="flex items-center gap-2 shrink-0 justify-end">
          <button
            type="button"
            @click="restablecerFiltros"
            class="min-h-[44px] h-11 px-3.5 sm:px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
            title="Restablecer filtros a Este Mes"
          >
            <RotateCcw class="w-4 h-4" />
            <span>Restablecer</span>
          </button>
        </div>
      </div>

      <!-- Fila Inferior: Presets Rápidos + Selector Todos/Con Puntos + Resumen en Vivo -->
      <div class="mt-3.5 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-x-3 gap-y-2.5">
        <div class="flex flex-wrap items-center gap-1.5">
          <button
            v-for="pr in presetsLista"
            :key="pr.id"
            type="button"
            @click="aplicarPreset(pr.id)"
            class="px-3 py-1.5 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer border"
            :class="
              presetActivo === pr.id
                ? 'bg-[#0B132B] text-white border-[#0B132B] shadow-2xs font-semibold'
                : 'bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100 hover:text-slate-900'
            "
          >
            <span v-if="pr.id === 'este_mes'" class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            <span>{{ pr.label }}</span>
          </button>
        </div>

        <!-- Segmented Pill + Resumen en Vivo -->
        <div class="flex flex-wrap items-center gap-2 ml-auto">
          <div class="flex items-center gap-1 bg-slate-100 p-0.5 rounded-xl border border-slate-200">
            <button
              type="button"
              @click="soloConPuntos = false"
              class="px-2.5 py-1 text-xs rounded-lg transition-all cursor-pointer"
              :class="!soloConPuntos ? 'bg-white text-slate-900 font-bold shadow-2xs' : 'text-slate-600 font-semibold hover:text-slate-900'"
            >
              Plantilla Completa ({{ ranking.length }})
            </button>
            <button
              type="button"
              @click="soloConPuntos = true"
              class="px-2.5 py-1 text-xs rounded-lg transition-all cursor-pointer"
              :class="soloConPuntos ? 'bg-white text-slate-900 font-bold shadow-2xs' : 'text-slate-600 font-semibold hover:text-slate-900'"
            >
              Con Puntos ({{ totalConPuntos }})
            </button>
          </div>

          <span
            v-if="comparativoMesAnterior !== null"
            class="px-2.5 py-1 rounded-xl border font-data-mono text-[11px] font-bold"
            :class="comparativoMesAnterior.delta >= 0 ? 'bg-sky-50 text-sky-800 border-sky-200' : 'bg-amber-50 text-amber-800 border-amber-200'"
            title="Comparativo de puntos vs mes anterior"
          >
            vs Mes Ant: {{ comparativoMesAnterior.delta >= 0 ? '+' : '' }}{{ comparativoMesAnterior.delta.toFixed(1) }} pts
            <template v-if="comparativoMesAnterior.pct !== null">
              ({{ comparativoMesAnterior.pct >= 0 ? '+' : '' }}{{ comparativoMesAnterior.pct }}%)
            </template>
          </span>

          <span class="font-data-mono text-xs text-slate-700 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-xl font-semibold flex items-center gap-1.5 whitespace-nowrap">
            <span class="w-2 h-2 rounded-full bg-emerald-500"></span>
            <Trophy class="w-3.5 h-3.5 text-amber-500" />
            <span>{{ rankingFiltrado.length }} técnico{{ rankingFiltrado.length !== 1 ? 's' : '' }}</span>
            <span class="text-slate-300 font-bold">&bull;</span>
            <strong class="text-emerald-700 font-bold font-data-mono">
              {{ esCorteMensualActivo ? formatearCOP(totalBonificacionCop) : `${totalPuntosPeriodo.toFixed(1)} pts` }}
            </strong>
          </span>
        </div>
      </div>
    </section>

    <!-- 4. PODIO SHOWCASE STITCH (TOP 3 LEADERBOARD BOUTIQUE) -->
    <div v-if="top3Podio.length > 0" class="grid grid-cols-1 md:grid-cols-3 gap-3.5">
      <div class="col-span-full flex items-center justify-between gap-2 px-0.5">
        <div class="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <Trophy class="w-4 h-4 text-amber-500" />
          <span>Cuadro de Honor &bull; Top {{ top3Podio.length }} Productividad de Campo</span>
        </div>
        <span class="text-[11px] text-slate-400 font-medium max-sm:hidden">
          Meta mensual: {{ BONIF_META_PUNTOS }} pts = $200.000 &bull; +$40.000 por punto extra
        </span>
      </div>

      <div
        v-for="(item, idx) in top3Podio"
        :key="item.id || item.nombre"
        @click="abrirDetalle(item, idx + 1)"
        class="relative rounded-2xl p-4 transition-all cursor-pointer hover:-translate-y-0.5 flex flex-col justify-between group overflow-hidden"
        :class="podioCardClass(idx, top3Podio.length === 3)"
        :title="`Clic para auditar desglose de tickets y bonificaciones de ${item.nombre}`"
      >
        <div
          v-if="idx === 0"
          class="absolute -right-4 -top-4 w-20 h-20 bg-amber-300/20 rounded-full blur-xl pointer-events-none"
        ></div>
        <div>
          <div class="flex items-center justify-between gap-2 mb-3">
            <span
              class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border text-[11px] font-bold shadow-2xs"
              :class="podioBadgeClass(idx)"
            >
              <Award class="w-3.5 h-3.5" />
              <span>{{ idx === 0 ? '1° Puesto • Oro' : idx === 1 ? '2° Puesto • Plata' : '3° Puesto • Bronce' }}</span>
            </span>
            <div class="text-right">
              <div
                class="font-data-mono font-black tracking-tight leading-none"
                :class="idx === 0 ? 'text-2xl text-[#FF5E14]' : 'text-xl text-[#0B132B]'"
              >
                +{{ item.bonificacion.calificaBonificacion ? item.puntos : item.puntos }}
                <span class="text-xs font-bold text-slate-500 font-sans">pts</span>
              </div>
              <div v-if="esCorteMensualActivo" class="mt-1">
                <span
                  v-if="item.bonificacion.calificaBonificacion"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 border border-emerald-200 font-data-mono text-[10.5px] font-bold"
                >
                  {{ formatearCOP(item.bonificacion.totalBonificacionCop) }}{{ item.bonificacion.puntosExtra > 0 ? ` (+${item.bonificacion.puntosExtra} ex)` : '' }}
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 border border-slate-200 font-data-mono text-[10.5px] font-semibold"
                >
                  {{ item.puntos }}/{{ BONIF_META_PUNTOS }}.0 pts
                </span>
              </div>
            </div>
          </div>

          <div class="flex items-center gap-2.5 mb-2">
            <div
              class="w-10 h-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 font-mono shadow-2xs border"
              :class="podioAvatarClass(idx)"
            >
              {{ obtenerIniciales(item.nombre) }}
            </div>
            <div class="min-w-0">
              <h4 class="text-sm font-bold text-[#0B132B] truncate m-0 transition-colors group-hover:text-emerald-700">
                {{ item.nombre }}
              </h4>
              <div class="flex items-center gap-1.5 mt-1 flex-wrap">
                <span class="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold">
                  <MapPin class="w-3 h-3 text-slate-400" />
                  {{ item.zona || 'Santander' }}
                </span>
                <span
                  v-if="item.especialidad"
                  class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200/70 text-[10px] font-semibold font-mono"
                >
                  {{ item.especialidad }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div
          class="mt-2.5 pt-2.5 border-t flex items-center justify-between text-xs"
          :class="idx === 0 ? 'border-amber-200/60' : idx === 2 ? 'border-orange-200/60' : 'border-slate-200/80'"
        >
          <span class="font-data-mono text-[11px] text-slate-600 font-medium flex items-center gap-1">
            <CheckCircle2 class="w-3.5 h-3.5 text-emerald-600" />
            <span>{{ item.cerrados }} cerrados &bull; ø {{ promedioPts(item.puntos, item.cerrados) }} pts/tk</span>
          </span>
          <span
            v-if="idx === 0"
            class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#0B132B] text-white text-[11px] font-semibold group-hover:bg-[#FF5E14] transition-colors"
          >
            <span>Auditar</span>
            <ArrowRight class="w-3 h-3" />
          </span>
          <span
            v-else
            class="text-[11px] font-bold flex items-center gap-0.5"
            :class="idx === 2 ? 'text-amber-800 group-hover:underline' : 'text-slate-700 group-hover:text-[#0B132B]'"
          >
            <span>Auditar</span>
            <ArrowRight class="w-3 h-3" />
          </span>
        </div>
      </div>
    </div>

    <div
      v-else-if="!cargando"
      class="p-4 rounded-2xl bg-slate-50/90 border border-slate-200/80 text-center text-xs text-slate-500"
    >
      <Info class="w-6 h-6 text-slate-400 mx-auto mb-1" />
      <p class="font-semibold text-slate-700 m-0">Sin puntos registrados en el período seleccionado</p>
      <p class="text-[11px] text-slate-400 mt-0.5 m-0">
        Al alcanzar {{ BONIF_META_PUNTOS }} puntos en el mes se activa el bono de $200.000 COP más $40.000 COP por cada punto extra.
      </p>
    </div>

    <!-- 5. TABLA DENSA DESKTOP + TARJETAS MÓVILES -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-xs overflow-hidden">
      <div class="px-4 py-3 border-b border-slate-200/80 bg-white flex flex-wrap items-center justify-between gap-2">
        <div class="flex items-center gap-2">
          <ListChecks class="w-4 h-4 text-slate-500" />
          <span class="text-xs font-bold uppercase tracking-wider text-slate-700">Desglose Detallado por Técnico</span>
          <span class="text-[11px] text-slate-400 font-data-mono">&bull; {{ rankingFiltrado.length }} registros</span>
        </div>
        <div class="flex items-center gap-3 text-[11px] text-slate-500 max-sm:hidden">
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-emerald-500"></span><span>Bonifica (≥30 pts)</span></span>
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-sky-500"></span><span>En progreso (&lt;30)</span></span>
          <span class="inline-flex items-center gap-1"><span class="w-2 h-2 rounded-sm bg-slate-300"></span><span>Sin cierres</span></span>
        </div>
      </div>

      <div v-if="cargando && rankingFiltrado.length === 0" class="p-8 text-center">
        <RefreshCw class="w-6 h-6 text-emerald-600 animate-spin mx-auto mb-2" />
        <span class="text-xs font-semibold text-slate-600">Calculando liquidación de bonificaciones...</span>
      </div>

      <div v-else-if="rankingFiltrado.length === 0" class="p-8 text-center">
        <Info class="w-8 h-8 text-slate-300 mx-auto mb-2" />
        <strong class="text-slate-800 text-sm block">Sin registros para el criterio seleccionado</strong>
        <p class="mt-1 text-xs text-slate-500">No se encontraron técnicos que coincidan con la búsqueda o fechas indicadas.</p>
      </div>

      <template v-else>
        <!-- DESKTOP: TABLA DENSA -->
        <div class="max-sm:hidden overflow-x-auto">
          <table class="w-full text-left border-collapse">
            <thead>
              <tr class="bg-slate-50/90 border-b border-slate-200 text-slate-500 text-[10.5px] uppercase tracking-wider font-semibold">
                <th class="w-12 text-center py-2.5 px-3">#</th>
                <th class="text-left py-2.5 px-3">Técnico Responsable</th>
                <th class="text-right py-2.5 px-3">Cerrados</th>
                <th class="text-left py-2.5 pl-4 pr-3 min-w-[210px]">
                  {{ esCorteMensualActivo ? `Progreso Meta (${BONIF_META_PUNTOS} pts)` : 'Puntos Acumulados' }}
                </th>
                <th class="text-right py-2.5 px-3">Extras (&gt;30)</th>
                <th class="text-right py-2.5 px-3">Bonificación (COP)</th>
                <th class="w-28 text-center py-2.5 px-3">Acción</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="(r, idx) in rankingFiltrado"
                :key="r.id || r.nombre"
                @click="abrirDetalle(r, idx + 1)"
                class="border-b border-slate-100 transition-colors cursor-pointer group"
                :class="r.puntos > 0 ? 'hover:bg-emerald-50/40' : 'hover:bg-slate-50/90 text-slate-500'"
                :title="`Clic para abrir historial y auditoría de ${r.nombre}`"
              >
                <td class="text-center py-2.5 px-3">
                  <span
                    v-if="idx < 3 && r.puntos > 0"
                    class="w-6 h-6 rounded-full font-bold text-[11px] inline-flex items-center justify-center font-mono shadow-2xs border"
                    :class="
                      idx === 0
                        ? 'bg-amber-100 text-amber-800 border-amber-300'
                        : idx === 1
                          ? 'bg-slate-200 text-slate-700 border-slate-300'
                          : 'bg-orange-100 text-amber-800 border-orange-200'
                    "
                  >
                    {{ idx + 1 }}
                  </span>
                  <span v-else class="font-data-mono font-semibold text-xs text-slate-500">{{ idx + 1 }}</span>
                </td>
                <td class="py-2.5 px-3">
                  <div class="flex items-center gap-2.5">
                    <span
                      class="w-7 h-7 rounded-lg flex items-center justify-center text-[10px] font-bold font-mono transition-colors shrink-0 border"
                      :class="
                        r.bonificacion.calificaBonificacion
                          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          : r.puntos > 0
                            ? 'bg-amber-50 text-amber-800 border-amber-200/70'
                            : 'bg-slate-100 text-slate-400 border-slate-200/60'
                      "
                    >
                      {{ obtenerIniciales(r.nombre) }}
                    </span>
                    <div class="flex items-center gap-2 flex-wrap min-w-0">
                      <strong
                        class="text-xs sm:text-[13px] font-semibold transition-colors truncate"
                        :class="r.puntos > 0 ? 'text-[#0B132B] group-hover:text-emerald-800' : 'text-slate-600'"
                      >
                        {{ r.nombre }}
                      </strong>
                      <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-500 text-[10px] font-semibold uppercase">
                        {{ r.zona || 'Santander' }}
                      </span>
                      <span
                        v-if="r.especialidad"
                        class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200/70 text-[10px] font-semibold font-mono uppercase"
                      >
                        {{ r.especialidad }}
                      </span>
                    </div>
                  </div>
                </td>
                <td
                  class="text-right py-2.5 px-3 font-data-mono font-semibold text-xs sm:text-sm"
                  :class="r.puntos > 0 ? 'text-slate-800' : 'text-slate-400'"
                >
                  {{ r.cerrados || 0 }}
                </td>
                <td class="py-2.5 pl-4 pr-3 font-data-mono">
                  <div v-if="r.puntos > 0" class="flex items-center gap-2.5">
                    <span
                      class="inline-flex items-center px-2 py-0.5 rounded-full font-bold text-xs shrink-0 border"
                      :class="
                        r.bonificacion.calificaBonificacion
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                          : 'bg-sky-50 text-sky-700 border-sky-200'
                      "
                    >
                      +{{ r.puntos }} pts
                    </span>
                    <div
                      class="w-24 h-1.5 bg-slate-100 rounded-full overflow-hidden shrink-0"
                      :title="esCorteMensualActivo ? `${r.puntos} de ${BONIF_META_PUNTOS} pts` : `${r.puntos} pts`"
                    >
                      <div
                        class="h-full rounded-full transition-all"
                        :class="r.bonificacion.calificaBonificacion || !esCorteMensualActivo ? 'bg-emerald-500' : 'bg-sky-500'"
                        :style="{ width: `${porcentajeBarraFila(r.puntos)}%` }"
                      ></div>
                    </div>
                    <span
                      v-if="esCorteMensualActivo"
                      class="text-[10px] whitespace-nowrap"
                      :class="r.bonificacion.calificaBonificacion ? 'text-emerald-700 font-bold' : 'text-slate-400'"
                    >
                      {{ r.bonificacion.calificaBonificacion ? 'Meta OK' : `Faltan ${r.bonificacion.faltantesMeta}` }}
                    </span>
                  </div>
                  <span v-else class="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 text-[11px] font-medium">
                    0 pts
                  </span>
                </td>
                <td class="text-right py-2.5 px-3 font-data-mono text-xs font-semibold">
                  <template v-if="esCorteMensualActivo">
                    <span v-if="r.bonificacion.puntosExtra > 0" class="text-orange-600">+{{ r.bonificacion.puntosExtra }}</span>
                    <span v-else class="text-slate-300">0</span>
                  </template>
                  <span v-else class="text-slate-300">—</span>
                </td>
                <td class="text-right py-2.5 px-3 font-data-mono">
                  <template v-if="esCorteMensualActivo">
                    <div v-if="r.bonificacion.calificaBonificacion" class="inline-flex flex-col items-end">
                      <span class="inline-flex items-center px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-xs">
                        {{ formatearCOP(r.bonificacion.totalBonificacionCop) }}
                      </span>
                      <span class="text-[9.5px] text-slate-400 mt-0.5">
                        {{ r.bonificacion.puntosExtra > 0 ? `$200k + ${formatearCOP(r.bonificacion.bonoExtraCop)}` : 'Base ≥30 pts' }}
                      </span>
                    </div>
                    <span v-else class="text-[11px] text-slate-400">$0</span>
                  </template>
                  <span v-else class="text-[10px] text-slate-400 italic">Solo mensual</span>
                </td>
                <td class="text-center py-2.5 px-3">
                  <button
                    type="button"
                    @click.stop="abrirDetalle(r, idx + 1)"
                    class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all shadow-2xs cursor-pointer"
                    :class="
                      r.puntos > 0
                        ? 'text-slate-700 bg-white hover:bg-emerald-600 hover:text-white border-slate-200 hover:border-emerald-600'
                        : 'text-slate-500 bg-slate-50 hover:bg-slate-800 hover:text-white border-slate-200 hover:border-slate-800'
                    "
                  >
                    <span>{{ r.puntos > 0 ? 'Auditar' : 'Historial' }}</span>
                    <ArrowRight class="w-3 h-3" />
                  </button>
                </td>
              </tr>
            </tbody>
            <tfoot>
              <tr class="bg-slate-50/90 font-bold border-t-2 border-slate-200 text-slate-800 text-xs">
                <td colspan="2" class="p-3">TOTAL GENERAL ({{ rankingFiltrado.length }} técnicos)</td>
                <td class="text-right p-3 font-data-mono font-bold">{{ totalTicketsPeriodo }}</td>
                <td class="p-3 pl-4 text-emerald-700 font-data-mono font-bold">+{{ totalPuntosPeriodo.toFixed(1) }} pts</td>
                <td class="text-right p-3 font-data-mono font-bold text-orange-600">
                  {{ esCorteMensualActivo ? `+${totalPuntosExtra.toFixed(1)}` : '—' }}
                </td>
                <td class="text-right p-3 font-data-mono font-bold text-emerald-700">
                  {{ esCorteMensualActivo ? formatearCOP(totalBonificacionCop) : 'Solo mensual' }}
                </td>
                <td class="text-center p-3 text-[10.5px] font-semibold text-emerald-700">Auditado</td>
              </tr>
            </tfoot>
          </table>
        </div>

        <!-- MÓVIL: TARJETAS RESPONSIVAS -->
        <div class="sm:hidden flex flex-col divide-y divide-slate-100 bg-white">
          <div
            v-for="(r, idx) in rankingFiltrado"
            :key="`mob-${r.id || r.nombre}`"
            @click="abrirDetalle(r, idx + 1)"
            class="p-3.5 active:bg-slate-50 cursor-pointer"
            :class="r.puntos > 0 ? '' : 'bg-slate-50/40'"
          >
            <div class="flex items-start justify-between gap-2">
              <div class="flex items-start gap-2.5 min-w-0">
                <span
                  class="w-7 h-7 rounded-lg font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5 border"
                  :class="
                    r.bonificacion.calificaBonificacion
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : r.puntos > 0
                        ? 'bg-sky-50 text-[#0B132B] border-sky-200'
                        : 'bg-slate-100 text-slate-400 border-slate-200/70'
                  "
                >
                  {{ idx + 1 }}
                </span>
                <div class="min-w-0">
                  <div class="text-xs font-bold text-[#0B132B] truncate">{{ r.nombre }}</div>
                  <div class="flex items-center gap-1 mt-1 flex-wrap">
                    <span class="px-1.5 py-0.5 rounded bg-slate-100 text-slate-600 text-[10px] font-semibold uppercase">
                      {{ r.zona || 'Santander' }}
                    </span>
                    <span
                      v-if="r.especialidad"
                      class="px-1.5 py-0.5 rounded bg-sky-50 text-sky-700 border border-sky-200/70 text-[10px] font-semibold font-mono uppercase"
                    >
                      {{ r.especialidad }}
                    </span>
                  </div>
                </div>
              </div>
              <div class="text-right shrink-0">
                <span
                  v-if="r.puntos > 0"
                  class="inline-flex items-center px-2 py-0.5 rounded-full font-data-mono font-bold text-xs border"
                  :class="
                    r.bonificacion.calificaBonificacion
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-sky-50 text-sky-700 border-sky-200'
                  "
                >
                  +{{ r.puntos }} pts
                </span>
                <span v-else class="inline-flex items-center px-2 py-0.5 rounded-full bg-slate-100 text-slate-400 font-data-mono text-[11px] font-medium">
                  0 pts
                </span>
                <div class="text-[10.5px] font-data-mono text-slate-500 mt-0.5">{{ r.cerrados || 0 }} cerrados</div>
              </div>
            </div>

            <div v-if="esCorteMensualActivo && r.puntos > 0" class="mt-2 flex items-center gap-2">
              <div class="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                <div
                  class="h-full rounded-full"
                  :class="r.bonificacion.calificaBonificacion ? 'bg-emerald-500' : 'bg-sky-500'"
                  :style="{ width: `${r.bonificacion.porcentajeMeta}%` }"
                ></div>
              </div>
              <span
                class="font-data-mono text-[10.5px]"
                :class="r.bonificacion.calificaBonificacion ? 'text-emerald-700 font-bold' : 'text-slate-500'"
              >
                {{
                  r.bonificacion.calificaBonificacion
                    ? `${formatearCOP(r.bonificacion.totalBonificacionCop)}${r.bonificacion.puntosExtra > 0 ? ` (+${r.bonificacion.puntosExtra} ex)` : ''}`
                    : `Faltan ${r.bonificacion.faltantesMeta} pts`
                }}
              </span>
            </div>

            <div class="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px]">
              <span class="font-data-mono text-slate-500">
                <template v-if="esCorteMensualActivo">
                  Meta: <strong class="text-slate-700">{{ r.bonificacion.calificaBonificacion ? 'Cumplida' : `${r.puntos}/${BONIF_META_PUNTOS}` }}</strong>
                </template>
                <template v-else>
                  Promedio: <strong class="text-slate-700">{{ r.cerrados > 0 ? `${promedioPts(r.puntos, r.cerrados)} pts/tk` : '—' }}</strong>
                </template>
              </span>
              <button
                type="button"
                @click.stop="abrirDetalle(r, idx + 1)"
                class="min-h-[36px] inline-flex items-center gap-1 px-3 py-1 rounded-lg bg-white border border-slate-200 font-semibold text-xs active:scale-95"
                :class="r.puntos > 0 ? 'text-slate-700' : 'text-slate-500'"
              >
                <span>{{ r.puntos > 0 ? 'Auditar' : 'Historial' }}</span>
                <ArrowRight class="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div class="p-3.5 bg-slate-50/90 border-t-2 border-slate-200 flex items-center justify-between text-xs font-bold text-slate-800">
            <span>TOTAL ({{ rankingFiltrado.length }} técnicos &bull; {{ totalTicketsPeriodo }} tk)</span>
            <span class="font-data-mono text-emerald-700">
              {{ esCorteMensualActivo ? `${formatearCOP(totalBonificacionCop)} (+${totalPuntosPeriodo.toFixed(1)} pts)` : `+${totalPuntosPeriodo.toFixed(1)} pts` }}
            </span>
          </div>
        </div>
      </template>
    </div>

    <!-- 6. MODAL DRILLDOWN AUDITORÍA DEL TÉCNICO (CON NAVEGACIÓN ← MES ANTERIOR / MES SIGUIENTE →) -->
    <Teleport to="#modal-portal">
      <div
        v-if="tecnicoDetalle"
        class="fixed inset-0 bg-slate-900/60 backdrop-blur-xs z-[9500] flex items-center justify-center p-2 sm:p-4"
        @click="cerrarDetalle"
      >
        <div
          class="bg-white rounded-2xl border border-slate-200/90 shadow-2xl w-full max-w-5xl max-h-[90vh] flex flex-col overflow-hidden text-left font-sans text-slate-800"
          @click.stop
        >
          <!-- 1. HEADER EJECUTIVO -->
          <header class="shrink-0 px-4 sm:px-7 py-4 sm:py-5 bg-white border-b border-slate-200/80 flex items-center justify-between gap-3">
            <div class="flex items-center gap-3 sm:gap-3.5 min-w-0">
              <div class="w-10 h-10 sm:w-11 sm:h-11 rounded-2xl bg-[#0B132B] text-white flex items-center justify-center font-bold text-sm sm:text-base font-mono shadow-sm ring-4 ring-sky-50 shrink-0 select-none">
                {{ obtenerIniciales(tecnicoDetalle.nombre) }}
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
                  <h3 class="text-base sm:text-xl font-bold text-slate-900 tracking-tight truncate max-w-[220px] sm:max-w-none m-0">
                    {{ tecnicoDetalle.nombre }}
                  </h3>
                  <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
                    <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span> Cuadrilla Verificada
                  </span>
                  <span class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] sm:text-[11px] font-mono font-bold bg-amber-50 text-amber-700 border border-amber-200/80 whitespace-nowrap">
                    <Trophy class="w-3.5 h-3.5 text-amber-600" />
                    <span>Rank #{{ tecnicoDetalle.ranking }}</span>
                  </span>
                </div>
                <p class="text-[11px] sm:text-xs text-slate-500 mt-0.5 flex items-center gap-1.5 truncate m-0">
                  <span class="font-medium text-slate-600">Auditoría Individual</span>
                  <span class="text-slate-300">&bull;</span>
                  <span>Planilla de Bonificación</span>
                </p>
              </div>
            </div>
            <button
              type="button"
              @click="cerrarDetalle"
              class="min-h-[44px] min-w-[44px] sm:w-9 sm:h-9 rounded-xl bg-slate-100 hover:bg-slate-200/80 text-slate-400 hover:text-slate-700 flex items-center justify-center transition-all cursor-pointer border border-slate-200/60 shadow-2xs active:scale-95 shrink-0"
              title="Cerrar (Esc)"
            >
              <X class="w-4 h-4" />
            </button>
          </header>

          <!-- 2. BARRA DE GESTIÓN TEMPORAL (← Mes Anterior / Mes Siguiente → + Presets) -->
          <nav
            aria-label="Navegación temporal de auditoría"
            class="shrink-0 px-4 sm:px-7 py-2.5 sm:py-3 bg-slate-50/70 border-b border-slate-200/70 flex flex-wrap items-center justify-between gap-2.5"
          >
            <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap">
              <button
                type="button"
                @click="navegarMesDrilldown(-1)"
                class="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] sm:text-xs font-semibold flex items-center gap-1 transition-all shadow-2xs hover:border-slate-300 active:scale-95 cursor-pointer shrink-0"
                title="Mes Anterior"
              >
                <span>← Mes Anterior</span>
              </button>
              <div class="h-8 px-2.5 sm:px-3 rounded-lg bg-white border border-slate-200 text-slate-800 text-[11px] sm:text-xs font-semibold flex items-center gap-1.5 shadow-2xs whitespace-nowrap">
                <Calendar class="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span class="tracking-tight text-slate-700">{{ drilldownPeriodoLabel }}</span>
              </div>
              <button
                type="button"
                @click="navegarMesDrilldown(1)"
                class="h-8 px-2.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 text-[11px] sm:text-xs font-semibold flex items-center gap-1 transition-all shadow-2xs hover:border-slate-300 active:scale-95 cursor-pointer shrink-0"
                title="Mes Siguiente"
              >
                <span>Mes Siguiente →</span>
              </button>
            </div>

            <div class="bg-slate-200/60 p-1 rounded-xl flex items-center gap-1 border border-slate-200/70 select-none overflow-x-auto max-w-full">
              <button
                type="button"
                @click="aplicarPresetDrilldown('este_mes')"
                class="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap"
                :class="drilldownPresetActivo === 'este_mes' ? 'font-semibold text-slate-900 bg-white shadow-2xs' : 'font-medium text-slate-600 hover:text-slate-900'"
              >
                Este Mes
              </button>
              <button
                type="button"
                @click="aplicarPresetDrilldown('mes_anterior')"
                class="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap"
                :class="drilldownPresetActivo === 'mes_anterior' ? 'font-semibold text-slate-900 bg-white shadow-2xs' : 'font-medium text-slate-600 hover:text-slate-900'"
              >
                Mes Anterior
              </button>
              <button
                type="button"
                @click="aplicarPresetDrilldown('historico')"
                class="px-2.5 sm:px-3 py-1 sm:py-1.5 rounded-lg text-[11px] sm:text-xs transition-all cursor-pointer whitespace-nowrap"
                :class="drilldownPresetActivo === 'historico' ? 'font-semibold text-slate-900 bg-white shadow-2xs' : 'font-medium text-slate-600 hover:text-slate-900'"
              >
                Histórico Completo
              </button>
            </div>
          </nav>

          <!-- 3. CONTENIDO DINÁMICO -->
          <div class="flex-1 min-h-0 p-4 sm:p-7 overflow-y-auto space-y-4 sm:space-y-5">
            <!-- SKELETON -->
            <template v-if="cargandoDetalle && !(tecnicoDetalle.items || []).length">
              <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5 animate-pulse">
                <div v-for="n in 4" :key="n" class="h-24 bg-slate-100 rounded-xl border border-slate-200/60 p-4 space-y-2">
                  <div class="h-3 bg-slate-200 rounded w-20"></div>
                  <div class="h-7 bg-slate-300 rounded w-24"></div>
                </div>
              </div>
              <div class="bg-white rounded-xl border border-slate-200/80 p-5 space-y-3.5 animate-pulse">
                <div class="h-4 bg-slate-200 rounded w-48 mb-3"></div>
                <div class="h-10 bg-slate-100 rounded w-full"></div>
                <div class="h-10 bg-slate-100 rounded w-full"></div>
                <div class="h-10 bg-slate-100 rounded w-full"></div>
              </div>
            </template>

            <template v-else>
              <!-- 1. KPI RESUMEN CARDS (BENTO) -->
              <div class="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                <div class="p-4 rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-emerald-300 transition-colors">
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Puntos Acumulados</span>
                    <div class="w-7 h-7 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
                      <Sparkles class="w-4 h-4" />
                    </div>
                  </div>
                  <div class="mt-2.5">
                    <div class="text-2xl font-bold font-mono text-emerald-600 tracking-tight">
                      +{{ Number(tecnicoDetalle.puntos || 0).toFixed(1) }}
                      <span class="text-xs font-sans font-medium text-emerald-600/70">pts</span>
                    </div>
                    <p class="text-[11px] text-slate-400 mt-0.5 m-0">Liquidación para nómina</p>
                  </div>
                </div>

                <div class="p-4 rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-blue-300 transition-colors">
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Tickets Cerrados</span>
                    <div class="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <CheckCircle2 class="w-4 h-4" />
                    </div>
                  </div>
                  <div class="mt-2.5">
                    <div class="text-2xl font-bold font-mono text-slate-900 tracking-tight">
                      {{ tecnicoDetalle.cerrados || 0 }}
                      <span class="text-xs font-sans font-medium text-slate-400">
                        {{ tecnicoDetalle.cerrados === 1 ? 'orden' : 'órdenes' }}
                      </span>
                    </div>
                    <p class="text-[11px] text-slate-400 mt-0.5 m-0">
                      {{ tecnicoDetalle.cerrados === 1 ? '1 orden validada' : `${tecnicoDetalle.cerrados || 0} órdenes validadas` }}
                    </p>
                  </div>
                </div>

                <div class="p-4 rounded-xl bg-white border border-slate-200/80 shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-sky-300 transition-colors">
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">Promedio por Tarea</span>
                    <div class="w-7 h-7 rounded-lg bg-sky-50 text-sky-600 flex items-center justify-center">
                      <Gauge class="w-4 h-4" />
                    </div>
                  </div>
                  <div class="mt-2.5">
                    <div class="text-2xl font-bold font-mono text-slate-900 tracking-tight">
                      {{ promedioPts(tecnicoDetalle.puntos, tecnicoDetalle.cerrados) }}
                      <span class="text-xs font-sans font-medium text-slate-400">pts/tk</span>
                    </div>
                    <p class="text-[11px] text-slate-400 mt-0.5 m-0">Rendimiento por orden</p>
                  </div>
                </div>

                <div
                  class="p-4 rounded-xl bg-white border shadow-[0_1px_3px_rgba(0,0,0,0.02)] flex flex-col justify-between hover:border-amber-300 transition-colors"
                  :class="drilldownEsMensual && drilldownBono.calificaBonificacion ? 'border-emerald-200/90' : 'border-slate-200/80'"
                >
                  <div class="flex items-center justify-between">
                    <span class="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {{ drilldownEsMensual ? 'Bonificación Mes' : 'Posición Planilla' }}
                    </span>
                    <div
                      class="w-7 h-7 rounded-lg flex items-center justify-center"
                      :class="drilldownEsMensual && drilldownBono.calificaBonificacion ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'"
                    >
                      <Banknote v-if="drilldownEsMensual" class="w-4 h-4" />
                      <Award v-else class="w-4 h-4" />
                    </div>
                  </div>
                  <div class="mt-2.5">
                    <template v-if="drilldownEsMensual">
                      <div
                        class="text-2xl font-bold font-mono tracking-tight"
                        :class="drilldownBono.calificaBonificacion ? 'text-emerald-600' : 'text-slate-500'"
                      >
                        {{ drilldownBono.calificaBonificacion ? formatearCOP(drilldownBono.totalBonificacionCop) : '$0' }}
                        <span class="text-xs font-sans font-medium text-slate-400">COP</span>
                      </div>
                      <p class="text-[11px] text-slate-400 mt-0.5 m-0">
                        {{
                          drilldownBono.calificaBonificacion
                            ? (drilldownBono.puntosExtra > 0 ? `$200k + ${drilldownBono.puntosExtra} ex ($40k/pt)` : 'Meta 30 pts cumplida')
                            : `Faltan ${drilldownBono.faltantesMeta} pts para 30`
                        }}
                      </p>
                    </template>
                    <template v-else>
                      <div class="text-2xl font-bold font-mono text-amber-600 tracking-tight">
                        #{{ tecnicoDetalle.ranking }}
                        <span class="text-xs font-sans font-medium text-slate-400">Lugar</span>
                      </div>
                      <p class="text-[11px] text-slate-400 mt-0.5 m-0">Cuadrilla activa en nómina</p>
                    </template>
                  </div>
                </div>
              </div>

              <!-- 2. DESGLOSE DE ACTIVIDADES -->
              <div
                v-if="drilldownItems.length === 0"
                class="text-center py-12 px-4 bg-slate-50/70 border border-dashed border-slate-200 rounded-2xl flex flex-col items-center justify-center gap-2"
              >
                <div class="w-12 h-12 rounded-2xl bg-white border border-slate-200 shadow-2xs flex items-center justify-center text-slate-400">
                  <Info class="w-6 h-6" />
                </div>
                <h5 class="text-sm font-bold text-slate-800 mt-1 m-0">Sin órdenes cerradas en este período</h5>
                <p class="text-xs text-slate-500 max-w-md leading-relaxed m-0">
                  No se encontraron tickets en estado cerrado con bonificación registrada para el rango de fechas seleccionado.
                </p>
                <button
                  v-if="!drilldownState.modoHistorico"
                  type="button"
                  @click="aplicarPresetDrilldown('historico')"
                  class="mt-2 px-3.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-xs font-semibold text-sky-700 shadow-2xs transition-colors cursor-pointer flex items-center gap-1.5"
                >
                  <span>Ver Todo el Histórico del Técnico</span>
                  <ArrowRight class="w-3.5 h-3.5" />
                </button>
              </div>

              <div v-else class="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
                <div class="px-4 sm:px-5 py-3 bg-slate-50/80 border-b border-slate-200/80 flex items-center justify-between gap-2">
                  <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2 m-0">
                    <ListChecks class="w-4 h-4 text-blue-600" />
                    <span>Desglose de Actividades Otorgadas</span>
                    <span class="px-2 py-0.5 rounded-full bg-slate-200/70 text-slate-700 font-mono text-[10px] font-bold">
                      {{ drilldownItems.length }}
                    </span>
                  </h4>
                </div>

                <!-- DESKTOP TABLE -->
                <div class="max-md:hidden block overflow-x-auto max-h-[380px] overflow-y-auto">
                  <table class="w-full min-w-[720px] text-left text-xs border-collapse">
                    <thead class="bg-slate-50/90 text-slate-500 uppercase text-[10px] font-bold tracking-wider sticky top-0 z-10 border-b border-slate-200/80">
                      <tr>
                        <th class="py-3 px-3 text-center w-10 whitespace-nowrap">#</th>
                        <th class="py-3 px-3.5 min-w-[130px] whitespace-nowrap">Ticket ID</th>
                        <th class="py-3 px-3.5 min-w-[150px] whitespace-nowrap">Fecha de Cierre</th>
                        <th class="py-3 px-3.5 min-w-[230px] whitespace-nowrap">Actividad &bull; Cliente / Zona</th>
                        <th class="py-3 px-3.5 min-w-[190px] whitespace-nowrap">Observación / Nota</th>
                        <th class="py-3 px-4 min-w-[110px] text-right whitespace-nowrap">Puntaje</th>
                      </tr>
                    </thead>
                    <tbody class="divide-y divide-slate-100">
                      <tr v-for="(it, idx) in drilldownItemsPaginados" :key="`${it.ticket_id}-${idx}`" class="hover:bg-slate-50/90 transition-colors">
                        <td class="py-3 px-3 text-center text-slate-400 font-mono text-[11px] whitespace-nowrap">
                          {{ (drilldownState.pagina - 1) * drilldownPageSize + idx + 1 }}
                        </td>
                        <td class="py-3 px-3.5 whitespace-nowrap">
                          <span class="inline-flex items-center px-2.5 py-1 rounded-lg bg-blue-50/70 text-blue-700 font-mono font-bold text-xs border border-blue-200/60">
                            #{{ it.numero_ticket || it.ticket_id }}
                          </span>
                        </td>
                        <td class="py-3 px-3.5 text-slate-600 font-mono text-[11px] whitespace-nowrap">
                          <div class="flex items-center gap-1">
                            <Clock class="w-3.5 h-3.5 text-slate-400" />
                            <span>{{ it.fecha || '—' }}</span>
                          </div>
                        </td>
                        <td class="py-3 px-3.5 min-w-[230px]">
                          <div class="font-semibold text-slate-900 text-xs leading-snug">{{ it.actividad || '—' }}</div>
                          <div class="flex items-center gap-1.5 mt-0.5 text-[11px] text-slate-500 flex-wrap">
                            <span class="font-medium text-slate-700">{{ it.cliente_nombre || '—' }}</span>
                            <template v-if="it.zona">
                              <span class="text-slate-300">&bull;</span>
                              <span class="inline-flex items-center gap-0.5 text-slate-500 font-mono text-[10px]">
                                <MapPin class="w-3 h-3" />
                                {{ it.zona }}
                              </span>
                            </template>
                          </div>
                        </td>
                        <td class="py-3 px-3.5 text-slate-600 text-[11px] min-w-[190px]">
                          <div
                            v-if="it.observacion"
                            class="text-slate-600 text-[11px] line-clamp-2 bg-slate-50 p-1.5 rounded-lg border border-slate-100"
                            :title="it.observacion"
                          >
                            "{{ it.observacion }}"
                          </div>
                          <span v-else class="text-slate-400 italic">Sin observaciones</span>
                        </td>
                        <td class="py-3 px-4 text-right whitespace-nowrap">
                          <span class="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200/80 shadow-2xs">
                            +{{ Number(it.puntos || 0).toFixed(1) }} pts
                          </span>
                        </td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <!-- MOBILE CARDS -->
                <div class="block md:hidden max-h-[380px] overflow-y-auto p-3 space-y-3 bg-slate-50/40">
                  <div
                    v-for="(it, idx) in drilldownItemsPaginados"
                    :key="`ddm-${it.ticket_id}-${idx}`"
                    class="p-3.5 rounded-xl bg-white border border-slate-200/80 shadow-2xs space-y-2"
                  >
                    <div class="flex items-center justify-between gap-2">
                      <div class="flex items-center gap-1.5">
                        <span class="w-5 h-5 rounded-md bg-slate-100 text-slate-500 font-mono text-[10px] font-bold flex items-center justify-center">
                          {{ (drilldownState.pagina - 1) * drilldownPageSize + idx + 1 }}
                        </span>
                        <span class="inline-flex items-center px-2 py-0.5 rounded-lg bg-blue-50 text-blue-700 font-mono font-bold text-xs border border-blue-200/60">
                          #{{ it.numero_ticket || it.ticket_id }}
                        </span>
                      </div>
                      <span class="inline-flex items-center px-2 py-0.5 rounded-lg text-xs font-bold font-mono bg-emerald-50 text-emerald-700 border border-emerald-200/80 whitespace-nowrap">
                        +{{ Number(it.puntos || 0).toFixed(1) }} pts
                      </span>
                    </div>

                    <div>
                      <div class="font-bold text-slate-900 text-xs leading-snug">{{ it.actividad || '—' }}</div>
                      <div class="flex items-center gap-1.5 mt-1 text-[11px] text-slate-600 flex-wrap">
                        <span class="font-medium text-slate-800">{{ it.cliente_nombre || '—' }}</span>
                        <template v-if="it.zona">
                          <span class="text-slate-300">&bull;</span>
                          <span class="inline-flex items-center gap-0.5 text-slate-500 font-mono text-[10px]">
                            <MapPin class="w-3 h-3" />
                            {{ it.zona }}
                          </span>
                        </template>
                      </div>
                    </div>

                    <div class="flex items-center gap-1 pt-1 border-t border-slate-100 text-[10.5px] text-slate-500 font-mono">
                      <Clock class="w-3 h-3 text-slate-400" />
                      <span>{{ it.fecha || '—' }}</span>
                    </div>

                    <div v-if="it.observacion" class="text-slate-600 text-[11px] bg-slate-50 p-2 rounded-lg border border-slate-100 italic">
                      "{{ it.observacion }}"
                    </div>
                  </div>
                </div>

                <!-- PAGINACIÓN -->
                <div
                  v-if="drilldownItems.length > drilldownPageSize"
                  class="px-4 py-2.5 bg-slate-50 border-t border-slate-200 flex items-center justify-between gap-2 text-xs font-mono text-slate-600"
                >
                  <span>
                    Mostrando {{ (drilldownState.pagina - 1) * drilldownPageSize + 1 }}-{{ Math.min(drilldownItems.length, drilldownState.pagina * drilldownPageSize) }}
                    de {{ drilldownItems.length }} (Pág. {{ drilldownState.pagina }}/{{ drilldownTotalPags }})
                  </span>
                  <div class="flex items-center gap-1.5">
                    <button
                      type="button"
                      @click="drilldownState.pagina = Math.max(1, drilldownState.pagina - 1)"
                      :disabled="drilldownState.pagina <= 1"
                      class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer font-semibold disabled:opacity-45"
                    >
                      Anterior
                    </button>
                    <button
                      type="button"
                      @click="drilldownState.pagina = Math.min(drilldownTotalPags, drilldownState.pagina + 1)"
                      :disabled="drilldownState.pagina >= drilldownTotalPags"
                      class="px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:bg-slate-100 cursor-pointer font-semibold disabled:opacity-45"
                    >
                      Siguiente
                    </button>
                  </div>
                </div>
              </div>
            </template>
          </div>

          <!-- 4. FOOTER MAESTRO -->
          <footer class="shrink-0 px-4 sm:px-7 py-3 bg-slate-50/90 border-t border-slate-200/80 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5">
            <div class="text-[11px] sm:text-xs text-slate-500 font-medium flex items-center gap-2 min-w-0">
              <span class="relative flex h-2 w-2 shrink-0">
                <span class="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span class="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
              <span class="truncate">
                Total auditado:
                <strong class="text-slate-800 font-semibold">
                  {{ tecnicoDetalle.cerrados || 0 }} {{ tecnicoDetalle.cerrados === 1 ? 'orden' : 'órdenes' }}
                </strong>
                &bull;
                <strong class="text-emerald-700 font-bold">+{{ Number(tecnicoDetalle.puntos || 0).toFixed(1) }} pts</strong>
                <template v-if="drilldownEsMensual">
                  &bull; Bonificación mes:
                  <strong :class="drilldownBono.calificaBonificacion ? 'text-emerald-700 font-bold' : 'text-slate-600 font-bold'">
                    {{
                      drilldownBono.calificaBonificacion
                        ? formatearCOP(drilldownBono.totalBonificacionCop)
                        : `$0 (faltan ${drilldownBono.faltantesMeta} pts)`
                    }}
                  </strong>
                </template>
              </span>
            </div>
            <div class="flex items-center gap-2 shrink-0 justify-end">
              <button
                type="button"
                @click="exportarDetalleCSV"
                :disabled="drilldownItems.length === 0"
                class="h-9 px-3.5 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-100 border border-slate-200/80 transition-all inline-flex items-center gap-1.5 cursor-pointer shadow-2xs hover:border-slate-300 active:scale-95 whitespace-nowrap shrink-0 disabled:opacity-50"
                title="Descargar auditoría en formato CSV"
              >
                <Download class="w-4 h-4 text-emerald-600" />
                <span>Exportar CSV</span>
              </button>
              <button
                type="button"
                @click="cerrarDetalle"
                class="h-9 px-4 rounded-xl text-xs font-semibold text-white bg-slate-900 hover:bg-slate-800 transition-all inline-flex items-center justify-center gap-1 cursor-pointer shadow-2xs active:scale-95 whitespace-nowrap shrink-0"
              >
                <span>Cerrar</span>
                <span class="text-[10px] text-slate-400 font-mono">Esc</span>
              </button>
            </div>
          </footer>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import {
  ArrowRight,
  Award,
  Banknote,
  Calendar,
  CheckCircle2,
  Clock,
  Download,
  Gauge,
  Info,
  ListChecks,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  Sparkles,
  Trophy,
  Users,
  X
} from 'lucide-vue-next'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import {
  BONIF_META_PUNTOS,
  calcularBonificacionCOP,
  esPeriodoMensualBonificacion,
  formatearCOP,
  obtenerRangoPresetBonificacion,
  type PresetBonificacion
} from '@/utils/bonificaciones'

const teleopsStore = useTeleOpsStore()
const busqueda = ref('')
const soloConPuntos = ref(false)
const presetActivo = ref<PresetBonificacion | 'personalizado'>('este_mes')
const fechaDesde = ref('')
const fechaHasta = ref('')
const rangoActivo = ref({ desde: '', hasta: '' })
const puntosMesAnterior = ref<number | null>(null)
const cargando = ref(false)

const tecnicoDetalle = ref<any>(null)
const cargandoDetalle = ref(false)
const drilldownCache = new Map<string, any>()
const drilldownPageSize = 20
let reqSeq = 0
let drillReqSeq = 0
let fechaTimer: ReturnType<typeof setTimeout> | null = null

const drilldownState = reactive({
  tecnicoId: '',
  tecnicoNombre: '',
  zona: '',
  ranking: 1,
  desde: '',
  hasta: '',
  cursor: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
  modoHistorico: false,
  pagina: 1
})

const presetsLista: Array<{ id: PresetBonificacion; label: string }> = [
  { id: 'este_mes', label: 'Este Mes' },
  { id: 'mes_anterior', label: 'Mes Anterior' },
  { id: '15_dias', label: 'Últimos 15 días' },
  { id: 'ano_actual', label: 'Todo el Año' },
  { id: 'historico', label: 'Histórico Completo' }
]

const ranking = ref<Array<Record<string, any>>>([])

const esCorteMensualActivo = computed(() =>
  esPeriodoMensualBonificacion(rangoActivo.value.desde, rangoActivo.value.hasta)
)

const rankingConCop = computed(() =>
  ranking.value.map(r => ({
    ...r,
    bonificacion: calcularBonificacionCOP(Number(r.puntos || 0), esCorteMensualActivo.value)
  }))
)

const totalConPuntos = computed(() =>
  rankingConCop.value.filter(r => Number(r.puntos || 0) > 0).length
)

const totalCalificanRoster = computed(() =>
  esCorteMensualActivo.value
    ? rankingConCop.value.filter(r => Number(r.puntos || 0) >= BONIF_META_PUNTOS).length
    : 0
)

const rankingFiltrado = computed(() => {
  let lista = rankingConCop.value
  if (soloConPuntos.value) lista = lista.filter(r => Number(r.puntos || 0) > 0)
  const q = busqueda.value.trim().toLowerCase()
  if (!q) return lista
  return lista.filter(r =>
    String(r.nombre || '').toLowerCase().includes(q) ||
    String(r.zona || '').toLowerCase().includes(q) ||
    String(r.especialidad || '').toLowerCase().includes(q)
  )
})

const totalTicketsPeriodo = computed(() =>
  rankingFiltrado.value.reduce((acc, r) => acc + Number(r.cerrados || 0), 0)
)

const totalPuntosPeriodo = computed(() =>
  Number(rankingFiltrado.value.reduce((acc, r) => acc + Number(r.puntos || 0), 0).toFixed(1))
)

const totalPuntosExtra = computed(() =>
  Number(rankingFiltrado.value.reduce((acc, r) => acc + Number(r.bonificacion?.puntosExtra || 0), 0).toFixed(1))
)

const totalBonificacionCop = computed(() =>
  rankingFiltrado.value.reduce((acc, r) => acc + Number(r.bonificacion?.totalBonificacionCop || 0), 0)
)

const cantCalificanFiltrado = computed(() =>
  rankingFiltrado.value.filter(r => r.bonificacion?.calificaBonificacion).length
)

const maxPuntosPeriodo = computed(() =>
  rankingFiltrado.value.reduce((max, r) => Math.max(max, Number(r.puntos || 0)), 0)
)

const top3Podio = computed(() =>
  rankingConCop.value.filter(r => Number(r.puntos || 0) > 0).slice(0, 3)
)

const comparativoMesAnterior = computed(() => {
  if (presetActivo.value !== 'este_mes' || puntosMesAnterior.value === null) return null
  const delta = Math.round((totalPuntosPeriodo.value - puntosMesAnterior.value) * 10) / 10
  const pct = puntosMesAnterior.value > 0
    ? Math.round((delta / puntosMesAnterior.value) * 100)
    : null
  return { delta, pct }
})

const drilldownEsMensual = computed(() =>
  !drilldownState.modoHistorico && esPeriodoMensualBonificacion(drilldownState.desde, drilldownState.hasta)
)

const drilldownBono = computed(() =>
  calcularBonificacionCOP(Number(tecnicoDetalle.value?.puntos || 0), drilldownEsMensual.value)
)

const drilldownItems = computed(() =>
  Array.isArray(tecnicoDetalle.value?.items) ? tecnicoDetalle.value.items : []
)

const drilldownTotalPags = computed(() =>
  Math.max(1, Math.ceil(drilldownItems.value.length / drilldownPageSize))
)

const drilldownItemsPaginados = computed(() => {
  const pag = Math.max(1, Math.min(drilldownTotalPags.value, drilldownState.pagina))
  const ini = (pag - 1) * drilldownPageSize
  return drilldownItems.value.slice(ini, ini + drilldownPageSize)
})

const drilldownPeriodoLabel = computed(() => {
  if (drilldownState.modoHistorico) return 'Histórico Completo'
  if (drilldownState.desde && drilldownState.hasta) {
    if (drilldownState.desde.slice(0, 7) === drilldownState.hasta.slice(0, 7)) {
      const [y, m] = drilldownState.desde.split('-').map(Number)
      return formatearNombreMesAno(new Date(y, (m || 1) - 1, 1))
    }
    return `${drilldownState.desde} al ${drilldownState.hasta}`
  }
  return formatearNombreMesAno(drilldownState.cursor)
})

const drilldownPresetActivo = computed<'este_mes' | 'mes_anterior' | 'historico' | null>(() => {
  if (drilldownState.modoHistorico) return 'historico'
  const rEste = obtenerRangoPresetBonificacion('este_mes')
  if (drilldownState.desde === rEste.desde && drilldownState.hasta === rEste.hasta) return 'este_mes'
  const rAnt = obtenerRangoPresetBonificacion('mes_anterior')
  if (drilldownState.desde === rAnt.desde && drilldownState.hasta === rAnt.hasta) return 'mes_anterior'
  return null
})

function formatearNombreMesAno(d: Date): string {
  const meses = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre']
  return `${meses[d.getMonth()]} ${d.getFullYear()}`
}

function obtenerIniciales(nombre: string): string {
  return String(nombre || 'TK')
    .split(' ')
    .filter(Boolean)
    .map(w => w[0])
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

function promedioPts(puntos: unknown, cerrados: unknown): string {
  const c = Number(cerrados || 0)
  const p = Number(puntos || 0)
  return c > 0 ? (p / c).toFixed(1) : '0.0'
}

function porcentajeBarraFila(puntos: unknown): number {
  const p = Number(puntos || 0)
  if (esCorteMensualActivo.value) {
    return Math.min(100, Math.round((p / BONIF_META_PUNTOS) * 100))
  }
  if (maxPuntosPeriodo.value > 0 && p > 0) {
    return Math.max(8, Math.round((p / maxPuntosPeriodo.value) * 100))
  }
  return 0
}

function podioCardClass(idx: number, tresGanadores: boolean): string {
  if (idx === 0) {
    return `${tresGanadores ? 'md:order-2' : 'md:order-1'} order-1 bg-gradient-to-br from-amber-50/90 via-white to-orange-50/30 border-2 border-amber-300/90 shadow-sm hover:shadow-md`
  }
  if (idx === 1) {
    return `${tresGanadores ? 'md:order-1' : 'md:order-2'} order-2 bg-white border border-slate-300 shadow-2xs hover:shadow-md`
  }
  return 'md:order-3 order-3 bg-gradient-to-br from-orange-50/40 via-white to-white border border-orange-200/90 shadow-2xs hover:shadow-md'
}

function podioBadgeClass(idx: number): string {
  if (idx === 0) return 'bg-amber-100 text-amber-900 border-amber-300'
  if (idx === 1) return 'bg-slate-100 text-slate-700 border-slate-300'
  return 'bg-orange-50 text-amber-900 border-orange-200'
}

function podioAvatarClass(idx: number): string {
  if (idx === 0) return 'bg-amber-400/20 text-amber-900 border-amber-300'
  if (idx === 1) return 'bg-slate-100 text-slate-700 border-slate-200'
  return 'bg-orange-100/80 text-amber-900 border-orange-200'
}

async function cargarBonificaciones(desde = '', hasta = '', forzar = false) {
  const seq = ++reqSeq
  rangoActivo.value = { desde, hasta }
  const cacheKey = `bonificaciones:${desde}:${hasta}`
  const cached = !forzar ? teleopsStore.getDomain<Array<Record<string, any>>>(cacheKey) : null
  if (Array.isArray(cached) && cached.length > 0) {
    ranking.value = cached
  }
  cargando.value = true
  try {
    const mes = esPeriodoMensualBonificacion(desde, hasta) ? desde.slice(0, 7) : undefined
    const data = await api.getBonificaciones({ mes, desde: desde || undefined, hasta: hasta || undefined })
    if (seq !== reqSeq) return
    if (data?.ok && Array.isArray(data.ranking)) {
      const normalizado = data.ranking.map((r: any) => ({
        ...r,
        id: r.tecnicoId || r.id,
        nombre: r.tecnico || r.nombre,
        cerrados: r.ticketsCerrados ?? r.cerrados ?? 0,
        puntos: Number(r.puntos || 0),
        items: Array.isArray(r.items) ? r.items : []
      }))
      ranking.value = normalizado
      teleopsStore.setDomain(cacheKey, normalizado, true)
    }
  } catch {
    // Mantiene respaldo local si backend no está disponible
  } finally {
    if (seq === reqSeq) cargando.value = false
  }
}

async function cargarComparativoMesAnterior() {
  const prev = obtenerRangoPresetBonificacion('mes_anterior')
  try {
    const data = await api.getBonificaciones({ mes: prev.mes, desde: prev.desde, hasta: prev.hasta })
    if (data?.ok && Array.isArray(data.ranking)) {
      puntosMesAnterior.value = data.ranking.reduce((acc: number, r: any) => acc + Number(r.puntos || 0), 0)
    } else {
      puntosMesAnterior.value = null
    }
  } catch {
    puntosMesAnterior.value = null
  }
}

function aplicarPreset(preset: PresetBonificacion) {
  presetActivo.value = preset
  const r = obtenerRangoPresetBonificacion(preset)
  fechaDesde.value = r.desde
  fechaHasta.value = r.hasta
  cargarBonificaciones(r.desde, r.hasta)
  if (preset === 'este_mes') {
    cargarComparativoMesAnterior()
  } else {
    puntosMesAnterior.value = null
  }
}

function onCambioFechaManual() {
  presetActivo.value = 'personalizado'
  puntosMesAnterior.value = null
  if (fechaTimer) clearTimeout(fechaTimer)
  fechaTimer = setTimeout(() => {
    cargarBonificaciones(fechaDesde.value, fechaHasta.value)
  }, 200)
}

function restablecerFiltros() {
  busqueda.value = ''
  soloConPuntos.value = false
  aplicarPreset('este_mes')
}

function refrescarTodo() {
  drilldownCache.clear()
  cargarBonificaciones(rangoActivo.value.desde, rangoActivo.value.hasta, true)
  if (presetActivo.value === 'este_mes') {
    cargarComparativoMesAnterior()
  }
}

async function fetchDetalleDrilldown() {
  const tid = drilldownState.tecnicoId
  if (!tid || !tecnicoDetalle.value) return
  const seq = ++drillReqSeq
  const cacheKey = `${tid}_${drilldownState.modoHistorico ? 'hist' : `${drilldownState.desde}_${drilldownState.hasta}`}`
  const hit = drilldownCache.get(cacheKey)
  if (hit) {
    tecnicoDetalle.value = {
      ...tecnicoDetalle.value,
      nombre: hit.tecnicoNombre || tecnicoDetalle.value.nombre,
      cerrados: hit.totalTickets,
      puntos: hit.totalPuntos,
      items: hit.itemsNormalizados
    }
  }

  cargandoDetalle.value = true
  try {
    const mes = !drilldownState.modoHistorico && esPeriodoMensualBonificacion(drilldownState.desde, drilldownState.hasta)
      ? drilldownState.desde.slice(0, 7)
      : undefined
    const params = drilldownState.modoHistorico
      ? {}
      : { mes, desde: drilldownState.desde || undefined, hasta: drilldownState.hasta || undefined }
    const det = await api.getBonificacionesDetalle(tid, params)
    if (seq !== drillReqSeq || !tecnicoDetalle.value) return
    if (det?.ok && Array.isArray(det.items)) {
      const itemsNormalizados = det.items.map((it: any) => ({
        ...it,
        numero_ticket: it.ticket_id,
        cliente_nombre: it.entidad_nombre || '—',
        actividad: it.actividad_nombre || '—',
        fecha: it.fecha_cierre || '—',
        puntos: it.puntos_otorgados ?? it.puntos ?? 0
      }))
      drilldownCache.set(cacheKey, {
        tecnicoNombre: det.tecnicoNombre,
        totalTickets: det.totalTickets,
        totalPuntos: det.totalPuntos,
        itemsNormalizados
      })
      tecnicoDetalle.value = {
        ...tecnicoDetalle.value,
        nombre: det.tecnicoNombre || tecnicoDetalle.value.nombre,
        cerrados: det.totalTickets,
        puntos: det.totalPuntos,
        items: itemsNormalizados
      }
    }
  } catch {
    // Mantiene respaldo local si backend no responde
  } finally {
    if (seq === drillReqSeq) cargandoDetalle.value = false
  }
}

function abrirDetalle(row: any, rankIndex = 1) {
  const desde = rangoActivo.value.desde
  const hasta = rangoActivo.value.hasta
  const hoy = new Date()
  let cursor = new Date(hoy.getFullYear(), hoy.getMonth(), 1)
  let modoHistorico = false

  if (desde) {
    const parts = desde.split('-').map(Number)
    if (parts.length === 3 && parts[0] && parts[1]) {
      cursor = new Date(parts[0], parts[1] - 1, 1)
    }
  } else if (!desde && !hasta) {
    modoHistorico = true
  }

  drilldownState.tecnicoId = String(row?.tecnicoId || row?.id || '').trim()
  drilldownState.tecnicoNombre = String(row?.nombre || 'Técnico')
  drilldownState.zona = String(row?.zona || '')
  drilldownState.ranking = rankIndex
  drilldownState.desde = desde
  drilldownState.hasta = hasta
  drilldownState.cursor = cursor
  drilldownState.modoHistorico = modoHistorico
  drilldownState.pagina = 1

  tecnicoDetalle.value = {
    ...row,
    ranking: rankIndex,
    items: Array.isArray(row?.items) ? row.items : []
  }

  fetchDetalleDrilldown()
}

function navegarMesDrilldown(offset: number) {
  drilldownState.modoHistorico = false
  drilldownState.pagina = 1
  const next = new Date(drilldownState.cursor.getFullYear(), drilldownState.cursor.getMonth() + offset, 1)
  drilldownState.cursor = next
  const pad = (n: number) => String(n).padStart(2, '0')
  const y = next.getFullYear()
  const m = next.getMonth()
  drilldownState.desde = `${y}-${pad(m + 1)}-01`
  drilldownState.hasta = `${y}-${pad(m + 1)}-${pad(new Date(y, m + 1, 0).getDate())}`
  if (tecnicoDetalle.value) {
    tecnicoDetalle.value = { ...tecnicoDetalle.value, cerrados: 0, puntos: 0, items: [] }
  }
  fetchDetalleDrilldown()
}

function aplicarPresetDrilldown(preset: 'este_mes' | 'mes_anterior' | 'historico') {
  drilldownState.pagina = 1
  if (preset === 'historico') {
    drilldownState.modoHistorico = true
    drilldownState.desde = ''
    drilldownState.hasta = ''
  } else {
    const r = obtenerRangoPresetBonificacion(preset)
    drilldownState.modoHistorico = false
    drilldownState.desde = r.desde
    drilldownState.hasta = r.hasta
    const [y, m] = r.desde.split('-').map(Number)
    drilldownState.cursor = new Date(y, (m || 1) - 1, 1)
  }
  if (tecnicoDetalle.value) {
    tecnicoDetalle.value = { ...tecnicoDetalle.value, cerrados: 0, puntos: 0, items: [] }
  }
  fetchDetalleDrilldown()
}

function cerrarDetalle() {
  tecnicoDetalle.value = null
}

function descargarCSV(nombreArchivo: string, columnas: string[], filas: Array<Array<string | number>>) {
  const esc = (v: string | number) => `"${String(v ?? '').replace(/"/g, '""')}"`
  const csv = [columnas.join(','), ...filas.map(f => f.map(esc).join(','))].join('\n')
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = nombreArchivo
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}

function exportarCSV() {
  const cols = esCorteMensualActivo.value
    ? ['Puesto', 'Tecnico', 'Zona', 'Especialidad', 'Tickets_Cerrados', 'Puntos_Acumulados', 'Meta_Mensual', 'Cumple_Meta', 'Puntos_Extra', 'Bonificacion_COP', 'Promedio']
    : ['Puesto', 'Tecnico', 'Zona', 'Especialidad', 'Tickets_Cerrados', 'Puntos_Acumulados', 'Promedio']
  const rows = rankingFiltrado.value.map((r, idx) => {
    const prom = promedioPts(r.puntos, r.cerrados)
    if (esCorteMensualActivo.value) {
      return [
        idx + 1,
        r.nombre || '',
        r.zona || 'Santander',
        r.especialidad || 'Soporte',
        r.cerrados || 0,
        r.puntos || 0,
        BONIF_META_PUNTOS,
        r.bonificacion?.calificaBonificacion ? 'SI' : 'NO',
        r.bonificacion?.puntosExtra || 0,
        r.bonificacion?.totalBonificacionCop || 0,
        prom
      ]
    }
    return [idx + 1, r.nombre || '', r.zona || 'Santander', r.especialidad || 'Soporte', r.cerrados || 0, r.puntos || 0, prom]
  })
  descargarCSV('planilla_bonificaciones_ocatics.csv', cols, rows)
}

function exportarDetalleCSV() {
  if (!tecnicoDetalle.value || drilldownItems.value.length === 0) return
  const cols = ['#', 'Tecnico', 'Ticket_ID', 'Fecha_Cierre', 'Actividad', 'Entidad_Cliente', 'Zona', 'Puntos', 'Observacion']
  const rows = drilldownItems.value.map((it: any, idx: number) => [
    idx + 1,
    tecnicoDetalle.value.nombre || '',
    it.numero_ticket || it.ticket_id || '',
    it.fecha || '',
    it.actividad || '',
    it.cliente_nombre || '',
    it.zona || '',
    it.puntos || 0,
    it.observacion || ''
  ])
  const cleanName = String(tecnicoDetalle.value.nombre || 'tecnico').replace(/\s+/g, '_')
  const periodo = drilldownState.desde ? `${drilldownState.desde}_${drilldownState.hasta}` : 'Historico'
  descargarCSV(`Auditoria_Bonificaciones_${cleanName}_${periodo}.csv`, cols, rows)
}

const onKeyDown = (e: KeyboardEvent) => {
  if (e.key === 'Escape' && tecnicoDetalle.value) cerrarDetalle()
}

const onRefrescar = () => {
  cargarBonificaciones(rangoActivo.value.desde, rangoActivo.value.hasta, true)
}

onMounted(() => {
  aplicarPreset('este_mes')
  window.addEventListener('teleops:refrescar', onRefrescar)
  window.addEventListener('keydown', onKeyDown)
})

onUnmounted(() => {
  if (fechaTimer) clearTimeout(fechaTimer)
  window.removeEventListener('teleops:refrescar', onRefrescar)
  window.removeEventListener('keydown', onKeyDown)
})
</script>
