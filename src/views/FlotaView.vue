<template>
  <div id="vistaCombustible" class="flex flex-col w-full pb-8 text-slate-900 relative">
    <!-- Toast de Confirmación / Error -->
    <div 
      v-if="toastMsg"
      class="fixed bottom-6 right-8 z-[99999] flex items-center gap-2.5 px-4 py-2.5 rounded-xl shadow-2xl border backdrop-blur-md transition-all text-xs font-semibold"
      :class="toastError ? 'bg-rose-900/95 text-white border-rose-700' : 'bg-slate-900/95 text-white border-slate-700/80'"
    >
      <span class="material-symbols-outlined text-[18px]" :class="toastError ? 'text-rose-400' : 'text-emerald-400'">
        {{ toastError ? 'error' : 'check_circle' }}
      </span>
      <span>{{ toastMsg }}</span>
    </div>

    <!-- 1. ENCABEZADO Y CONTROLES SUPERIORES (Calco 1:1 Views_Combustible.html) -->
    <header class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 py-1 mb-3">
      <div>
        <h1 class="font-['Space_Grotesk',sans-serif] text-[18px] sm:text-[22px] font-bold text-[#111c2c] tracking-tight flex items-center gap-2 flex-wrap">
          <span>Control de Flota &amp; Combustible</span>
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200 font-sans">
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Soporte
          </span>
          <span v-if="cargando" class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-data-mono font-semibold bg-blue-50 text-blue-700 border border-blue-200">
            <span class="material-symbols-outlined text-[12px] animate-spin">sync</span>
            <span>Actualizando</span>
          </span>
        </h1>
        <p class="text-xs text-[#76767e] mt-0.5">Gestión de odómetros diarios, tanqueadas a conveniencia y rendimiento por vehículo</p>
      </div>

      <div class="grid grid-cols-2 sm:flex sm:items-center gap-2 w-full sm:w-auto">
        <button 
          type="button" 
          @click="abrirReporteGlobal"
          class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer truncate" 
          title="Ver análisis consolidado de la flota"
        >
          <span class="material-symbols-outlined text-[16px] text-[#0B132B]">bar_chart</span>
          <span>Reporte &amp; Gráficos</span>
        </button>

        <button 
          type="button" 
          @click="abrirModalNuevoVehiculo"
          class="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-bold text-white bg-[#FF5E14] hover:bg-[#e05210] rounded-lg shadow-xs active:scale-95 transition-all cursor-pointer truncate"
        >
          <span class="material-symbols-outlined text-[16px]">add</span>
          <span>Nuevo Vehículo</span>
        </button>
      </div>
    </header>

    <!-- 2. PANEL EJECUTIVO DE MÉTRICAS (4 KPIS COMPACTOS REALES) -->
    <section class="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3 mb-3">
      <!-- KPI 1: Gasto Combustible -->
      <div class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs hover:border-[#0B132B]/50 hover:shadow-md transition-all flex flex-col justify-between">
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-data-mono uppercase tracking-wider text-[#76767e] font-medium text-[10px] sm:text-[11px] block">Gasto Combustible</span>
            <div class="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span class="font-data-mono text-[18px] sm:text-[22px] font-bold text-[#111c2c]">$ {{ kpiTotalGasto.toLocaleString('es-CO') }}</span>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#f0f3ff] flex items-center justify-center text-amber-600 border border-slate-200/60 flex-shrink-0">
            <span class="material-symbols-outlined text-[17px]">local_gas_station</span>
          </div>
        </div>
        <div class="text-[9px] sm:text-[10px] font-data-mono text-[#76767e] pt-1 border-t border-slate-100 flex justify-between items-center">
          <span>Mes actual</span>
          <span class="text-amber-800 bg-amber-50 px-1 py-0.5 rounded border border-amber-200 font-semibold">Inversión</span>
        </div>
      </div>

      <!-- KPI 2: Recorrido Total Mes -->
      <div class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs hover:border-[#0B132B]/50 hover:shadow-md transition-all flex flex-col justify-between" title="Sumatoria de kilómetros recorridos por todos los vehículos en el mes actual">
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-data-mono uppercase tracking-wider text-[#76767e] font-medium text-[10px] sm:text-[11px] block">Recorrido Total Mes</span>
            <div class="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span class="font-data-mono text-[18px] sm:text-[22px] font-bold text-[#111c2c]">{{ kpiTotalKm.toLocaleString('es-CO') }} Km</span>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#f0f3ff] flex items-center justify-center text-sky-700 border border-slate-200/60 flex-shrink-0">
            <span class="material-symbols-outlined text-[17px]">route</span>
          </div>
        </div>
        <div class="text-[9px] sm:text-[10px] font-data-mono text-[#76767e] pt-1 border-t border-slate-100 flex justify-between items-center">
          <span>Mes actual</span>
          <span class="text-blue-800 bg-blue-50 px-1 py-0.5 rounded border border-blue-200 font-semibold">Σ(Km Mes)</span>
        </div>
      </div>

      <!-- KPI 3: Rendimiento Flota -->
      <div class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs hover:border-[#0B132B]/50 hover:shadow-md transition-all flex flex-col justify-between">
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-data-mono uppercase tracking-wider text-[#76767e] font-medium text-[10px] sm:text-[11px] block">Rendimiento Flota</span>
            <div class="flex items-baseline gap-1 sm:gap-1.5 mt-0.5">
              <span class="font-data-mono text-[18px] sm:text-[22px] font-bold text-[#111c2c]">{{ kpiRendimientoProm }} Km/Gal</span>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#f0f3ff] flex items-center justify-center text-emerald-600 border border-slate-200/60 flex-shrink-0">
            <span class="material-symbols-outlined text-[17px]">speed</span>
          </div>
        </div>
        <div class="text-[9px] sm:text-[10px] font-data-mono text-[#76767e] pt-1 border-t border-slate-100 flex justify-between items-center gap-1">
          <span class="truncate">{{ kpiRendimientoSub }}</span>
          <span class="text-emerald-800 bg-emerald-50 px-1 py-0.5 rounded border border-emerald-200 font-semibold shrink-0">Eficiencia</span>
        </div>
      </div>

      <!-- KPI 4: Parque Automotor -->
      <div class="relative overflow-hidden rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs hover:border-[#0B132B]/50 hover:shadow-md transition-all flex flex-col justify-between">
        <div class="flex items-start justify-between mb-1">
          <div>
            <span class="font-data-mono uppercase tracking-wider text-[#76767e] font-medium text-[10px] sm:text-[11px] block">Parque Automotor</span>
            <div class="flex items-center gap-2 mt-0.5">
              <span class="font-data-mono text-[18px] sm:text-[22px] font-bold text-[#111c2c]">{{ vehiculos.length }}</span>
              <button
                v-if="cantAbiertas > 0"
                type="button"
                @click="filtroTipo = filtroTipo === 'ABIERTAS' ? 'TODOS' : 'ABIERTAS'"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-data-mono font-bold bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 cursor-pointer transition-colors"
                title="Filtrar vehículos con jornada abierta"
              >
                <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                <span>{{ cantAbiertas }} {{ cantAbiertas === 1 ? 'abierta' : 'abiertas' }}</span>
              </button>
            </div>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-[#f0f3ff] flex items-center justify-center text-[#0B132B] border border-slate-200/60 flex-shrink-0">
            <span class="material-symbols-outlined text-[17px]">two_wheeler</span>
          </div>
        </div>
        <div class="text-[9px] sm:text-[10px] font-data-mono text-[#76767e] pt-1 border-t border-slate-100 flex justify-between items-center gap-1">
          <span class="truncate">{{ cantMotos }} Motos &bull; {{ cantCamionetas }} Camionetas</span>
          <span class="text-slate-700 bg-slate-100 px-1 py-0.5 rounded border border-slate-200 font-semibold whitespace-nowrap shrink-0">Activos</span>
        </div>
      </div>
    </section>

    <!-- 3. BARRA DE FILTROS Y BÚSQUEDA -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-2.5 p-2 bg-white rounded-xl border border-slate-200/80 shadow-2xs mb-3">
      <div class="relative flex-1 max-w-md">
        <span class="material-symbols-outlined absolute left-2.5 top-1/2 -translate-y-1/2 text-[16px] text-slate-400">search</span>
        <input 
          type="text" 
          v-model="filtroTexto"
          placeholder="Buscar placa, modelo, técnico..." 
          class="w-full pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14] focus:bg-white text-slate-700 font-sans"
        />
      </div>

      <div class="flex items-center gap-1.5 overflow-x-auto pb-0.5 sm:pb-0">
        <button 
          type="button" 
          @click="filtroTipo = 'TODOS'"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
          :class="filtroTipo === 'TODOS' ? 'bg-slate-800 text-white shadow-2xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80'"
        >
          <span>Todos</span>
          <span class="text-[10px] font-data-mono opacity-80">{{ vehiculos.length }}</span>
        </button>
        <button 
          type="button" 
          @click="filtroTipo = 'MOTO'"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
          :class="filtroTipo === 'MOTO' ? 'bg-slate-800 text-white shadow-2xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80'"
        >
          <span class="material-symbols-outlined text-[14px]">two_wheeler</span>
          <span>Motos</span>
          <span class="text-[10px] font-data-mono opacity-80">{{ cantMotos }}</span>
        </button>
        <button 
          type="button" 
          @click="filtroTipo = 'CAMIONETA'"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
          :class="filtroTipo === 'CAMIONETA' ? 'bg-slate-800 text-white shadow-2xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80'"
        >
          <span class="material-symbols-outlined text-[14px]">local_shipping</span>
          <span>Camionetas</span>
          <span class="text-[10px] font-data-mono opacity-80">{{ cantCamionetas }}</span>
        </button>
        <button 
          type="button" 
          @click="filtroTipo = 'ABIERTAS'"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
          :class="filtroTipo === 'ABIERTAS' ? 'bg-amber-600 text-white border border-amber-600 shadow-2xs' : 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'"
        >
          <span class="w-1.5 h-1.5 rounded-full" :class="filtroTipo === 'ABIERTAS' ? 'bg-white' : 'bg-amber-500'"></span>
          <span>Jornadas Abiertas</span>
          <span class="text-[10px] font-data-mono font-bold">{{ cantAbiertas }}</span>
        </button>
        <button 
          type="button" 
          @click="filtroTipo = 'SIN_ASIGNAR'"
          class="inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer whitespace-nowrap shrink-0"
          :class="filtroTipo === 'SIN_ASIGNAR' ? 'bg-slate-800 text-white shadow-2xs' : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200/80'"
        >
          <span class="material-symbols-outlined text-[14px]">inventory_2</span>
          <span>En Reserva</span>
          <span class="text-[10px] font-data-mono opacity-80">{{ cantReserva }}</span>
        </button>
      </div>
    </div>

    <!-- 4. GRID DE TARJETAS DE VEHÍCULOS (Calco 1:1 Views_Combustible_Logica.js.html) -->
    <div v-if="vehiculosFiltrados.length === 0 && !cargando" class="py-12 text-center text-slate-400 bg-white rounded-xl border border-slate-200">
      <span class="material-symbols-outlined text-[36px] text-slate-300 mb-2 block">two_wheeler</span>
      <p class="text-sm font-semibold text-slate-600">No se encontraron vehículos</p>
      <p class="text-xs text-slate-400 mt-1">Registra un vehículo o ajusta los filtros de búsqueda.</p>
    </div>

    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5 sm:gap-4">
      <div 
        v-for="v in vehiculosFiltrados" 
        :key="v.vehiculo_id"
        class="bg-white rounded-xl border border-slate-200/80 shadow-xs hover:border-blue-400 hover:shadow-md transition-all p-3.5 flex flex-col justify-between gap-2.5 h-full"
        :class="obtenerGlowVehiculo(v)"
      >
        <!-- Header Tarjeta -->
        <div class="flex items-center justify-between gap-2 border-b border-slate-100 pb-2">
          <div class="flex items-center gap-1.5">
            <button 
              type="button" 
              @click="abrirModalHistorial(v)"
              class="font-data-mono text-[12px] font-bold text-[#0B132B] hover:underline whitespace-nowrap bg-blue-50/80 hover:bg-blue-100 px-2 py-0.5 rounded border border-blue-200 transition-colors cursor-pointer"
            >
              #{{ v.placa }}
            </button>
            <span 
              v-if="v.tipo === 'CAMIONETA'"
              class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-data-mono text-[10px] font-semibold bg-amber-50 text-amber-800 border border-amber-200"
            >
              <span class="material-symbols-outlined text-[12px] text-amber-600">local_shipping</span>
              <span>CAMIONETA</span>
            </span>
            <span 
              v-else
              class="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-full font-data-mono text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-200"
            >
              <span class="material-symbols-outlined text-[12px] text-sky-700">two_wheeler</span>
              <span>MOTO</span>
            </span>
          </div>
          <span class="font-data-mono text-[9px] text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded uppercase">{{ v.zona_base || 'SANTANDER' }}</span>
        </div>

        <!-- Nombre, Marca, Editar y Técnico(s) -->
        <div class="flex flex-col gap-1">
          <div class="flex items-start justify-between gap-2">
            <div class="min-w-0">
              <h3 
                @click="abrirModalHistorial(v)"
                class="font-semibold text-[13px] text-slate-900 leading-snug break-words hover:text-sky-700 transition-colors line-clamp-1 cursor-pointer" 
                :title="v.nombre_identificador"
              >
                {{ v.nombre_identificador }}
              </h3>
              <p class="text-xs text-slate-500 leading-tight line-clamp-1" :title="v.marca_modelo">
                {{ v.marca_modelo || 'Sin marca/modelo' }}
              </p>
            </div>
            <div class="flex items-center gap-1 shrink-0">
              <button
                v-if="puedeEditarFlota"
                type="button"
                @click="abrirModalReasignarVehiculo(v)"
                class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 hover:border-amber-300 font-data-mono text-[10px] font-medium transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0"
                title="Reasignar conductor principal o secundario"
              >
                <span class="material-symbols-outlined text-[11px]">swap_horiz</span>
                <span>Reasignar</span>
              </button>
              <button 
                type="button" 
                @click="abrirModalEditarVehiculo(v)"
                class="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-md bg-slate-50 hover:bg-blue-50 text-slate-600 hover:text-blue-700 border border-slate-200 hover:border-blue-300 font-data-mono text-[10px] font-medium transition-all cursor-pointer shadow-2xs active:scale-95 shrink-0" 
                title="Editar vehículo o kilometraje inicial"
              >
                <span class="material-symbols-outlined text-[11px]">edit</span>
                <span>Editar</span>
              </button>
            </div>
          </div>

          <div class="min-h-[20px] flex items-start gap-1.5 text-[10.5px] text-slate-600 font-data-mono mt-0.5">
            <span class="material-symbols-outlined text-[14px] text-slate-500 shrink-0 mt-0.5">engineering</span>
            <span class="inline-flex items-center gap-1 flex-wrap leading-tight text-[11px]">
              <template v-if="!v.tecnico_id || v.tecnico_id === 'SIN_ASIGNAR'">
                <span class="text-slate-400 italic">Sin Asignar (En Reserva)</span>
              </template>
              <template v-else-if="v.tecnico_secundario_nombre">
                <strong class="text-slate-800">{{ v.tecnico_nombre }}</strong>
                <span class="text-slate-400 font-normal">•</span>
                <strong class="text-slate-800">{{ v.tecnico_secundario_nombre }}</strong>
              </template>
              <template v-else>
                <strong class="text-slate-800">{{ v.tecnico_nombre }}</strong>
              </template>
            </span>
          </div>
        </div>

        <!-- Mini-Grid 2x2 de Métricas -->
        <div class="grid grid-cols-2 gap-1.5 py-1 text-center border-t border-slate-100">
          <div class="bg-white p-1.5 rounded-lg border border-slate-200/80" :title="`Odómetro actual: ${Number(v.kilometraje_actual).toLocaleString('es-CO')} Km (Base: ${Number(v.kilometraje_inicial).toLocaleString('es-CO')} Km)`">
            <span class="text-[9px] font-data-mono uppercase tracking-wider text-[#76767e] block truncate">Odómetro Total</span>
            <span class="font-data-mono text-[11.5px] font-bold text-[#111c2c] block truncate">{{ Number(v.kilometraje_actual || 0).toLocaleString('es-CO') }} Km</span>
          </div>
          <div class="bg-white p-1.5 rounded-lg border border-slate-200/80">
            <span class="text-[9px] font-data-mono uppercase tracking-wider text-[#76767e] block truncate">Km Mes Actual</span>
            <span class="font-data-mono text-[11.5px] font-bold text-blue-700 block truncate">{{ Number(v.km_mes || 0).toLocaleString('es-CO') }} Km</span>
          </div>
          <div class="bg-white p-1.5 rounded-lg border border-slate-200/80">
            <span class="text-[9px] font-data-mono uppercase tracking-wider text-[#76767e] block truncate">Gasto Mes</span>
            <span class="font-data-mono text-[11.5px] font-bold text-amber-800 block truncate">$ {{ Number(v.gasto_mes || 0).toLocaleString('es-CO') }}</span>
          </div>
          <div class="bg-white p-1.5 rounded-lg border border-slate-200/80">
            <span class="text-[9px] font-data-mono uppercase tracking-wider text-[#76767e] block truncate">Rendimiento</span>
            <span class="font-data-mono text-[11.5px] font-bold text-emerald-700 block truncate">
              {{ v.rendimiento_km_galon > 0 ? `${v.rendimiento_km_galon} Km/Gal` : '—' }}
            </span>
          </div>
        </div>

        <!-- Estado de Jornada de Hoy -->
        <div class="flex items-center justify-between text-xs pt-1.5 border-t border-slate-100">
          <span class="text-[10.5px] text-slate-500 font-data-mono">Jornada de hoy:</span>
          <span 
            v-if="v.estado_jornada_hoy === 'EN_RUTA'"
            class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border bg-amber-50 text-amber-800 border-amber-200 whitespace-nowrap"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500 animate-pulse"></span>
            En Ruta ({{ Number(v.jornada_hoy_inicial || 0).toLocaleString('es-CO') }} Km)
          </span>
          <span 
            v-else-if="v.estado_jornada_hoy === 'CERRADA'"
            class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border bg-emerald-50 text-emerald-800 border-emerald-200 whitespace-nowrap"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
            Cerrada ({{ Number((v.jornada_hoy_final || 0) - (v.jornada_hoy_inicial || 0)).toLocaleString('es-CO') }} Km)
          </span>
          <span 
            v-else-if="v.jornada_abierta_previa"
            class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border bg-amber-50 text-amber-800 border-amber-200 whitespace-nowrap"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
            Abierta {{ v.jornada_abierta_previa.fecha }}
          </span>
          <span 
            v-else
            class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10.5px] font-semibold border bg-slate-50 text-slate-600 border-slate-200 whitespace-nowrap"
          >
            <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
            Sin Iniciar Hoy
          </span>
        </div>

        <!-- 4 Botones de Acción Operativa Canónicos -->
        <div class="mt-auto pt-2 border-t border-slate-100 grid grid-cols-2 sm:grid-cols-4 gap-1.5">
          <button 
            type="button" 
            @click="abrirModalKmInicial(v)"
            title="Registrar Km Inicial de Salida" 
            class="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 active:scale-95 text-emerald-800 text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
          >
            <span class="material-symbols-outlined text-[13px] text-emerald-700">wb_twilight</span>
            <span>Salida</span>
          </button>
          <button 
            type="button" 
            @click="abrirModalKmFinal(v)"
            title="Cerrar Jornada con Km Final" 
            class="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 border border-blue-200 active:scale-95 text-blue-800 text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
          >
            <span class="material-symbols-outlined text-[13px] text-blue-700">flag</span>
            <span>Llegada</span>
          </button>
          <button 
            type="button" 
            @click="abrirModalTanqueo(v)"
            title="Registrar Recibo de Combustible" 
            class="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg bg-amber-50 hover:bg-amber-100 border border-amber-200 active:scale-95 text-[#9f3600] text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
          >
            <span class="material-symbols-outlined text-[13px] text-[#ff5e14]">local_gas_station</span>
            <span>Tanqueo</span>
          </button>
          <button 
            type="button" 
            @click="abrirModalHistorial(v)"
            title="Ver Historial de Recorridos y Gasolina" 
            class="inline-flex items-center justify-center gap-1 px-1.5 py-1 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-[11px] font-semibold transition-all cursor-pointer shadow-2xs"
          >
            <span class="material-symbols-outlined text-[13px] text-slate-600">history</span>
            <span>Detalle</span>
          </button>
        </div>
      </div>
    </div>

    <!-- ============================================================
         MODALES OPERATIVOS CANÓNICOS (Teleport a body z-[9500])
         ============================================================ -->
    <Teleport to="body">
      <!-- MODAL 1: KM INICIAL (SALIDA) -->
      <div v-if="modalActivo === 'km_inicial'" @click.self="modalActivo = null" class="fixed inset-0 z-[9500] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-emerald-600">wb_twilight</span>
              <div>
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">Registrar Km Inicial (Salida)</h3>
                <p class="text-[11px] text-slate-500 font-data-mono">{{ vehiculoActivo?.placa }} &bull; {{ vehiculoActivo?.nombre_identificador }}</p>
              </div>
            </div>
            <button type="button" @click="modalActivo = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <form @submit.prevent="enviarKmInicial" class="p-4 space-y-3">
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Fecha de la Jornada (Permite retroactiva)</label>
              <input type="date" v-model="formKmIni.fecha" required class="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Kilometraje Inicial (Odómetro Salida)</label>
              <input type="number" v-model.number="formKmIni.km_inicial" min="1" step="1" required placeholder="Ej: 12500" class="w-full text-sm font-data-mono font-bold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              <div class="text-[10px] text-slate-400 mt-0.5">Último odómetro registrado: {{ Number(vehiculoActivo?.kilometraje_actual || 0).toLocaleString('es-CO') }} Km</div>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Observaciones (Opcional)</label>
              <input type="text" v-model="formKmIni.observaciones" placeholder="Ej: Salida a mantenimiento en Barbosa" class="w-full text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
            </div>
            <div class="pt-2 flex justify-end gap-2">
              <button type="button" @click="modalActivo = null" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" :disabled="enviando" class="px-4 py-1.5 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg shadow-sm cursor-pointer disabled:opacity-50">Guardar Salida</button>
            </div>
          </form>
        </div>
      </div>

      <!-- MODAL 2: KM FINAL (LLEGADA / CIERRE JORNADA) -->
      <div v-if="modalActivo === 'km_final'" @click.self="modalActivo = null" class="fixed inset-0 z-[9500] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-sky-700">flag</span>
              <div>
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">Registrar Km Final (Cierre Jornada)</h3>
                <p class="text-[11px] text-slate-500 font-data-mono">{{ vehiculoActivo?.placa }} &bull; {{ vehiculoActivo?.nombre_identificador }}</p>
              </div>
            </div>
            <button type="button" @click="modalActivo = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <form @submit.prevent="enviarKmFinal" class="p-4 space-y-3">
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Fecha de la Jornada (Permite retroactiva)</label>
              <input type="date" v-model="formKmFin.fecha" required class="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Kilometraje Final (Odómetro Llegada)</label>
              <input type="number" v-model.number="formKmFin.km_final" min="1" step="1" required placeholder="Ej: 12580" class="w-full text-sm font-data-mono font-bold px-3 py-2 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              <div v-if="recorridoEnVivo !== null" class="mt-1.5 px-2.5 py-1 text-xs font-bold rounded-lg font-data-mono" :class="recorridoEnVivo >= 0 ? 'bg-blue-50 text-blue-700' : 'bg-rose-50 text-rose-700'">
                {{ recorridoEnVivo >= 0 ? `Recorrido calculado: +${recorridoEnVivo.toLocaleString('es-CO')} Km` : `Error: Km final menor al inicial (${kmBaseCalculo})` }}
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Observaciones (Opcional)</label>
              <input type="text" v-model="formKmFin.observaciones" placeholder="Ej: Regreso a base sin novedad" class="w-full text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
            </div>
            <div class="pt-2 flex justify-end gap-2">
              <button type="button" @click="modalActivo = null" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" :disabled="enviando" class="px-4 py-1.5 text-xs font-bold text-white bg-[#0B132B] hover:bg-[#1B284F] rounded-lg shadow-sm cursor-pointer disabled:opacity-50 whitespace-nowrap">Cerrar Jornada</button>
            </div>
          </form>
        </div>
      </div>

      <!-- MODAL 3: RECIBO DE COMBUSTIBLE / TANQUEADA -->
      <div v-if="modalActivo === 'tanqueo'" @click.self="modalActivo = null" class="fixed inset-0 z-[9500] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md flex flex-col overflow-hidden">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-[#FF5E14]">local_gas_station</span>
              <div>
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">Registrar Recibo de Combustible</h3>
                <p class="text-[11px] text-slate-500 font-data-mono">{{ vehiculoActivo?.placa }} &bull; {{ vehiculoActivo?.nombre_identificador }}</p>
              </div>
            </div>
            <button type="button" @click="modalActivo = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <form @submit.prevent="enviarTanqueo" class="p-4 space-y-3">
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Fecha del Recibo (Retroactiva)</label>
              <input type="date" v-model="formTanq.fecha" required class="w-full text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Valor Total ($ COP)</label>
                <input type="number" v-model.number="formTanq.valor_cop" step="1" min="1" required placeholder="Ej: 25000" class="w-full text-xs font-data-mono font-bold px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Galones (Opcional)</label>
                <input type="number" v-model.number="formTanq.galones" step="0.01" min="0" placeholder="Ej: 1.45" class="w-full text-xs font-data-mono font-bold px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              </div>
            </div>
            <div class="px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-[11px] text-slate-600 font-data-mono text-right">
              <template v-if="formTanq.valor_cop > 0 && formTanq.galones > 0">
                Precio calculado: <strong class="text-slate-900">$ {{ Math.round(formTanq.valor_cop / formTanq.galones).toLocaleString('es-CO') }} / Gal</strong>
              </template>
              <template v-else>Si el recibo no indica galones, déjalo vacío.</template>
            </div>
            <div class="pt-2 flex justify-end gap-2">
              <button type="button" @click="modalActivo = null" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" :disabled="enviando" class="px-4 py-1.5 text-xs font-bold text-white bg-[#FF5E14] hover:bg-[#e05210] rounded-lg shadow-sm cursor-pointer disabled:opacity-50">Guardar Recibo</button>
            </div>
          </form>
        </div>
      </div>

      <!-- MODAL 4: REGISTRAR / EDITAR VEHÍCULO -->
      <div v-if="modalActivo === 'vehiculo'" @click.self="modalActivo = null" class="fixed inset-0 z-[9500] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md flex flex-col overflow-hidden max-h-[90vh]">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-[#0B132B]">directions_car</span>
              <div>
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">{{ formVeh.vehiculo_id ? `Editar Vehículo ${formVeh.placa}` : 'Registrar Nuevo Vehículo' }}</h3>
                <p class="text-[11px] text-slate-500">Parque automotor oficial de OCA TICS</p>
              </div>
            </div>
            <button type="button" @click="modalActivo = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <form @submit.prevent="enviarVehiculo" class="p-4 space-y-3 overflow-y-auto flex-1">
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Tipo de Vehículo</label>
                <select v-model="formVeh.tipo" required class="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]">
                  <option value="MOTO">MOTO</option>
                  <option value="CAMIONETA">CAMIONETA</option>
                </select>
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Placa</label>
                <input type="text" v-model="formVeh.placa" required placeholder="Ej: ABC-12D" class="w-full text-xs uppercase font-data-mono font-bold px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Nombre Identificador Operativo</label>
              <input type="text" v-model="formVeh.nombre_identificador" required placeholder="Ej: CAMIONETA FIBRA BUCARAMANGA / MOTO 02" class="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
            </div>
            <div class="grid grid-cols-2 gap-2">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Marca / Modelo</label>
                <input type="text" v-model="formVeh.marca_modelo" placeholder="Ej: Yamaha XTZ 125" class="w-full text-xs px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Zona Base</label>
                <select v-model="formVeh.zona_base" class="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]">
                  <option v-for="z in zonasFlota" :key="z" :value="z">{{ z }}</option>
                </select>
              </div>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">
                {{ formVeh.tipo === 'CAMIONETA' ? 'Técnico Conductor / Responsable Principal' : 'Técnico Asignado (o Conductor Principal)' }}
              </label>
              <select v-model="formVeh.tecnico_id" class="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]">
                <option value="SIN_ASIGNAR">[Sin Asignar / En Reserva / Bodega]</option>
                <option v-for="t in tecnicos" :key="t.tecnico_id" :value="t.tecnico_id">{{ t.nombre }}</option>
              </select>
            </div>
            <div v-if="formVeh.tipo === 'CAMIONETA'">
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Segundo Técnico (Acompañante / Cuadrilla Fibra)</label>
              <select v-model="formVeh.tecnico_secundario_id" class="w-full text-xs px-2.5 py-1.5 bg-white border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]">
                <option value="">[Sin Segundo Técnico]</option>
                <option v-for="t in tecnicos" :key="t.tecnico_id" :value="t.tecnico_id">{{ t.nombre }}</option>
              </select>
            </div>
            <div class="grid gap-2" :class="formVeh.vehiculo_id ? 'grid-cols-2' : 'grid-cols-1'">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">{{ formVeh.vehiculo_id ? 'Km Inicial Base' : 'Kilometraje Inicial Base (Km)' }}</label>
                <input type="number" v-model.number="formVeh.kilometraje_inicial" min="0" step="1" required placeholder="Ej: 25400" class="w-full text-xs font-data-mono font-bold px-2.5 py-1.5 bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              </div>
              <div v-if="formVeh.vehiculo_id">
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Odómetro Actual (Km)</label>
                <input type="number" v-model.number="formVeh.kilometraje_actual" min="0" step="1" class="w-full text-xs font-data-mono font-bold px-2.5 py-1.5 bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]" />
              </div>
            </div>
            <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
              <button 
                v-if="formVeh.vehiculo_id" 
                type="button" 
                @click="darDeBajaVehiculo"
                class="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 rounded-lg cursor-pointer"
              >
                <span class="material-symbols-outlined text-[14px]">delete</span>
                <span>Dar de baja</span>
              </button>
              <div class="flex items-center gap-2 ml-auto">
                <button type="button" @click="modalActivo = null" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">Cancelar</button>
                <button type="submit" :disabled="enviando" class="px-4 py-1.5 text-xs font-bold text-white bg-slate-800 hover:bg-slate-900 rounded-lg shadow-sm cursor-pointer disabled:opacity-50">Guardar Vehículo</button>
              </div>
            </div>
          </form>
        </div>
      </div>

      <!-- MODAL 5: HISTORIAL / TELEMETRÍA DEL VEHÍCULO -->
      <div v-if="modalActivo === 'historial'" @click.self="modalActivo = null" class="fixed inset-0 z-[9500] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-2xl flex flex-col overflow-hidden" style="height: 85vh; max-height: calc(100vh - 36px);">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between shrink-0">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-[#0B132B]">history</span>
              <div>
                <h3 class="text-sm font-bold text-slate-800">Historial de Odómetros y Tanqueadas</h3>
                <p class="text-[11px] text-slate-500 font-data-mono">{{ vehiculoActivo?.placa }} &bull; {{ vehiculoActivo?.nombre_identificador }}</p>
              </div>
            </div>
            <button type="button" @click="modalActivo = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <div class="p-4 overflow-y-auto space-y-4 flex-1">
            <div>
              <h4 class="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[15px] text-sky-700">route</span>
                <span>Bitácora de Kilómetros Diarios</span>
              </h4>
              <div class="overflow-x-auto border border-slate-200 rounded-lg">
                <table class="w-full text-[11px] text-left">
                  <thead class="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th class="p-2">Fecha</th>
                      <th class="p-2">Técnico</th>
                      <th class="p-2">Km Inicial</th>
                      <th class="p-2">Km Final</th>
                      <th class="p-2">Recorrido</th>
                      <th class="p-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 font-data-mono">
                    <tr v-for="j in historial.jornadas" :key="j.jornada_id" class="hover:bg-slate-50">
                      <td class="p-2 font-semibold">{{ j.fecha }}</td>
                      <td class="p-2 font-sans">{{ j.tecnico_nombre }}</td>
                      <td class="p-2">{{ Number(j.km_inicial).toLocaleString('es-CO') }}</td>
                      <td class="p-2">{{ j.km_final != null ? Number(j.km_final).toLocaleString('es-CO') : 'En ruta' }}</td>
                      <td class="p-2 font-bold text-blue-700">{{ Number(j.recorrido || 0).toLocaleString('es-CO') }} Km</td>
                      <td class="p-2 text-right">
                        <div class="inline-flex items-center justify-end gap-2">
                          <button
                            v-if="puedeEditarFlota"
                            type="button"
                            @click="abrirModalEditarJornada(j)"
                            class="text-sky-600 hover:text-sky-800 cursor-pointer"
                            title="Editar jornada"
                          >
                            <span class="material-symbols-outlined text-[15px]">edit</span>
                          </button>
                          <button type="button" @click="eliminarJornada(j.jornada_id)" class="text-rose-600 hover:text-rose-800 cursor-pointer" title="Eliminar registro">
                            <span class="material-symbols-outlined text-[15px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                    <tr v-if="historial.jornadas.length === 0">
                      <td colspan="6" class="p-4 text-center text-slate-400 font-sans">Sin jornadas registradas para este vehículo.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>

            <div>
              <h4 class="text-xs font-bold text-slate-700 mb-2 flex items-center gap-1.5">
                <span class="material-symbols-outlined text-[15px] text-amber-600">local_gas_station</span>
                <span>Historial de Tanqueadas de Combustible</span>
              </h4>
              <div class="overflow-x-auto border border-slate-200 rounded-lg">
                <table class="w-full text-[11px] text-left">
                  <thead class="bg-slate-100 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th class="p-2">Fecha</th>
                      <th class="p-2">Valor Pagado</th>
                      <th class="p-2">Galones</th>
                      <th class="p-2">Precio/Gal</th>
                      <th class="p-2 text-right">Acciones</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100 font-data-mono">
                    <tr v-for="t in historial.tanqueadas" :key="t.tanqueada_id" class="hover:bg-slate-50">
                      <td class="p-2 font-semibold">{{ t.fecha }}</td>
                      <td class="p-2 font-bold text-amber-800">$ {{ Number(t.valor_cop).toLocaleString('es-CO') }}</td>
                      <td class="p-2">{{ t.galones > 0 ? `${t.galones} Gal` : '—' }}</td>
                      <td class="p-2">{{ t.precio_galon > 0 ? `$ ${Number(t.precio_galon).toLocaleString('es-CO')}` : '—' }}</td>
                      <td class="p-2 text-right">
                        <div class="inline-flex items-center justify-end gap-2">
                          <button
                            v-if="puedeEditarFlota"
                            type="button"
                            @click="abrirModalEditarTanqueada(t)"
                            class="text-sky-600 hover:text-sky-800 cursor-pointer"
                            title="Editar tanqueada"
                          >
                            <span class="material-symbols-outlined text-[15px]">edit</span>
                          </button>
                          <button type="button" @click="eliminarTanqueada(t.tanqueada_id)" class="text-rose-600 hover:text-rose-800 cursor-pointer" title="Eliminar recibo">
                            <span class="material-symbols-outlined text-[15px]">delete</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                    <tr v-if="historial.tanqueadas.length === 0">
                      <td colspan="5" class="p-4 text-center text-slate-400 font-sans">Sin recibos de combustible registrados.</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          <div class="bg-slate-50 px-4 py-2.5 border-t border-slate-200 flex justify-end shrink-0">
            <button type="button" @click="modalActivo = null" class="px-3.5 py-1.5 text-xs font-bold text-slate-700 bg-white border border-slate-200 hover:bg-slate-100 rounded-lg cursor-pointer">Cerrar</button>
          </div>
        </div>
      </div>

      <!-- MODAL 6: REPORTE GLOBAL Y GRÁFICOS (STITCH EXECUTIVE ANALYTICS 1:1) -->
      <div v-if="modalActivo === 'reporte'" @click.self="modalActivo = null" class="fixed inset-0 z-[9500] flex items-center justify-center p-2.5 sm:p-5 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-4xl flex flex-col overflow-hidden" style="height: 90vh; max-height: calc(100vh - 36px);">
          <div class="h-1 bg-gradient-to-r from-[#0B132B] via-[#FF5E14] to-amber-500 shrink-0"></div>
          <!-- Header TeleOps Boutique -->
          <div class="bg-white px-4 py-3 border-b border-slate-200 flex items-center justify-between gap-2.5 shrink-0">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-9 h-9 rounded-xl bg-[#0B132B] text-white flex items-center justify-center shadow-2xs shrink-0 relative">
                <span class="material-symbols-outlined text-[18px]">insights</span>
                <span class="absolute -top-0.5 -right-0.5 w-2.5 h-2.5 rounded-full bg-[#FF5E14] border-2 border-white"></span>
              </div>
              <div class="min-w-0">
                <h3 class="text-sm font-bold text-slate-900 tracking-tight truncate leading-tight">Centro de Analítica &amp; Reportes de Flota</h3>
                <p class="text-[11px] text-slate-500 font-data-mono truncate mt-0.5">
                  Período: {{ filtroRep.desde }} al {{ filtroRep.hasta }} | {{ rankingReporteFiltrado.length }} vehículos analizados
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button type="button" @click="exportarCsvReporte" class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 active:scale-95 rounded-lg shadow-2xs transition-all cursor-pointer" title="Descargar datos en formato CSV para Excel">
                <span class="material-symbols-outlined text-[15px]">download</span>
                <span class="max-sm:hidden inline">Exportar CSV</span>
                <span class="sm:hidden">CSV</span>
              </button>
              <button type="button" @click="modalActivo = null" class="w-8 h-8 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 flex items-center justify-center transition-colors cursor-pointer shrink-0" title="Cerrar modal (Esc)">
                <span class="material-symbols-outlined text-[18px]">close</span>
              </button>
            </div>
          </div>

          <!-- Contenido Scrollable -->
          <div class="p-3 sm:p-4 overflow-y-auto space-y-3.5 flex-1 min-h-0 bg-slate-50/60">
            <!-- Barra de Filtros Cruzados: Fechas, Zona y Tipo -->
            <div class="bg-white rounded-xl border border-slate-200 p-2.5 sm:p-3 space-y-2 shadow-2xs text-xs">
              <div class="grid grid-cols-2 sm:flex sm:items-center gap-2">
                <div class="min-w-0 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1.5">
                  <label class="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0">Desde</label>
                  <input type="date" v-model="filtroRep.desde" class="w-full min-w-0 text-xs bg-transparent border-0 focus:outline-none text-slate-800 font-data-mono" />
                </div>
                <div class="min-w-0 bg-slate-50 px-2.5 py-1.5 rounded-lg border border-slate-200 flex items-center gap-1.5">
                  <label class="text-[10px] font-bold text-slate-500 uppercase tracking-wider shrink-0">Hasta</label>
                  <input type="date" v-model="filtroRep.hasta" class="w-full min-w-0 text-xs bg-transparent border-0 focus:outline-none text-slate-800 font-data-mono" />
                </div>
                <button type="button" @click="cargarReporteGlobal" class="col-span-2 sm:w-auto w-full inline-flex items-center justify-center gap-1 px-3 py-2 sm:py-1.5 font-bold text-white bg-slate-800 hover:bg-slate-900 active:scale-95 rounded-lg cursor-pointer transition-all shadow-2xs shrink-0">
                  <span class="material-symbols-outlined text-[15px]">filter_alt</span>
                  <span>Aplicar Fechas</span>
                </button>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div class="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    @click="aplicarPresetReporte('hoy')"
                    class="py-1.5 px-1 text-[11px] rounded-md transition-colors cursor-pointer text-center"
                    :class="presetRepActivo === 'hoy' ? 'font-bold text-blue-700 bg-blue-50' : 'font-medium text-slate-600 hover:text-slate-900 hover:bg-white'"
                  >Hoy</button>
                  <button
                    type="button"
                    @click="aplicarPresetReporte('mes_actual')"
                    class="py-1.5 px-1 text-[11px] rounded-md transition-colors cursor-pointer text-center"
                    :class="presetRepActivo === 'mes_actual' ? 'font-bold text-blue-700 bg-blue-50' : 'font-medium text-slate-600 hover:text-slate-900 hover:bg-white'"
                  >Este Mes</button>
                  <button
                    type="button"
                    @click="aplicarPresetReporte('mes_anterior')"
                    class="py-1.5 px-1 text-[11px] rounded-md transition-colors cursor-pointer text-center"
                    :class="presetRepActivo === 'mes_anterior' ? 'font-bold text-blue-700 bg-blue-50' : 'font-medium text-slate-600 hover:text-slate-900 hover:bg-white'"
                  >Mes Ant.</button>
                </div>

                <select v-model="filtroRepZona" class="w-full px-2.5 py-2 sm:py-1.5 text-xs font-medium bg-slate-50 border border-slate-200 rounded-lg text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#FF5E14] cursor-pointer">
                  <option value="">Todas las zonas</option>
                  <option v-for="z in zonasReporte" :key="z" :value="z">{{ z }}</option>
                </select>

                <div class="grid grid-cols-3 gap-1 bg-slate-50 p-1 rounded-lg border border-slate-200">
                  <button
                    type="button"
                    @click="filtroRepTipo = 'TODOS'"
                    class="py-1.5 px-1 text-[11px] rounded-md cursor-pointer transition-colors text-center"
                    :class="filtroRepTipo === 'TODOS' ? 'font-bold bg-slate-800 text-white' : 'font-medium text-slate-600 hover:bg-white'"
                  >Todos ({{ conteoRepTipo.todos }})</button>
                  <button
                    type="button"
                    @click="filtroRepTipo = 'MOTO'"
                    class="py-1.5 px-1 text-[11px] rounded-md cursor-pointer transition-colors text-center"
                    :class="filtroRepTipo === 'MOTO' ? 'font-bold bg-slate-800 text-white' : 'font-medium text-slate-600 hover:bg-white'"
                  >Motos ({{ conteoRepTipo.motos }})</button>
                  <button
                    type="button"
                    @click="filtroRepTipo = 'CAMIONETA'"
                    class="py-1.5 px-1 text-[11px] rounded-md cursor-pointer transition-colors text-center"
                    :class="filtroRepTipo === 'CAMIONETA' ? 'font-bold bg-slate-800 text-white' : 'font-medium text-slate-600 hover:bg-white'"
                  >Autos ({{ conteoRepTipo.autos }})</button>
                </div>
              </div>
            </div>

            <!-- 1. 4 BENTO STATS EJECUTIVOS -->
            <div class="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div class="p-3 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div class="flex items-center justify-between text-[#76767e] text-[10.5px] font-semibold mb-1">
                  <span class="uppercase tracking-wider font-data-mono">Recorrido Flota</span>
                  <span class="material-symbols-outlined text-[16px] text-blue-600">route</span>
                </div>
                <div class="text-[20px] font-bold text-slate-900 font-data-mono [font-variant-numeric:tabular-nums]">{{ repStats.totalKm.toLocaleString('es-CO') }} Km</div>
                <div class="text-[10px] text-slate-500 font-data-mono pt-1 mt-1 border-t border-slate-100 flex justify-between gap-1">
                  <span>Motos: {{ repStats.kmMotos.toLocaleString('es-CO') }} Km</span>
                  <span>Autos: {{ repStats.kmCamionetas.toLocaleString('es-CO') }} Km</span>
                </div>
              </div>

              <div class="p-3 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div class="flex items-center justify-between text-[#76767e] text-[10.5px] font-semibold mb-1">
                  <span class="uppercase tracking-wider font-data-mono">Gasto Gasolina</span>
                  <span class="material-symbols-outlined text-[16px] text-amber-600">local_gas_station</span>
                </div>
                <div class="text-[20px] font-bold text-slate-900 font-data-mono [font-variant-numeric:tabular-nums]">$ {{ repStats.totalGasto.toLocaleString('es-CO') }}</div>
                <div class="text-[10px] text-slate-500 font-data-mono pt-1 mt-1 border-t border-slate-100 flex justify-between gap-1">
                  <span>{{ repStats.totalGalones }} Galones</span>
                  <span class="font-semibold" :class="repStats.totalGasto > 0 ? 'text-emerald-700' : 'text-slate-400'">
                    {{ repStats.precioGalProm > 0 ? `$ ${repStats.precioGalProm.toLocaleString('es-CO')}/Gal` : (repStats.totalGasto > 0 ? 'Sin galones' : 'Sin facturas aún') }}
                  </span>
                </div>
              </div>

              <div class="p-3 bg-white rounded-xl border border-slate-200 shadow-xs flex flex-col justify-between">
                <div class="flex items-center justify-between text-[#76767e] text-[10.5px] font-semibold mb-1">
                  <span class="uppercase tracking-wider font-data-mono">Rendimiento</span>
                  <span class="material-symbols-outlined text-[16px] text-emerald-600">speed</span>
                </div>
                <div class="text-[20px] font-bold text-emerald-700 font-data-mono [font-variant-numeric:tabular-nums]">{{ repStats.rendimientoPromedio }} Km/Gal</div>
                <div class="text-[10px] text-slate-500 font-data-mono pt-1 mt-1 border-t border-slate-100 truncate">
                  Costo Prom: $ {{ repStats.costoPromedioKm.toLocaleString('es-CO') }} / Km
                </div>
              </div>

              <div
                @click="repStats.topVeh && abrirVehiculoDesdeReporte(repStats.topVeh)"
                class="p-3 bg-amber-50/70 rounded-xl border border-amber-200/80 shadow-xs flex flex-col justify-between transition-all"
                :class="repStats.topVeh ? 'cursor-pointer hover:border-amber-400 hover:shadow-sm' : ''"
                :title="repStats.topVeh ? 'Ver historial y detalle del vehículo' : ''"
              >
                <div class="flex items-center justify-between text-amber-800 text-[10.5px] font-semibold mb-1">
                  <span class="uppercase tracking-wider font-data-mono flex items-center gap-1">
                    <span class="material-symbols-outlined text-[15px] text-[#FF5E14]">emoji_events</span>Top Conductor
                  </span>
                  <span class="px-1.5 py-0.5 rounded bg-amber-100 text-amber-900 text-[9px] font-bold font-data-mono">#1</span>
                </div>
                <div class="font-semibold text-xs text-slate-900 truncate leading-snug">
                  {{ repStats.topVeh ? `${repStats.topVeh.nombre} (${repStats.topVeh.placa})` : '—' }}
                </div>
                <div class="text-[10px] text-blue-700 font-data-mono font-bold pt-1 mt-1 border-t border-amber-200/60 truncate">
                  {{ repStats.topVeh ? `${repStats.topVeh.km.toLocaleString('es-CO')} Km en periodo` : '0 Km en periodo' }}
                </div>
              </div>
            </div>

            <!-- 2. GRÁFICOS VISUALES PROPORCIONALES (SEGMENTED TABS) -->
            <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div class="px-3.5 sm:px-4 py-2.5 border-b border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-slate-50/60">
                <div class="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl w-full sm:w-auto justify-between sm:justify-start">
                  <button
                    type="button"
                    @click="tabRepActiva = 'km'"
                    class="flex-1 sm:flex-initial justify-center px-2.5 sm:px-3 py-1 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1"
                    :class="tabRepActiva === 'km' ? 'font-bold bg-white text-slate-900 shadow-2xs' : 'font-semibold text-slate-600 hover:text-slate-900'"
                  >
                    <span class="material-symbols-outlined text-[15px] text-blue-600">stacked_bar_chart</span>
                    <span class="max-sm:hidden inline">Km por Vehículo</span>
                    <span class="sm:hidden">Km</span>
                  </button>
                  <button
                    type="button"
                    @click="tabRepActiva = 'rend'"
                    class="flex-1 sm:flex-initial justify-center px-2.5 sm:px-3 py-1 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1"
                    :class="tabRepActiva === 'rend' ? 'font-bold bg-white text-slate-900 shadow-2xs' : 'font-semibold text-slate-600 hover:text-slate-900'"
                  >
                    <span class="material-symbols-outlined text-[15px] text-emerald-600">speed</span>
                    <span class="max-sm:hidden inline">Rendimiento (Km/Gal)</span>
                    <span class="sm:hidden">Eficiencia</span>
                  </button>
                  <button
                    type="button"
                    @click="tabRepActiva = 'tipo'"
                    class="flex-1 sm:flex-initial justify-center px-2.5 sm:px-3 py-1 rounded-lg text-xs transition-all cursor-pointer flex items-center gap-1"
                    :class="tabRepActiva === 'tipo' ? 'font-bold bg-white text-slate-900 shadow-2xs' : 'font-semibold text-slate-600 hover:text-slate-900'"
                  >
                    <span class="material-symbols-outlined text-[15px] text-amber-700">pie_chart</span>
                    <span class="max-sm:hidden inline">Distribución por Tipo</span>
                    <span class="sm:hidden">Tipo</span>
                  </button>
                </div>
                <div class="text-[11px] text-slate-500 font-data-mono max-sm:hidden block">
                  {{
                    tabRepActiva === 'km'
                      ? 'Ranking de distancia recorrida (Km) en el periodo'
                      : tabRepActiva === 'rend'
                        ? 'Eficiencia energética y rendimiento Km / Galón'
                        : 'Distribución comparativa entre Motos y Camionetas'
                  }}
                </div>
              </div>

              <div class="p-3.5 sm:p-4">
                <div v-if="rankingReporteFiltrado.length === 0" class="py-10 text-center text-slate-400 font-data-mono">
                  <span class="material-symbols-outlined text-[36px] text-slate-300 mb-1 block">bar_chart</span>
                  <p class="text-xs">No se encontraron movimientos para el filtro seleccionado.</p>
                </div>

                <!-- VISTA 1: KM RECORRIDOS POR VEHÍCULO -->
                <div v-else-if="tabRepActiva === 'km'" class="space-y-2.5">
                  <div
                    v-for="(r, idx) in rankingPorKm"
                    :key="`km-${r.vehiculo_id || r.placa}`"
                    @click="abrirVehiculoDesdeReporte(r)"
                    title="Ver historial y detalle del vehículo"
                    class="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-blue-300 hover:shadow-xs transition-all space-y-1.5 cursor-pointer group"
                  >
                    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11.5px]">
                      <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                        <span v-if="idx === 0" class="text-amber-500 font-bold">🥇</span>
                        <span v-else-if="idx === 1" class="text-slate-400 font-bold">🥈</span>
                        <span v-else-if="idx === 2" class="text-amber-700 font-bold">🥉</span>
                        <span v-else class="text-slate-400 font-data-mono text-[10px] w-4 inline-block">{{ idx + 1 }}.</span>
                        <strong class="text-slate-900 font-semibold truncate max-w-[220px] sm:max-w-[320px]">{{ r.nombre }}</strong>
                        <span class="font-data-mono text-[10.5px] font-bold text-[#0B132B] bg-blue-50 px-1.5 py-0.5 rounded border border-blue-200">#{{ r.placa }}</span>
                        <span
                          class="text-[9px] font-data-mono px-1.5 py-0.5 rounded border"
                          :class="r.tipo === 'CAMIONETA' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-sky-50 text-sky-800 border-sky-200'"
                        >{{ r.tipo === 'CAMIONETA' ? 'AUTO' : 'MOTO' }}</span>
                        <span class="text-[10px] text-slate-400 font-data-mono max-md:hidden inline">&bull; {{ r.zona_base || 'GENERAL' }}</span>
                      </div>
                      <div class="flex items-center gap-1.5 self-end sm:self-auto shrink-0 font-data-mono">
                        <span class="text-xs font-bold text-slate-900 [font-variant-numeric:tabular-nums]">{{ r.km.toLocaleString('es-CO') }} Km</span>
                        <span class="text-[10px] text-slate-400 font-semibold">({{ pctKmReporte(r.km) }}%)</span>
                        <span class="material-symbols-outlined text-[15px] text-slate-400 group-hover:text-blue-600 transition-colors">chevron_right</span>
                      </div>
                    </div>
                    <div class="w-full bg-slate-200/80 h-3 rounded-full overflow-hidden p-0.5">
                      <div
                        class="h-full rounded-full transition-all duration-500 shadow-2xs"
                        :class="r.tipo === 'CAMIONETA' ? 'bg-amber-600' : 'bg-sky-600'"
                        :style="{ width: pctKmReporte(r.km) + '%' }"
                      ></div>
                    </div>
                  </div>
                </div>

                <!-- VISTA 2: RENDIMIENTO (KM/GAL) -->
                <div v-else-if="tabRepActiva === 'rend'" class="space-y-2.5">
                  <div v-if="!hayTanqueoEnReporte" class="p-3.5 rounded-xl bg-amber-50/90 border border-amber-200 text-xs text-amber-900 flex items-start gap-2.5">
                    <span class="material-symbols-outlined text-[20px] text-amber-600 shrink-0 mt-0.5">info</span>
                    <div>
                      <strong>Sin registros de combustible en este filtro</strong>
                      <p class="text-[11px] text-amber-800 mt-0.5">Los vehículos registran odómetros, pero aún no tienen galones registrados en el periodo.</p>
                    </div>
                  </div>

                  <div
                    v-for="r in rankingPorRendimiento"
                    :key="`rend-${r.vehiculo_id || r.placa}`"
                    @click="abrirVehiculoDesdeReporte(r)"
                    title="Ver historial y detalle del vehículo"
                    class="p-2.5 rounded-xl bg-slate-50/70 border border-slate-200/80 hover:bg-white hover:border-emerald-300 hover:shadow-xs transition-all space-y-1.5 cursor-pointer group"
                  >
                    <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1 text-[11.5px]">
                      <div class="flex items-center gap-1.5 flex-wrap min-w-0">
                        <strong class="text-slate-900 font-semibold truncate max-w-[240px] group-hover:text-emerald-700 transition-colors">{{ r.nombre }}</strong>
                        <span class="font-data-mono text-[10.5px] font-bold text-slate-700 bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">#{{ r.placa }}</span>
                      </div>
                      <div class="flex items-center gap-1.5 self-end sm:self-auto shrink-0 font-data-mono text-xs">
                        <template v-if="r.galones > 0">
                          <strong class="text-emerald-700">{{ r.rendimiento }} Km/Gal</strong>
                          <span class="text-slate-400">&bull;</span>
                          <span class="text-slate-500">$ {{ r.costo_km.toLocaleString('es-CO') }}/Km</span>
                        </template>
                        <template v-else>
                          <span class="text-amber-700 text-[10.5px]">0 galones &bull; {{ r.km.toLocaleString('es-CO') }} Km rodados</span>
                        </template>
                        <span class="material-symbols-outlined text-[15px] text-slate-400 group-hover:text-emerald-600 transition-colors">chevron_right</span>
                      </div>
                    </div>
                    <div class="w-full bg-slate-200/80 h-3 rounded-full overflow-hidden p-0.5">
                      <div
                        class="h-full rounded-full transition-all duration-500 shadow-2xs"
                        :class="r.galones > 0 ? 'bg-gradient-to-r from-emerald-500 to-teal-600' : 'bg-slate-200'"
                        :style="{ width: r.galones > 0 ? pctRendReporte(r.rendimiento) + '%' : '0%' }"
                      ></div>
                    </div>
                  </div>
                </div>

                <!-- VISTA 3: DISTRIBUCIÓN POR TIPO (MOTOS VS CAMIONETAS) -->
                <div v-else class="space-y-3.5">
                  <div class="p-3.5 rounded-xl bg-white border border-slate-200 shadow-xs space-y-2.5">
                    <div class="flex items-center justify-between text-xs font-bold text-slate-800">
                      <span class="flex items-center gap-1.5 text-blue-700">
                        <span class="material-symbols-outlined text-[16px]">two_wheeler</span>
                        <span>Motos ({{ distribucionTipo.pctM }}%)</span>
                      </span>
                      <span class="flex items-center gap-1.5 text-amber-800">
                        <span>Camionetas ({{ distribucionTipo.pctC }}%)</span>
                        <span class="material-symbols-outlined text-[16px]">local_shipping</span>
                      </span>
                    </div>
                    <svg class="w-full h-4 rounded-full overflow-hidden bg-slate-100 border border-slate-200" viewBox="0 0 100 8" preserveAspectRatio="none" role="img" :aria-label="`Distribución Motos ${distribucionTipo.pctM}% vs Camionetas ${distribucionTipo.pctC}%`">
                      <rect x="0" y="0" :width="distribucionTipo.pctM" height="8" fill="#0284c7" />
                      <rect :x="distribucionTipo.pctM" y="0" :width="distribucionTipo.pctC" height="8" fill="#d97706" />
                    </svg>
                  </div>

                  <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div class="p-3.5 rounded-xl bg-blue-50/60 border border-blue-200 space-y-2">
                      <div class="flex items-center justify-between">
                        <strong class="text-sm font-bold text-blue-900 flex items-center gap-1.5">
                          <span class="material-symbols-outlined text-[18px]">two_wheeler</span>
                          <span>Motos ({{ distribucionTipo.m.cantidad }})</span>
                        </strong>
                        <span class="font-data-mono text-xs font-bold text-blue-800 bg-white px-2 py-0.5 rounded-full border border-blue-200">{{ distribucionTipo.m.km.toLocaleString('es-CO') }} Km</span>
                      </div>
                      <div class="grid grid-cols-2 gap-2 text-xs font-data-mono pt-2 border-t border-blue-200/60">
                        <div><span class="text-slate-500 block text-[10px]">Prom / Moto:</span><strong>{{ distribucionTipo.m.promKm.toLocaleString('es-CO') }} Km</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Gasto Total:</span><strong>$ {{ distribucionTipo.m.gasto.toLocaleString('es-CO') }}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Rendimiento:</span><strong class="text-emerald-700">{{ distribucionTipo.m.rendimiento > 0 ? `${distribucionTipo.m.rendimiento} Km/G` : '—' }}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Costo / Km:</span><strong>{{ distribucionTipo.m.costoKm > 0 ? `$ ${distribucionTipo.m.costoKm}/Km` : '—' }}</strong></div>
                      </div>
                    </div>

                    <div class="p-3.5 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                      <div class="flex items-center justify-between">
                        <strong class="text-sm font-bold text-amber-800 flex items-center gap-1.5">
                          <span class="material-symbols-outlined text-[18px]">local_shipping</span>
                          <span>Camionetas ({{ distribucionTipo.c.cantidad }})</span>
                        </strong>
                        <span class="font-data-mono text-xs font-bold text-amber-800 bg-white px-2 py-0.5 rounded-full border border-amber-200">{{ distribucionTipo.c.km.toLocaleString('es-CO') }} Km</span>
                      </div>
                      <div class="grid grid-cols-2 gap-2 text-xs font-data-mono pt-2 border-t border-amber-200/60">
                        <div><span class="text-slate-500 block text-[10px]">Prom / Auto:</span><strong>{{ distribucionTipo.c.promKm.toLocaleString('es-CO') }} Km</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Gasto Total:</span><strong>$ {{ distribucionTipo.c.gasto.toLocaleString('es-CO') }}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Rendimiento:</span><strong class="text-emerald-700">{{ distribucionTipo.c.rendimiento > 0 ? `${distribucionTipo.c.rendimiento} Km/G` : '—' }}</strong></div>
                        <div><span class="text-slate-500 block text-[10px]">Costo / Km:</span><strong>{{ distribucionTipo.c.costoKm > 0 ? `$ ${distribucionTipo.c.costoKm}/Km` : '—' }}</strong></div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- 3. DESGLOSE DETALLADO CON TOGGLE SOLO ALERTAS -->
            <div class="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
              <div class="px-3.5 sm:px-4 py-2.5 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div class="flex items-center gap-2 flex-wrap">
                  <span class="material-symbols-outlined text-[18px] text-[#FF5E14]">table_chart</span>
                  <h4 class="text-xs sm:text-sm font-bold text-slate-800">Desglose Detallado</h4>
                  <span class="font-data-mono text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-600">
                    {{ filasTablaReporte.length }} de {{ rankingReporteFiltrado.length }} registros
                  </span>
                  <button
                    type="button"
                    @click="soloAlertasRep = !soloAlertasRep"
                    class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10.5px] font-data-mono font-bold border cursor-pointer transition-colors"
                    :class="soloAlertasRep ? 'bg-rose-600 text-white border-rose-600 shadow-2xs' : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'"
                    title="Filtrar solo vehículos con sobrecosto $/Km, bajo rendimiento o falta de recibos"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" :class="soloAlertasRep ? 'bg-white' : 'bg-rose-500'"></span>
                    <span>Solo Alertas ({{ totalAlertasReporte }})</span>
                  </button>
                </div>
                <div class="relative w-full sm:w-64">
                  <span class="material-symbols-outlined text-[15px] text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none">search</span>
                  <input
                    type="text"
                    v-model="filtroTablaRep"
                    placeholder="Buscar placa, conductor, zona..."
                    class="w-full text-xs pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-1 focus:ring-[#FF5E14]"
                  />
                </div>
              </div>

              <!-- Tabla Ordenable Desktop -->
              <div class="max-sm:hidden overflow-x-auto">
                <table class="w-full text-[11px] text-left">
                  <thead class="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                    <tr>
                      <th @click="ordenarTablaReporte('nombre')" class="p-2.5 cursor-pointer hover:text-slate-900 select-none">Vehículo &amp; Conductor</th>
                      <th class="p-2.5 text-center">Tipo</th>
                      <th class="p-2.5 text-center">Zona</th>
                      <th @click="ordenarTablaReporte('km')" class="p-2.5 text-right font-data-mono cursor-pointer hover:text-blue-700 select-none">Km &#8597;</th>
                      <th @click="ordenarTablaReporte('galones')" class="p-2.5 text-right font-data-mono cursor-pointer hover:text-slate-900 select-none">Galones &#8597;</th>
                      <th @click="ordenarTablaReporte('gasto')" class="p-2.5 text-right font-data-mono cursor-pointer hover:text-slate-900 select-none">Gasto &#8597;</th>
                      <th @click="ordenarTablaReporte('rend')" class="p-2.5 text-right font-data-mono cursor-pointer hover:text-slate-900 select-none">Rendimiento &#8597;</th>
                      <th @click="ordenarTablaReporte('costo_km')" class="p-2.5 text-right font-data-mono cursor-pointer hover:text-rose-700 select-none">Costo / Km &#8597;</th>
                    </tr>
                  </thead>
                  <tbody class="divide-y divide-slate-100">
                    <tr v-if="filasTablaReporte.length === 0">
                      <td colspan="8" class="p-4 text-center text-slate-400 font-data-mono">No se encontraron vehículos con el filtro actual.</td>
                    </tr>
                    <tr
                      v-for="{ r, anom } in filasTablaReporte"
                      :key="`tbl-${r.vehiculo_id || r.placa}`"
                      @click="abrirVehiculoDesdeReporte(r)"
                      title="Ver historial y detalle del vehículo"
                      class="transition-colors cursor-pointer group"
                      :class="anom?.nivel === 'critica' ? 'bg-rose-50/30 hover:bg-rose-50/60' : (anom?.nivel === 'aviso' ? 'bg-amber-50/20 hover:bg-amber-50/50' : 'hover:bg-slate-50')"
                    >
                      <td class="p-2.5">
                        <div class="font-bold text-slate-900 leading-snug flex items-center gap-1 flex-wrap">
                          <span>{{ r.nombre }}</span>
                          <span class="material-symbols-outlined text-[13px] text-slate-400">open_in_new</span>
                        </div>
                        <div class="font-data-mono text-[#0B132B] font-bold text-[10px]">#{{ r.placa }}</div>
                      </td>
                      <td class="p-2.5 text-center">
                        <span
                          class="inline-flex items-center px-1.5 py-0.5 rounded-full font-data-mono text-[9px] font-semibold border"
                          :class="r.tipo === 'CAMIONETA' ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-sky-50 text-sky-800 border-sky-200'"
                        >{{ r.tipo === 'CAMIONETA' ? 'AUTO' : 'MOTO' }}</span>
                      </td>
                      <td class="p-2.5 text-center font-data-mono text-[10px] text-slate-500 uppercase">{{ r.zona_base || 'GENERAL' }}</td>
                      <td class="p-2.5 text-right font-data-mono font-bold text-slate-900">{{ r.km.toLocaleString('es-CO') }} Km</td>
                      <td class="p-2.5 text-right font-data-mono text-amber-800">
                        <span v-if="r.galones > 0">{{ r.galones }} gal</span>
                        <span v-else class="text-slate-400 italic">0 gal</span>
                      </td>
                      <td class="p-2.5 text-right font-data-mono font-bold text-slate-900">$ {{ r.gasto.toLocaleString('es-CO') }}</td>
                      <td class="p-2.5 text-right font-data-mono font-semibold" :class="r.galones > 0 ? (anom?.nivel === 'critica' ? 'text-rose-700' : 'text-emerald-700') : 'text-slate-400'">
                        <template v-if="r.galones > 0">{{ r.rendimiento }} Km/Gal</template>
                        <span v-else-if="anom" class="px-1.5 py-0.5 rounded-full bg-amber-50 border border-amber-200 text-amber-800 text-[10px]">Sin recibos</span>
                        <span v-else class="text-slate-400 italic font-normal">Sin recibos</span>
                      </td>
                      <td class="p-2.5 text-right font-data-mono text-slate-600">
                        <span v-if="r.gasto > 0 && r.km > 0 && anom?.nivel === 'critica'" class="px-1.5 py-0.5 rounded-full bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                          &#9888; $ {{ r.costo_km.toLocaleString('es-CO') }}/Km
                        </span>
                        <template v-else-if="r.gasto > 0 && r.km > 0">$ {{ r.costo_km.toLocaleString('es-CO') }}/Km</template>
                        <template v-else>—</template>
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>

              <!-- Tarjetas Apilables Móvil -->
              <div class="sm:hidden divide-y divide-slate-100">
                <div v-if="filasTablaReporte.length === 0" class="p-4 text-center text-slate-400 text-xs font-data-mono">
                  No se encontraron vehículos con el filtro actual.
                </div>
                <div
                  v-for="{ r, anom } in filasTablaReporte"
                  :key="`mob-${r.vehiculo_id || r.placa}`"
                  @click="abrirVehiculoDesdeReporte(r)"
                  class="p-3 space-y-1.5 cursor-pointer"
                  :class="anom?.nivel === 'critica' ? 'bg-rose-50/40' : (anom?.nivel === 'aviso' ? 'bg-amber-50/30' : 'bg-white')"
                >
                  <div class="flex items-start justify-between gap-2">
                    <div class="min-w-0">
                      <div class="font-bold text-xs text-slate-900 truncate">{{ r.nombre }}</div>
                      <div class="text-[10.5px] font-data-mono text-slate-500">#{{ r.placa }} &bull; {{ r.tipo === 'CAMIONETA' ? 'AUTO' : 'MOTO' }} &bull; {{ r.zona_base || 'GENERAL' }}</div>
                    </div>
                    <span
                      v-if="anom"
                      class="px-2 py-0.5 rounded-full text-[10px] font-data-mono font-bold border shrink-0"
                      :class="anom.nivel === 'critica' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'"
                    >{{ anom.etiqueta }}</span>
                    <span v-else-if="r.galones > 0" class="px-2 py-0.5 rounded-full text-[10px] font-data-mono font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200 shrink-0">
                      {{ r.rendimiento }} Km/Gal
                    </span>
                    <span v-else class="px-2 py-0.5 rounded-full text-[10px] font-data-mono bg-slate-100 text-slate-500 shrink-0">Sin consumo</span>
                  </div>
                  <div class="grid grid-cols-3 gap-1.5 text-[11px] font-data-mono pt-1 text-slate-700">
                    <div><span class="text-slate-400 text-[9px] block">KM</span><strong>{{ r.km.toLocaleString('es-CO') }}</strong></div>
                    <div><span class="text-slate-400 text-[9px] block">GAL</span><strong>{{ r.galones }}</strong></div>
                    <div class="text-right"><span class="text-slate-400 text-[9px] block">GASTO</span><strong>$ {{ r.gasto.toLocaleString('es-CO') }}</strong></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <!-- Footer Modal -->
          <div class="bg-white px-4 py-2.5 border-t border-slate-200 flex items-center justify-between gap-2 shrink-0">
            <span class="text-[11px] text-slate-400 font-data-mono">TeleOps Flota &bull; Analítica Operativa</span>
            <button type="button" @click="modalActivo = null" class="px-4 py-1.5 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 active:scale-95 border border-slate-200 rounded-lg cursor-pointer transition-all">Cerrar</button>
          </div>
        </div>
      </div>

      <!-- MODAL 7 (z-[9600]): EDITAR JORNADA -->
      <div v-if="modalEdicion === 'editar_jornada'" @click.self="modalEdicion = null" class="fixed inset-0 z-[9600] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-sky-600">edit_road</span>
              <div>
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">Editar Jornada de Kilometraje</h3>
                <p class="text-[11px] text-slate-500 font-data-mono">{{ vehiculoActivo?.placa }} &bull; {{ formEditJor.jornada_id }}</p>
              </div>
            </div>
            <button type="button" @click="modalEdicion = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <form @submit.prevent="enviarEdicionJornada" class="p-4 space-y-3">
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Fecha</label>
              <input v-model="formEditJor.fecha" type="date" required class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 outline-none font-data-mono" />
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Km Inicial</label>
                <input v-model.number="formEditJor.km_inicial" type="number" step="0.01" min="0" required class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 outline-none font-data-mono font-bold" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Km Final (opcional)</label>
                <input v-model="formEditJor.km_final" type="number" step="0.01" min="0" placeholder="En ruta" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 outline-none font-data-mono font-bold" />
              </div>
            </div>
            <div v-if="recorridoEdicionPreview !== null" class="px-3 py-2 rounded-lg text-xs font-data-mono flex items-center justify-between" :class="recorridoEdicionPreview >= 0 ? 'bg-sky-50 text-sky-800 border border-sky-200' : 'bg-rose-50 text-rose-700 border border-rose-200'">
              <span>Recorrido calculado:</span>
              <strong>{{ recorridoEdicionPreview >= 0 ? `${recorridoEdicionPreview.toLocaleString('es-CO')} Km` : 'Inválido (< 0)' }}</strong>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Observaciones</label>
              <textarea v-model="formEditJor.observaciones" rows="2" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-sky-500 outline-none"></textarea>
            </div>
            <div class="pt-2 flex justify-end gap-2">
              <button type="button" @click="modalEdicion = null" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" :disabled="enviando || jornadaEdicionInvalida" class="px-4 py-1.5 text-xs font-bold text-white bg-sky-600 hover:bg-sky-700 rounded-lg shadow-sm cursor-pointer disabled:opacity-50">
                {{ enviando ? 'Guardando...' : 'Guardar Cambios' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- MODAL 8 (z-[9600]): EDITAR TANQUEADA -->
      <div v-if="modalEdicion === 'editar_tanqueada'" @click.self="modalEdicion = null" class="fixed inset-0 z-[9600] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-amber-600">local_gas_station</span>
              <div>
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">Editar Tanqueada de Combustible</h3>
                <p class="text-[11px] text-slate-500 font-data-mono">{{ vehiculoActivo?.placa }} &bull; {{ formEditTanq.tanqueada_id }}</p>
              </div>
            </div>
            <button type="button" @click="modalEdicion = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <form @submit.prevent="enviarEdicionTanqueada" class="p-4 space-y-3">
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Fecha</label>
                <input v-model="formEditTanq.fecha" type="date" required class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none font-data-mono" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Km Odómetro</label>
                <input v-model="formEditTanq.km_odometro" type="number" step="0.01" min="0" placeholder="Opcional" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none font-data-mono" />
              </div>
            </div>
            <div class="grid grid-cols-2 gap-3">
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Valor Total (COP)</label>
                <input v-model.number="formEditTanq.valor_total" type="number" step="1" min="0" required class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none font-data-mono font-bold" />
              </div>
              <div>
                <label class="block text-[11px] font-semibold text-slate-600 mb-1">Galones</label>
                <input v-model.number="formEditTanq.galones" type="number" step="0.01" min="0" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none font-data-mono font-bold" />
              </div>
            </div>
            <div v-if="precioGalonEdicionPreview !== null" class="px-3 py-2 rounded-lg text-xs font-data-mono bg-amber-50 text-amber-800 border border-amber-200 flex items-center justify-between">
              <span>Valor/Galón recalculado:</span>
              <strong>$ {{ precioGalonEdicionPreview.toLocaleString('es-CO') }}</strong>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Estación de Servicio</label>
              <input v-model="formEditTanq.estacion_servicio" type="text" placeholder="Nombre de la estación" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none" />
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Observaciones</label>
              <textarea v-model="formEditTanq.observaciones" rows="2" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none"></textarea>
            </div>
            <div class="pt-2 flex justify-end gap-2">
              <button type="button" @click="modalEdicion = null" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" :disabled="enviando || tanqueadaEdicionInvalida" class="px-4 py-1.5 text-xs font-bold text-white bg-amber-600 hover:bg-amber-700 rounded-lg shadow-sm cursor-pointer disabled:opacity-50">
                {{ enviando ? 'Guardando...' : 'Guardar Cambios' }}
              </button>
            </div>
          </form>
        </div>
      </div>

      <!-- MODAL 9 (z-[9600]): REASIGNAR CONDUCTORES -->
      <div v-if="modalEdicion === 'reasignar_vehiculo'" @click.self="modalEdicion = null" class="fixed inset-0 z-[9600] flex items-center justify-center p-3 bg-slate-900/60 backdrop-blur-sm">
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden">
          <div class="bg-slate-50 px-4 py-3 border-b border-slate-200 flex items-center justify-between">
            <div class="flex items-center gap-2">
              <span class="material-symbols-outlined text-[20px] text-amber-700">swap_horiz</span>
              <div>
                <h3 class="text-xs sm:text-sm font-bold text-slate-800">Reasignar Conductores</h3>
                <p class="text-[11px] text-slate-500 font-data-mono">{{ vehiculoActivo?.placa }} &bull; {{ vehiculoActivo?.nombre_identificador }}</p>
              </div>
            </div>
            <button type="button" @click="modalEdicion = null" class="text-slate-400 hover:text-slate-600 text-lg font-bold cursor-pointer">&times;</button>
          </div>
          <form @submit.prevent="enviarReasignacionVehiculo" class="p-4 space-y-3">
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Conductor Principal</label>
              <select v-model="formReasignar.tecnico_id" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none bg-white">
                <option value="SIN_ASIGNAR">Sin Asignar (En Reserva)</option>
                <option v-for="t in tecnicos" :key="t.tecnico_id" :value="t.tecnico_id">
                  {{ t.nombre }} ({{ t.zona_cobertura || t.especialidad || 'TECNICO' }})
                </option>
              </select>
            </div>
            <div>
              <label class="block text-[11px] font-semibold text-slate-600 mb-1">Conductor Secundario (Opcional)</label>
              <select v-model="formReasignar.tecnico_secundario_id" class="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 focus:border-amber-500 outline-none bg-white">
                <option value="">Sin conductor secundario</option>
                <option v-for="t in tecnicos" :key="`sec-${t.tecnico_id}`" :value="t.tecnico_id">
                  {{ t.nombre }}
                </option>
              </select>
            </div>
            <div class="pt-2 flex justify-end gap-2">
              <button type="button" @click="modalEdicion = null" class="px-3 py-1.5 text-xs font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer">Cancelar</button>
              <button type="submit" :disabled="enviando" class="px-4 py-1.5 text-xs font-bold text-white bg-[#FF5E14] hover:bg-[#e04e0a] rounded-lg shadow-sm cursor-pointer disabled:opacity-50">
                {{ enviando ? 'Guardando...' : 'Guardar Asignación' }}
              </button>
            </div>
          </form>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'

function hoyColombiaYMD() {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Bogota' }).format(new Date())
}

const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()
const flotaCache = teleopsStore.getDomain<{ vehiculos: any[]; tecnicos: any[] }>('flota')
const puedeEditarFlota = computed(() => {
  const rol = String(authStore.usuario?.rol || '').trim().toUpperCase()
  return rol === 'ADMIN' || rol === 'JEFE_SOPORTE'
})
const cargando = ref(false)
const enviando = ref(false)
const vehiculos = ref<any[]>(flotaCache?.vehiculos || [])
const tecnicos = ref<any[]>(flotaCache?.tecnicos || [])
const filtroTexto = ref('')
const filtroTipo = ref<'TODOS' | 'MOTO' | 'CAMIONETA' | 'ABIERTAS' | 'SIN_ASIGNAR'>('TODOS')

const modalActivo = ref<null | 'km_inicial' | 'km_final' | 'tanqueo' | 'vehiculo' | 'historial' | 'reporte'>(null)
const modalEdicion = ref<null | 'editar_jornada' | 'editar_tanqueada' | 'reasignar_vehiculo'>(null)
const vehiculoActivo = ref<any>(null)

const toastMsg = ref('')
const toastError = ref(false)
let toastTimer: any = null
function notificar(msg: string, esError = false) {
  toastMsg.value = msg
  toastError.value = esError
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => { toastMsg.value = '' }, 3200)
}

const zonasFlota = [
  'BUCARAMANGA', 'SAN GIL', 'BARBOSA', 'LOS SANTOS', 'PIEDECUESTA',
  'CIMITARRA', 'EL CARMEN DE CHUCURI', 'MALAGA', 'SABANA DE TORRES'
]

// Formularios
const formKmIni = reactive({ fecha: hoyColombiaYMD(), km_inicial: 0, observaciones: '' })
const formKmFin = reactive({ fecha: hoyColombiaYMD(), km_final: 0, observaciones: '' })
const formTanq = reactive({ fecha: hoyColombiaYMD(), valor_cop: 0, galones: 0, observaciones: '' })
const formVeh = reactive({
  vehiculo_id: '',
  tipo: 'MOTO',
  placa: '',
  nombre_identificador: '',
  marca_modelo: '',
  zona_base: 'BUCARAMANGA',
  tecnico_id: 'SIN_ASIGNAR',
  tecnico_secundario_id: '',
  kilometraje_inicial: 0,
  kilometraje_actual: 0
})
const formEditJor = reactive({
  jornada_id: '',
  fecha: hoyColombiaYMD(),
  km_inicial: 0,
  km_final: '' as string | number,
  observaciones: ''
})
const formEditTanq = reactive({
  tanqueada_id: '',
  fecha: hoyColombiaYMD(),
  km_odometro: '' as string | number,
  galones: 0,
  valor_total: 0,
  estacion_servicio: '',
  observaciones: ''
})
const formReasignar = reactive({
  vehiculo_id: '',
  tecnico_id: 'SIN_ASIGNAR',
  tecnico_secundario_id: ''
})

const historial = reactive<{ jornadas: any[]; tanqueadas: any[] }>({ jornadas: [], tanqueadas: [] })
const filtroRep = reactive({ desde: `${hoyColombiaYMD().slice(0, 7)}-01`, hasta: hoyColombiaYMD() })
const presetRepActivo = ref<'hoy' | 'mes_actual' | 'mes_anterior' | null>('mes_actual')
const filtroRepTipo = ref<'TODOS' | 'MOTO' | 'CAMIONETA'>('TODOS')
const filtroRepZona = ref('')
const tabRepActiva = ref<'km' | 'rend' | 'tipo'>('km')
const soloAlertasRep = ref(false)
const filtroTablaRep = ref('')
const sortColRep = ref<'nombre' | 'km' | 'galones' | 'gasto' | 'rend' | 'costo_km'>('km')
const sortDirRep = ref<'asc' | 'desc'>('desc')
const reporteData = reactive<{ resumen: any; porVehiculo: any[] }>({ resumen: {}, porVehiculo: [] })

function esVehiculoJornadaAbierta(v: any) {
  return Boolean(v && (v.estado_jornada_hoy === 'EN_RUTA' || v.jornada_abierta_previa))
}

const cantMotos = computed(() => vehiculos.value.filter(v => v.tipo !== 'CAMIONETA').length)
const cantCamionetas = computed(() => vehiculos.value.filter(v => v.tipo === 'CAMIONETA').length)
const cantAbiertas = computed(() => vehiculos.value.filter(v => esVehiculoJornadaAbierta(v)).length)
const cantReserva = computed(() => vehiculos.value.filter(v => !v.tecnico_id || String(v.tecnico_id).trim() === '' || v.tecnico_id === 'SIN_ASIGNAR').length)

// KPIs Dinámicos Reales (espejo de renderizarKpisFlota_)
const kpiTotalGasto = computed(() => vehiculos.value.reduce((acc, v) => acc + Number(v.gasto_mes || 0), 0))
const kpiTotalKm = computed(() => vehiculos.value.reduce((acc, v) => acc + Number(v.km_mes || 0), 0))
const kpiTotalGal = computed(() => vehiculos.value.reduce((acc, v) => acc + Number(v.galones_mes || 0), 0))
const kpiKmConTanqueo = computed(() => vehiculos.value.reduce((acc, v) => acc + (Number(v.galones_mes || 0) > 0 ? Number(v.km_mes || 0) : 0), 0))
const kpiRendimientoProm = computed(() => (kpiTotalGal.value > 0 && kpiKmConTanqueo.value > 0 ? (kpiKmConTanqueo.value / kpiTotalGal.value).toFixed(1) : '0'))
const kpiRendimientoSub = computed(() => {
  const sinTanq = Math.max(0, kpiTotalKm.value - kpiKmConTanqueo.value)
  if (sinTanq > 0) return `${sinTanq.toLocaleString('es-CO')} Km sin galones`
  return kpiTotalGal.value > 0 ? 'Con tanqueo' : 'Sin recibos aún'
})

const vehiculosFiltrados = computed(() => {
  const q = filtroTexto.value.toLowerCase().trim()
  return vehiculos.value.filter(v => {
    if (filtroTipo.value === 'MOTO' && v.tipo !== 'MOTO') return false
    if (filtroTipo.value === 'CAMIONETA' && v.tipo !== 'CAMIONETA') return false
    if (filtroTipo.value === 'ABIERTAS' && !esVehiculoJornadaAbierta(v)) return false
    if (filtroTipo.value === 'SIN_ASIGNAR' && String(v.tecnico_id || '').trim() !== '' && v.tecnico_id !== 'SIN_ASIGNAR') return false
    if (q) {
      const cad = `${v.placa} ${v.nombre_identificador} ${v.tecnico_nombre} ${v.tecnico_secundario_nombre || ''} ${v.marca_modelo} ${v.zona_base || ''}`.toLowerCase()
      if (!cad.includes(q)) return false
    }
    return true
  })
})

const kmBaseCalculo = computed(() => {
  if (!vehiculoActivo.value) return 0
  if (vehiculoActivo.value.estado_jornada_hoy === 'EN_RUTA' && vehiculoActivo.value.jornada_hoy_inicial) {
    return Number(vehiculoActivo.value.jornada_hoy_inicial)
  }
  return Number(vehiculoActivo.value.kilometraje_actual || 0)
})

const recorridoEnVivo = computed(() => {
  if (!formKmFin.km_final || !kmBaseCalculo.value) return null
  return Number(formKmFin.km_final) - kmBaseCalculo.value
})

const rankingReporteNormalizado = computed(() => {
  const zonaPorVeh = new Map<string, string>()
  for (const v of vehiculos.value) {
    if (v?.vehiculo_id) zonaPorVeh.set(String(v.vehiculo_id), String(v.zona_base || '').trim())
  }
  const lista = Array.isArray(reporteData.porVehiculo) ? reporteData.porVehiculo : []
  return lista.map(r => {
    const id = String(r.vehiculo_id || '')
    const km = Number(r.km || 0)
    const gasto = Number(r.gasto || 0)
    const galones = Number(r.galones || 0)
    const tipo = String(r.tipo || 'MOTO').toUpperCase() === 'CAMIONETA' ? 'CAMIONETA' : 'MOTO'
    const rend = Number(r.rendimiento ?? r.rendimiento_km_galon ?? (galones > 0 && km > 0 ? Number((km / galones).toFixed(1)) : 0))
    const costoKm = Number(r.costo_km ?? r.costo_por_km ?? (km > 0 && gasto > 0 ? Math.round(gasto / km) : 0))
    return {
      vehiculo_id: id,
      placa: String(r.placa || ''),
      nombre: String(r.nombre_identificador || r.nombre || r.tecnico_nombre || r.placa || ''),
      tecnico_nombre: String(r.tecnico_nombre || r.nombre || ''),
      tipo,
      zona_base: String(r.zona_base || zonaPorVeh.get(id) || 'GENERAL').trim() || 'GENERAL',
      km,
      gasto,
      galones,
      rendimiento: rend,
      costo_km: costoKm
    }
  })
})

const zonasReporte = computed(() => {
  const set = new Set<string>()
  for (const r of rankingReporteNormalizado.value) {
    if (r.zona_base) set.add(r.zona_base)
  }
  return Array.from(set).sort((a, b) => a.localeCompare(b))
})

const conteoRepTipo = computed(() => {
  const all = rankingReporteNormalizado.value
  const motos = all.filter(r => r.tipo !== 'CAMIONETA').length
  const autos = all.filter(r => r.tipo === 'CAMIONETA').length
  return { todos: all.length, motos, autos }
})

const rankingReporteFiltrado = computed(() => {
  return rankingReporteNormalizado.value.filter(r => {
    if (filtroRepTipo.value === 'MOTO' && r.tipo !== 'MOTO') return false
    if (filtroRepTipo.value === 'CAMIONETA' && r.tipo !== 'CAMIONETA') return false
    if (filtroRepZona.value && r.zona_base !== filtroRepZona.value) return false
    return true
  })
})

const repStats = computed(() => {
  const list = rankingReporteFiltrado.value
  const hayFiltro = filtroRepTipo.value !== 'TODOS' || Boolean(filtroRepZona.value)
  let totalKm = 0, totalGasto = 0, totalGalones = 0, kmConGal = 0, kmMotos = 0, kmCamionetas = 0
  for (const r of list) {
    totalKm += r.km
    totalGasto += r.gasto
    totalGalones += r.galones
    if (r.galones > 0 && r.km > 0) kmConGal += r.km
    if (r.tipo === 'CAMIONETA') kmCamionetas += r.km
    else kmMotos += r.km
  }
  totalGalones = Math.round(totalGalones * 100) / 100
  if (!hayFiltro && reporteData.resumen?.totalKm !== undefined) {
    totalKm = Number(reporteData.resumen.totalKm || 0)
    totalGasto = Number(reporteData.resumen.totalGasto || 0)
    totalGalones = Number(reporteData.resumen.totalGalones || 0)
    kmMotos = Number(reporteData.resumen.kmMotos ?? kmMotos)
    kmCamionetas = Number(reporteData.resumen.kmCamionetas ?? kmCamionetas)
  }
  const rendimientoPromedio = totalGalones > 0 && kmConGal > 0
    ? Math.round((kmConGal / totalGalones) * 10) / 10
    : Number(!hayFiltro ? (reporteData.resumen?.rendimientoPromedio || 0) : 0)
  const costoPromedioKm = totalKm > 0 ? Math.round(totalGasto / totalKm) : Number(!hayFiltro ? (reporteData.resumen?.costoPromedioKm || 0) : 0)
  const precioGalProm = totalGalones > 0 && totalGasto > 0 ? Math.round(totalGasto / totalGalones) : 0
  const topVeh = [...list].sort((a, b) => b.km - a.km)[0] || null
  return { totalKm, totalGasto, totalGalones, kmMotos, kmCamionetas, rendimientoPromedio, costoPromedioKm, precioGalProm, topVeh }
})

const rankingPorKm = computed(() => [...rankingReporteFiltrado.value].sort((a, b) => b.km - a.km))
const maxKmReporte = computed(() => Math.max(1, ...rankingReporteFiltrado.value.map(r => r.km)))
function pctKmReporte(km: number) {
  return Math.min(100, Math.max(4, Math.round((km / maxKmReporte.value) * 100)))
}

const rankingPorRendimiento = computed(() => [...rankingReporteFiltrado.value].sort((a, b) => b.rendimiento - a.rendimiento))
const hayTanqueoEnReporte = computed(() => rankingReporteFiltrado.value.some(r => r.galones > 0))
const maxRendReporte = computed(() => Math.max(100, ...rankingReporteFiltrado.value.map(r => r.rendimiento)))
function pctRendReporte(rend: number) {
  return Math.min(100, Math.max(5, Math.round((rend / maxRendReporte.value) * 100)))
}

const distribucionTipo = computed(() => {
  const resumir = (lista: typeof rankingReporteFiltrado.value) => {
    let km = 0, gasto = 0, gal = 0, kmConGal = 0
    for (const r of lista) {
      km += r.km
      gasto += r.gasto
      gal += r.galones
      if (r.galones > 0 && r.km > 0) kmConGal += r.km
    }
    return {
      cantidad: lista.length,
      km,
      promKm: lista.length > 0 ? Math.round(km / lista.length) : 0,
      gasto,
      rendimiento: gal > 0 && kmConGal > 0 ? Math.round((kmConGal / gal) * 10) / 10 : 0,
      costoKm: km > 0 ? Math.round(gasto / km) : 0
    }
  }
  const m = resumir(rankingReporteFiltrado.value.filter(r => r.tipo !== 'CAMIONETA'))
  const c = resumir(rankingReporteFiltrado.value.filter(r => r.tipo === 'CAMIONETA'))
  const totalKmCat = Math.max(1, m.km + c.km)
  const pctM = Math.round((m.km / totalKmCat) * 100)
  return { m, c, pctM, pctC: 100 - pctM }
})

function evaluarAnomaliaReporte(r: { tipo: string; km: number; galones: number; rendimiento: number; costo_km: number }, costoPromFlota: number) {
  const limiteCosto = r.tipo === 'CAMIONETA' ? Math.max(950, costoPromFlota * 3.5) : Math.max(400, costoPromFlota * 2.4)
  if (r.galones > 0 && r.km > 0 && (r.costo_km > limiteCosto || (r.tipo === 'MOTO' && r.rendimiento > 0 && r.rendimiento < 20))) {
    return { nivel: 'critica' as const, etiqueta: `⚠ $${r.costo_km.toLocaleString('es-CO')}/Km · ${r.rendimiento} Km/Gal` }
  }
  if (r.km >= 250 && r.galones === 0) {
    return { nivel: 'aviso' as const, etiqueta: 'Sin recibos registrados' }
  }
  return null
}

const rankingConAnomalias = computed(() => {
  const costoProm = Number(repStats.value.costoPromedioKm || 150)
  return rankingReporteFiltrado.value.map(r => ({ r, anom: evaluarAnomaliaReporte(r, costoProm) }))
})

const totalAlertasReporte = computed(() => rankingConAnomalias.value.filter(x => x.anom !== null).length)

const filasTablaReporte = computed(() => {
  const txt = filtroTablaRep.value.toLowerCase().trim()
  const list = rankingConAnomalias.value.filter(({ r, anom }) => {
    if (soloAlertasRep.value && !anom) return false
    if (!txt) return true
    return `${r.placa} ${r.nombre} ${r.zona_base} ${r.tipo}`.toLowerCase().includes(txt)
  })
  const mult = sortDirRep.value === 'asc' ? 1 : -1
  return [...list].sort((a, b) => {
    if (sortColRep.value === 'nombre') return a.r.nombre.localeCompare(b.r.nombre) * mult
    if (sortColRep.value === 'galones') return (a.r.galones - b.r.galones) * mult
    if (sortColRep.value === 'gasto') return (a.r.gasto - b.r.gasto) * mult
    if (sortColRep.value === 'rend') return (a.r.rendimiento - b.r.rendimiento) * mult
    if (sortColRep.value === 'costo_km') return (a.r.costo_km - b.r.costo_km) * mult
    return (a.r.km - b.r.km) * mult
  })
})

function ordenarTablaReporte(col: 'nombre' | 'km' | 'galones' | 'gasto' | 'rend' | 'costo_km') {
  if (sortColRep.value === col) {
    sortDirRep.value = sortDirRep.value === 'desc' ? 'asc' : 'desc'
  } else {
    sortColRep.value = col
    sortDirRep.value = col === 'nombre' ? 'asc' : 'desc'
  }
}

function abrirVehiculoDesdeReporte(r: { vehiculo_id?: string; placa?: string }) {
  const v = vehiculos.value.find(item => (r.vehiculo_id && item.vehiculo_id === r.vehiculo_id) || (r.placa && item.placa === r.placa))
  if (v) abrirModalHistorial(v)
}

const recorridoEdicionPreview = computed(() => {
  if (formEditJor.km_final === '' || formEditJor.km_final === null || formEditJor.km_final === undefined) return null
  const ini = Number(formEditJor.km_inicial)
  const fin = Number(formEditJor.km_final)
  if (!Number.isFinite(ini) || !Number.isFinite(fin)) return null
  return Number((fin - ini).toFixed(2))
})

const jornadaEdicionInvalida = computed(() => {
  const ini = Number(formEditJor.km_inicial)
  if (!Number.isFinite(ini) || ini < 0) return true
  if (formEditJor.km_final !== '' && formEditJor.km_final !== null && formEditJor.km_final !== undefined) {
    const fin = Number(formEditJor.km_final)
    if (!Number.isFinite(fin) || fin < 0 || fin < ini) return true
  }
  return false
})

const precioGalonEdicionPreview = computed(() => {
  const gal = Number(formEditTanq.galones)
  const val = Number(formEditTanq.valor_total)
  if (!Number.isFinite(gal) || gal <= 0 || !Number.isFinite(val) || val < 0) return null
  return Number((val / gal).toFixed(2))
})

const tanqueadaEdicionInvalida = computed(() => {
  const gal = Number(formEditTanq.galones)
  const val = Number(formEditTanq.valor_total)
  if (!Number.isFinite(gal) || gal < 0) return true
  if (!Number.isFinite(val) || val < 0) return true
  if (formEditTanq.km_odometro !== '' && formEditTanq.km_odometro !== null && formEditTanq.km_odometro !== undefined) {
    const odo = Number(formEditTanq.km_odometro)
    if (!Number.isFinite(odo) || odo < 0) return true
  }
  return false
})

function obtenerGlowVehiculo(v: any) {
  if (v.estado_jornada_hoy === 'EN_RUTA' || v.jornada_abierta_previa) return 'border-l-4 border-l-amber-500'
  if (v.estado_jornada_hoy === 'CERRADA') return 'border-l-4 border-l-emerald-500'
  return 'border-l-4 border-l-slate-300'
}

async function cargarDatos() {
  const cached = teleopsStore.getDomain<{ vehiculos: any[]; tecnicos: any[] }>('flota')
  if (cached) {
    if (vehiculos.value.length === 0 && Array.isArray(cached.vehiculos)) {
      vehiculos.value = cached.vehiculos
    }
    if (tecnicos.value.length === 0 && Array.isArray(cached.tecnicos)) {
      tecnicos.value = cached.tecnicos
    }
  }
  cargando.value = vehiculos.value.length === 0
  try {
    const [vList, tList] = await Promise.all([api.getVehiculosFlota(), api.getTecnicos()])
    vehiculos.value = Array.isArray(vList) ? vList : []
    tecnicos.value = Array.isArray(tList) ? tList : []
    teleopsStore.setDomain('flota', { vehiculos: vehiculos.value, tecnicos: tecnicos.value }, true)
  } catch (err: any) {
    console.error('Error cargando flota:', err)
    notificar('Error cargando datos de flota', true)
  } finally {
    cargando.value = false
  }
}

function handleEscape(e: KeyboardEvent) {
  if (e.key !== 'Escape') return
  if (modalEdicion.value) {
    modalEdicion.value = null
    return
  }
  if (modalActivo.value) modalActivo.value = null
}

onMounted(() => {
  cargarDatos()
  document.addEventListener('keydown', handleEscape)
  window.addEventListener('teleops:refrescar', cargarDatos)
})

onUnmounted(() => {
  document.removeEventListener('keydown', handleEscape)
  window.removeEventListener('teleops:refrescar', cargarDatos)
})

// Apertura de Modales
function abrirModalKmInicial(v: any) {
  vehiculoActivo.value = v
  formKmIni.fecha = hoyColombiaYMD()
  formKmIni.km_inicial = Number(v.kilometraje_actual || 0)
  formKmIni.observaciones = ''
  modalActivo.value = 'km_inicial'
}

function abrirModalKmFinal(v: any) {
  vehiculoActivo.value = v
  formKmFin.fecha = hoyColombiaYMD()
  formKmFin.km_final = Number(v.kilometraje_actual || 0)
  formKmFin.observaciones = ''
  modalActivo.value = 'km_final'
}

function abrirModalTanqueo(v: any) {
  vehiculoActivo.value = v
  formTanq.fecha = hoyColombiaYMD()
  formTanq.valor_cop = 0
  formTanq.galones = 0
  formTanq.observaciones = ''
  modalActivo.value = 'tanqueo'
}

function abrirModalNuevoVehiculo() {
  vehiculoActivo.value = null
  Object.assign(formVeh, {
    vehiculo_id: '', tipo: 'MOTO', placa: '', nombre_identificador: '', marca_modelo: '',
    zona_base: 'BUCARAMANGA', tecnico_id: 'SIN_ASIGNAR', tecnico_secundario_id: '',
    kilometraje_inicial: 0, kilometraje_actual: 0
  })
  modalActivo.value = 'vehiculo'
}

function abrirModalEditarVehiculo(v: any) {
  vehiculoActivo.value = v
  Object.assign(formVeh, {
    vehiculo_id: v.vehiculo_id,
    tipo: v.tipo || 'MOTO',
    placa: v.placa,
    nombre_identificador: v.nombre_identificador,
    marca_modelo: v.marca_modelo || '',
    zona_base: v.zona_base || 'BUCARAMANGA',
    tecnico_id: v.tecnico_id || 'SIN_ASIGNAR',
    tecnico_secundario_id: v.tecnico_secundario_id || '',
    kilometraje_inicial: Number(v.kilometraje_inicial || 0),
    kilometraje_actual: Number(v.kilometraje_actual || 0)
  })
  modalActivo.value = 'vehiculo'
}

async function abrirModalHistorial(v: any) {
  vehiculoActivo.value = v
  historial.jornadas = []
  historial.tanqueadas = []
  modalActivo.value = 'historial'
  try {
    const res = await api.getHistorialVehiculoFlota(v.vehiculo_id)
    historial.jornadas = res.jornadas || []
    historial.tanqueadas = res.tanqueadas || []
  } catch (err: any) {
    notificar(err.message || 'Error cargando historial', true)
  }
}

function abrirModalEditarJornada(j: any) {
  if (!puedeEditarFlota.value) return
  Object.assign(formEditJor, {
    jornada_id: j.jornada_id,
    fecha: String(j.fecha || hoyColombiaYMD()).slice(0, 10),
    km_inicial: Number(j.km_inicial || 0),
    km_final: j.km_final != null ? Number(j.km_final) : '',
    observaciones: String(j.observaciones || '')
  })
  modalEdicion.value = 'editar_jornada'
}

function abrirModalEditarTanqueada(t: any) {
  if (!puedeEditarFlota.value) return
  Object.assign(formEditTanq, {
    tanqueada_id: t.tanqueada_id,
    fecha: String(t.fecha || hoyColombiaYMD()).slice(0, 10),
    km_odometro: t.km_odometro != null && t.km_odometro !== '' ? Number(t.km_odometro) : '',
    galones: Number(t.galones || 0),
    valor_total: Number(t.valor_cop ?? t.valor_total ?? 0),
    estacion_servicio: String(t.estacion_servicio || ''),
    observaciones: String(t.observaciones || '')
  })
  modalEdicion.value = 'editar_tanqueada'
}

function abrirModalReasignarVehiculo(v: any) {
  if (!puedeEditarFlota.value) return
  vehiculoActivo.value = v
  Object.assign(formReasignar, {
    vehiculo_id: v.vehiculo_id,
    tecnico_id: v.tecnico_id || 'SIN_ASIGNAR',
    tecnico_secundario_id: v.tecnico_secundario_id || ''
  })
  modalEdicion.value = 'reasignar_vehiculo'
}

async function abrirReporteGlobal() {
  modalActivo.value = 'reporte'
  await cargarReporteGlobal()
}

async function cargarReporteGlobal() {
  try {
    const res = await api.getReporteGlobalFlota(filtroRep.desde, filtroRep.hasta)
    reporteData.resumen = res.resumen || {}
    reporteData.porVehiculo = Array.isArray(res.porVehiculo)
      ? res.porVehiculo
      : (Array.isArray((res as any).ranking_vehiculos) ? (res as any).ranking_vehiculos : [])
  } catch (err: any) {
    notificar(err.message || 'Error cargando reporte', true)
  }
}

function aplicarPresetReporte(preset: 'hoy' | 'mes_actual' | 'mes_anterior') {
  presetRepActivo.value = preset
  const hoy = hoyColombiaYMD()
  if (preset === 'hoy') {
    filtroRep.desde = hoy
    filtroRep.hasta = hoy
  } else if (preset === 'mes_actual') {
    filtroRep.desde = `${hoy.slice(0, 7)}-01`
    filtroRep.hasta = hoy
  } else {
    const d = new Date(hoy + 'T12:00:00')
    d.setMonth(d.getMonth() - 1)
    const y = d.getFullYear()
    const m = String(d.getMonth() + 1).padStart(2, '0')
    const lastDay = new Date(y, d.getMonth() + 1, 0).getDate()
    filtroRep.desde = `${y}-${m}-01`
    filtroRep.hasta = `${y}-${m}-${String(lastDay).padStart(2, '0')}`
  }
  cargarReporteGlobal()
}

// Acciones Mutadoras Reales
async function enviarKmInicial() {
  if (!vehiculoActivo.value) return
  enviando.value = true
  try {
    const res = await api.registrarKmInicialFlota({
      vehiculo_id: vehiculoActivo.value.vehiculo_id,
      fecha: formKmIni.fecha,
      km_inicial: formKmIni.km_inicial,
      observaciones: formKmIni.observaciones
    })
    if (res.vehiculos) vehiculos.value = res.vehiculos
    modalActivo.value = null
    notificar(`Salida registrada para ${vehiculoActivo.value.placa}`)
  } catch (err: any) {
    notificar(err.message || 'Error guardando salida', true)
  } finally {
    enviando.value = false
  }
}

async function enviarKmFinal() {
  if (!vehiculoActivo.value) return
  enviando.value = true
  try {
    const res = await api.registrarKmFinalFlota({
      vehiculo_id: vehiculoActivo.value.vehiculo_id,
      fecha: formKmFin.fecha,
      km_final: formKmFin.km_final,
      observaciones: formKmFin.observaciones
    })
    if (res.vehiculos) vehiculos.value = res.vehiculos
    modalActivo.value = null
    notificar(`Jornada cerrada para ${vehiculoActivo.value.placa}`)
  } catch (err: any) {
    notificar(err.message || 'Error cerrando jornada', true)
  } finally {
    enviando.value = false
  }
}

async function enviarTanqueo() {
  if (!vehiculoActivo.value) return
  enviando.value = true
  try {
    const res = await api.registrarTanqueoFlota({
      vehiculo_id: vehiculoActivo.value.vehiculo_id,
      fecha: formTanq.fecha,
      valor_cop: formTanq.valor_cop,
      galones: formTanq.galones || 0,
      observaciones: formTanq.observaciones
    })
    if (res.vehiculos) vehiculos.value = res.vehiculos
    modalActivo.value = null
    notificar(`Recibo registrado para ${vehiculoActivo.value.placa}`)
  } catch (err: any) {
    notificar(err.message || 'Error guardando recibo', true)
  } finally {
    enviando.value = false
  }
}

async function enviarVehiculo() {
  enviando.value = true
  try {
    const tecPrin = tecnicos.value.find(t => t.tecnico_id === formVeh.tecnico_id)
    const tecSec = tecnicos.value.find(t => t.tecnico_id === formVeh.tecnico_secundario_id)
    const res = await api.guardarVehiculoFlota({
      ...formVeh,
      tecnico_nombre: tecPrin ? tecPrin.nombre : 'Sin Asignar',
      tecnico_secundario_nombre: tecSec ? tecSec.nombre : ''
    })
    if (res.vehiculos) vehiculos.value = res.vehiculos
    modalActivo.value = null
    notificar(formVeh.vehiculo_id ? 'Vehículo actualizado' : 'Vehículo registrado en el parque automotor')
  } catch (err: any) {
    notificar(err.message || 'Error guardando vehículo', true)
  } finally {
    enviando.value = false
  }
}

async function darDeBajaVehiculo() {
  if (!formVeh.vehiculo_id) return
  enviando.value = true
  try {
    const res = await api.darDeBajaVehiculoFlota(formVeh.vehiculo_id)
    if (res.vehiculos) vehiculos.value = res.vehiculos
    modalActivo.value = null
    notificar('Vehículo dado de baja del parque activo')
  } catch (err: any) {
    notificar(err.message || 'Error dando de baja vehículo', true)
  } finally {
    enviando.value = false
  }
}

async function eliminarJornada(jornadaId: string) {
  try {
    const res = await api.eliminarJornadaFlota(jornadaId)
    if (res.vehiculos) vehiculos.value = res.vehiculos
    historial.jornadas = historial.jornadas.filter(j => j.jornada_id !== jornadaId)
    notificar('Registro de jornada eliminado')
  } catch (err: any) {
    notificar(err.message || 'Error eliminando jornada', true)
  }
}

async function eliminarTanqueada(tanqueadaId: string) {
  try {
    const res = await api.eliminarTanqueadaFlota(tanqueadaId)
    if (res.vehiculos) vehiculos.value = res.vehiculos
    historial.tanqueadas = historial.tanqueadas.filter(t => t.tanqueada_id !== tanqueadaId)
    notificar('Recibo de combustible eliminado')
  } catch (err: any) {
    notificar(err.message || 'Error eliminando recibo', true)
  }
}

async function aplicarVehiculosActualizados(lista?: any[]) {
  if (Array.isArray(lista)) {
    vehiculos.value = lista
    teleopsStore.setDomain('flota', { vehiculos: vehiculos.value, tecnicos: tecnicos.value }, true)
    if (vehiculoActivo.value?.vehiculo_id) {
      const actualizado = lista.find(v => v.vehiculo_id === vehiculoActivo.value.vehiculo_id)
      if (actualizado) vehiculoActivo.value = actualizado
    }
    return
  }
  await cargarDatos()
}

async function refrescarHistorialActivo() {
  if (!vehiculoActivo.value?.vehiculo_id) return
  const histRes = await api.getHistorialVehiculoFlota(vehiculoActivo.value.vehiculo_id)
  historial.jornadas = histRes.jornadas || []
  historial.tanqueadas = histRes.tanqueadas || []
}

async function enviarEdicionJornada() {
  if (enviando.value || !formEditJor.jornada_id || jornadaEdicionInvalida.value) return
  enviando.value = true
  try {
    const kmFinalVal = formEditJor.km_final === '' || formEditJor.km_final === null || formEditJor.km_final === undefined
      ? null
      : Number(formEditJor.km_final)
    const res = await api.editarJornadaFlota(formEditJor.jornada_id, {
      fecha: formEditJor.fecha,
      km_inicial: Number(formEditJor.km_inicial),
      km_final: kmFinalVal,
      observaciones: formEditJor.observaciones
    })
    await aplicarVehiculosActualizados(res.vehiculos)
    await refrescarHistorialActivo()
    modalEdicion.value = null
    notificar('Jornada actualizada correctamente')
  } catch (err: any) {
    notificar(err.message || 'Error actualizando jornada', true)
  } finally {
    enviando.value = false
  }
}

async function enviarEdicionTanqueada() {
  if (enviando.value || !formEditTanq.tanqueada_id || tanqueadaEdicionInvalida.value) return
  enviando.value = true
  try {
    const kmOdoVal = formEditTanq.km_odometro === '' || formEditTanq.km_odometro === null || formEditTanq.km_odometro === undefined
      ? null
      : Number(formEditTanq.km_odometro)
    const res = await api.editarTanqueadaFlota(formEditTanq.tanqueada_id, {
      fecha: formEditTanq.fecha,
      km_odometro: kmOdoVal,
      galones: Number(formEditTanq.galones || 0),
      valor_total: Number(formEditTanq.valor_total || 0),
      valor_cop: Number(formEditTanq.valor_total || 0),
      estacion_servicio: formEditTanq.estacion_servicio,
      observaciones: formEditTanq.observaciones
    })
    await aplicarVehiculosActualizados(res.vehiculos)
    await refrescarHistorialActivo()
    modalEdicion.value = null
    notificar('Tanqueada actualizada correctamente')
  } catch (err: any) {
    notificar(err.message || 'Error actualizando tanqueada', true)
  } finally {
    enviando.value = false
  }
}

async function enviarReasignacionVehiculo() {
  if (enviando.value || !formReasignar.vehiculo_id) return
  enviando.value = true
  try {
    const tecPrin = tecnicos.value.find(t => t.tecnico_id === formReasignar.tecnico_id)
    const tecSec = tecnicos.value.find(t => t.tecnico_id === formReasignar.tecnico_secundario_id)
    const res = await api.reasignarTecnicoVehiculoFlota(formReasignar.vehiculo_id, {
      tecnico_id: formReasignar.tecnico_id || 'SIN_ASIGNAR',
      tecnico_nombre: formReasignar.tecnico_id === 'SIN_ASIGNAR' ? 'Sin Asignar' : (tecPrin?.nombre || formReasignar.tecnico_id),
      tecnico_secundario_id: formReasignar.tecnico_secundario_id || '',
      tecnico_secundario_nombre: tecSec?.nombre || ''
    })
    await aplicarVehiculosActualizados(res.vehiculos)
    if (modalActivo.value === 'historial') {
      await refrescarHistorialActivo()
    }
    modalEdicion.value = null
    notificar('Conductores reasignados correctamente')
  } catch (err: any) {
    notificar(err.message || 'Error reasignando conductores', true)
  } finally {
    enviando.value = false
  }
}

function exportarCsvReporte() {
  const headers = ['Placa', 'Vehiculo', 'Tipo', 'Zona', 'Tecnico', 'Km', 'Gasto_COP', 'Galones', 'Rendimiento_KmGal', 'Costo_Km']
  const rows = filasTablaReporte.value.map(({ r }) => [
    r.placa, `"${r.nombre}"`, r.tipo, `"${r.zona_base}"`, `"${r.tecnico_nombre}"`,
    r.km, r.gasto, r.galones, r.rendimiento, r.costo_km
  ].join(','))
  const csv = '\uFEFF' + [headers.join(','), ...rows].join('\n')
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = `reporte_flota_${filtroRep.desde}_${filtroRep.hasta}.csv`
  a.click()
  URL.revokeObjectURL(url)
  notificar('Reporte CSV exportado')
}
</script>
