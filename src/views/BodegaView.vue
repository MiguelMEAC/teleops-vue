<template>
  <div class="space-y-3 sm:space-y-4 animate-fadeIn select-none">
    <!-- 1. HEADER COMPACTO CON TÍTULO Y ACCIONES RÁPIDAS -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-3 pb-2 border-b border-slate-200/80">
      <div class="min-w-0">
        <div class="flex items-center gap-2 flex-wrap">
          <div class="w-8 h-8 rounded-xl bg-orange-50 text-orange-600 border border-orange-200/80 flex items-center justify-center shrink-0">
            <span class="material-symbols-outlined text-[20px]">inventory_2</span>
          </div>
          <h1 class="font-sans text-[18px] sm:text-[22px] font-bold text-slate-900 tracking-tight truncate">
            Bodega &amp; Despachos de Material
          </h1>
          <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-orange-50 text-orange-800 border border-orange-200">
            <span class="w-1.5 h-1.5 rounded-full bg-orange-500"></span>
            Operaciones
          </span>
        </div>
        <p class="font-sans text-xs text-slate-500 mt-1">
          Alistamiento, consolidado por cuadrilla y trazabilidad de materiales para servicios programados.
        </p>
      </div>

      <div class="grid grid-cols-2 sm:flex sm:items-center gap-2 flex-wrap">
        <!-- Toggle: Alertas In-App -->
        <label
          class="col-span-2 sm:col-span-1 h-9 px-3 rounded-lg bg-white hover:bg-slate-50 border border-slate-200/90 flex items-center justify-between sm:justify-start gap-2 cursor-pointer transition-all select-none text-xs font-medium text-slate-700 shadow-2xs"
          title="Activar o desactivar la recepción de alertas de despacho"
        >
          <span class="inline-flex items-center gap-1.5">
            <span class="material-symbols-outlined text-[16px] text-orange-600">notifications_active</span>
            <span>Alertas In-App</span>
          </span>
          <input
            type="checkbox"
            :checked="alertasDespacho"
            @change="toggleAlertasInApp(($event.target as HTMLInputElement).checked)"
            class="sr-only peer"
          />
          <div class="w-7 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-orange-600 relative"></div>
        </label>

        <!-- Botón Destinatarios -->
        <button
          type="button"
          @click="abrirModalDestinatarios"
          class="h-9 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer truncate"
          title="Configurar roles destinatarios de alertas de ausencia de material"
        >
          <span class="material-symbols-outlined text-[16px] text-sky-600">admin_panel_settings</span>
          <span>Destinatarios</span>
        </button>

        <!-- Botón Copiar Picking -->
        <button
          type="button"
          @click="copiarPicking()"
          class="h-9 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer truncate"
          title="Copiar lista consolidada de materiales para alistamiento"
        >
          <span class="material-symbols-outlined text-[16px] text-orange-600">content_copy</span>
          <span>Copiar Picking</span>
        </button>

        <!-- Botón Refrescar -->
        <button
          type="button"
          @click="cargarDespachos"
          :disabled="cargando"
          class="h-9 inline-flex items-center justify-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 active:scale-95 text-white text-xs font-semibold shadow-2xs transition-all cursor-pointer truncate disabled:opacity-70"
          title="Sincronizar despachos de bodega"
        >
          <span
            class="material-symbols-outlined text-[16px] text-emerald-400"
            :class="{ 'animate-spin': cargando }"
          >sync</span>
          <span>Refrescar</span>
        </button>
      </div>
    </div>

    <!-- 2. KPIS BENTO COMPACTOS (2x2 EN MÓVIL, 4 COLUMNAS EN DESKTOP) -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
      <div class="rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">
              {{ kpiLabels.ticketsTitulo }}
            </span>
            <span class="text-[20px] sm:text-[22px] font-bold text-slate-900 font-mono leading-tight mt-0.5 block">
              {{ kpiTicketsValor }}
            </span>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-slate-50 border border-slate-200/70 flex items-center justify-center text-slate-500 shrink-0">
            <span class="material-symbols-outlined text-[17px]">confirmation_number</span>
          </div>
        </div>
        <span class="text-[10px] font-mono text-slate-400 pt-1 mt-1 border-t border-slate-100 truncate">
          {{ kpiLabels.ticketsSubtitulo }}
        </span>
      </div>

      <div class="rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">
              {{ kpiLabels.cuadrillasTitulo }}
            </span>
            <span class="text-[20px] sm:text-[22px] font-bold text-orange-700 font-mono leading-tight mt-0.5 block">
              {{ kpiCuadrillasValor }}
            </span>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
            <span class="material-symbols-outlined text-[17px]">engineering</span>
          </div>
        </div>
        <span class="text-[10px] font-mono text-slate-400 pt-1 mt-1 border-t border-slate-100 truncate">
          {{ kpiLabels.cuadrillasSubtitulo }}
        </span>
      </div>

      <div class="rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">
              {{ kpiLabels.unidadesTitulo }}
            </span>
            <span class="text-[20px] sm:text-[22px] font-bold text-emerald-700 font-mono leading-tight mt-0.5 block">
              {{ kpiUnidadesValor }} UND
            </span>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-600 shrink-0">
            <span class="material-symbols-outlined text-[17px]">category</span>
          </div>
        </div>
        <span class="text-[10px] font-mono text-slate-400 pt-1 mt-1 border-t border-slate-100 truncate">
          {{ kpiLabels.unidadesSubtitulo }}
        </span>
      </div>

      <div class="rounded-xl bg-white p-2.5 sm:p-3 border border-slate-200/80 shadow-xs flex flex-col justify-between">
        <div class="flex items-start justify-between gap-2">
          <div class="min-w-0">
            <span class="font-mono uppercase tracking-wider text-slate-500 font-semibold text-[10px] block truncate">
              Cableado (MTS)
            </span>
            <span class="text-[20px] sm:text-[22px] font-bold text-sky-700 font-mono leading-tight mt-0.5 block">
              {{ kpiCableadoValor }} MTS
            </span>
          </div>
          <div class="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-600 shrink-0">
            <span class="material-symbols-outlined text-[17px]">cable</span>
          </div>
        </div>
        <span class="text-[10px] font-mono text-slate-400 pt-1 mt-1 border-t border-slate-100 truncate">
          Cable UTP / Fibra requerido
        </span>
      </div>
    </div>

    <!-- 3. TOOLBAR DE FILTROS, ESTADOS Y AGRUPACIÓN -->
    <div class="bg-white rounded-xl border border-slate-200/80 shadow-xs p-2.5 sm:p-3 space-y-2.5">
      <div class="flex flex-col xl:flex-row xl:items-center justify-between gap-2.5">
        <!-- Pestañas de Modo de Bodega -->
        <div class="grid grid-cols-2 sm:flex flex-wrap items-center gap-1 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60">
          <button
            type="button"
            @click="cambiarModoFecha('manana')"
            class="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer"
            :class="modoFecha === 'manana' ? 'bg-white text-orange-700 shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[15px]">inventory_2</span>
            <span>Mañana (D+1)</span>
          </button>

          <button
            type="button"
            @click="cambiarModoFecha('hoy')"
            class="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer"
            :class="modoFecha === 'hoy' ? 'bg-white text-orange-700 shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[15px]">today</span>
            <span>Hoy</span>
          </button>

          <button
            type="button"
            @click="cambiarModoFecha('cola')"
            class="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer"
            :class="modoFecha === 'cola' ? 'bg-white text-orange-700 shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[15px]">pending_actions</span>
            <span>En Cola</span>
            <span class="px-1.5 py-0.2 rounded-full text-[10px] font-mono font-bold bg-orange-100 text-orange-800">
              {{ totalEnColaBadge }}
            </span>
          </button>

          <button
            type="button"
            @click="cambiarModoFecha('historial')"
            class="px-2.5 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer"
            :class="modoFecha === 'historial' || modoFecha === 'rango' ? 'bg-white text-orange-700 shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[15px]">date_range</span>
            <span>Historial</span>
          </button>
        </div>

        <!-- Inputs de rango de fecha (visibles en Historial / Rango) -->
        <div v-if="modoFecha === 'historial' || modoFecha === 'rango'" class="flex items-center gap-2 flex-wrap">
          <div class="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
            <span class="text-[11px] font-semibold text-slate-500">Desde:</span>
            <input
              type="date"
              v-model="fechaInicio"
              @change="aplicarRangoFechas"
              class="bg-transparent text-xs text-slate-700 outline-none"
            />
          </div>
          <div class="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1">
            <span class="text-[11px] font-semibold text-slate-500">Hasta:</span>
            <input
              type="date"
              v-model="fechaFin"
              @change="aplicarRangoFechas"
              class="bg-transparent text-xs text-slate-700 outline-none"
            />
          </div>
          <button
            v-if="fechaInicio || fechaFin"
            type="button"
            @click="limpiarRangoFechas"
            class="px-2 py-1 rounded-lg text-[11px] font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 cursor-pointer"
          >
            Limpiar
          </button>
        </div>

        <!-- Switch de agrupación: Por Técnico / Por Ticket -->
        <div class="grid grid-cols-2 sm:inline-flex items-center gap-1 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60">
          <button
            type="button"
            @click="cambiarAgrupacion('tecnico')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            :class="agrupacion === 'tecnico' ? 'bg-white text-orange-700 shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[16px]">engineering</span>
            <span>Por Técnico</span>
          </button>
          <button
            type="button"
            @click="cambiarAgrupacion('ticket')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            :class="agrupacion === 'ticket' ? 'bg-white text-orange-700 shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <span class="material-symbols-outlined text-[16px]">confirmation_number</span>
            <span>Por Ticket</span>
          </button>
        </div>
      </div>

      <!-- Fila secundaria: Buscador + Chips rápidos por estado -->
      <div class="flex flex-col md:flex-row md:items-center gap-2">
        <div class="relative flex-1 min-w-0">
          <span class="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-[18px] pointer-events-none">search</span>
          <input
            v-model="busqueda"
            type="text"
            placeholder="Buscar por técnico, ID (#OR), cliente, actividad o material..."
            class="w-full h-9 pl-9 pr-4 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-orange-500 focus:ring-2 focus:ring-orange-100 transition-all outline-none"
          />
        </div>

        <div class="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            @click="estadoChip = 'todos'"
            class="px-2.5 py-1 rounded-lg text-[11px] transition-all cursor-pointer"
            :class="estadoChip === 'todos'
              ? 'font-bold bg-slate-900 text-white'
              : 'font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'"
          >
            Todos
            <span class="font-mono ml-0.5" :class="estadoChip === 'todos' ? 'opacity-80' : 'text-slate-400'">
              {{ contadoresChips.todos }}
            </span>
          </button>

          <button
            type="button"
            @click="estadoChip = 'programado'"
            class="px-2.5 py-1 rounded-lg text-[11px] transition-all cursor-pointer"
            :class="estadoChip === 'programado'
              ? 'font-bold bg-slate-900 text-white'
              : 'font-semibold bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'"
          >
            Programado
            <span class="font-mono ml-0.5" :class="estadoChip === 'programado' ? 'opacity-80' : 'text-slate-400'">
              {{ contadoresChips.programado }}
            </span>
          </button>

          <button
            type="button"
            @click="estadoChip = 'falta'"
            class="px-2.5 py-1 rounded-lg text-[11px] transition-all cursor-pointer"
            :class="estadoChip === 'falta'
              ? 'font-bold bg-slate-900 text-white'
              : 'font-semibold bg-white text-rose-700 border border-rose-200 hover:bg-rose-50'"
          >
            Falta Mat.
            <span class="font-mono ml-0.5">{{ contadoresChips.falta }}</span>
          </button>

          <button
            type="button"
            @click="estadoChip = 'retiros'"
            class="px-2.5 py-1 rounded-lg text-[11px] transition-all cursor-pointer"
            :class="estadoChip === 'retiros'
              ? 'font-bold bg-slate-900 text-white'
              : 'font-semibold bg-white text-amber-800 border border-amber-200 hover:bg-amber-50'"
          >
            Retiros
            <span class="font-mono ml-0.5">{{ contadoresChips.retiros }}</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 4. PANEL COLAPSABLE: CONSOLIDADO RÁPIDO DE PICKING GLOBAL -->
    <div
      v-if="!cargando && despachosFiltrados.length > 0 && pickingChips.length > 0"
      class="bg-white rounded-xl border border-slate-200/80 shadow-xs overflow-hidden"
    >
      <div class="px-3 py-2 bg-slate-50/80 border-b border-slate-100 flex items-center justify-between gap-2 flex-wrap">
        <button
          type="button"
          @click="pickingAbierto = !pickingAbierto"
          class="flex items-center gap-2 text-left cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px] text-orange-600">fact_check</span>
          <span class="text-xs font-bold text-slate-800">Consolidado Rápido de Picking</span>
          <span class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold bg-sky-50 text-sky-800 border border-sky-200">
            {{ pickingChips.length }} SKUs
          </span>
        </button>

        <div class="flex items-center gap-2">
          <button
            type="button"
            @click="copiarPicking()"
            class="inline-flex items-center gap-1 px-2 py-1 rounded-lg text-[11px] font-semibold bg-white hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200 transition-colors cursor-pointer"
          >
            <span class="material-symbols-outlined text-[13px] text-orange-600">content_copy</span>
            <span>Copiar lista</span>
          </button>
          <button
            type="button"
            @click="pickingAbierto = !pickingAbierto"
            class="p-1 rounded-lg text-slate-500 hover:bg-slate-100 transition-colors cursor-pointer"
            title="Mostrar u ocultar consolidado"
          >
            <span class="material-symbols-outlined text-[16px]">
              {{ pickingAbierto ? 'expand_less' : 'expand_more' }}
            </span>
          </button>
        </div>
      </div>

      <div v-if="pickingAbierto" class="p-2.5 sm:p-3 flex items-center gap-1.5 flex-wrap">
        <span
          v-for="m in pickingChips"
          :key="`${m.nombre}||${m.unidad}`"
          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 border border-slate-200/90 text-[11px]"
        >
          <span
            class="w-1.5 h-1.5 rounded-full"
            :class="esUnidadMetros(m.unidad) ? 'bg-sky-500' : 'bg-orange-500'"
          ></span>
          <span class="font-medium text-slate-700">{{ m.nombre }}:</span>
          <strong
            class="font-mono font-bold"
            :class="esUnidadMetros(m.unidad) ? 'text-sky-700' : 'text-orange-700'"
          >
            {{ m.cantidad }} {{ m.unidad }}
          </strong>
        </span>
      </div>
    </div>

    <!-- 5. CONTENEDOR PRINCIPAL DE RESULTADOS -->
    <div v-if="cargando" class="min-h-[280px] py-12 text-center text-slate-400 flex flex-col items-center justify-center">
      <span class="material-symbols-outlined text-[34px] text-orange-600 animate-spin mb-2">progress_activity</span>
      <p class="text-xs font-medium">Consultando despachos agendados...</p>
    </div>

    <!-- Error State -->
    <div
      v-else-if="errorCarga && despachos.length === 0"
      class="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-rose-700"
    >
      <span class="material-symbols-outlined text-[32px] text-rose-500 mb-1">error</span>
      <p class="font-bold text-sm">No se pudieron cargar los despachos de bodega</p>
      <p class="text-xs text-rose-600 mt-1">{{ errorCarga }}</p>
      <button
        type="button"
        @click="cargarDespachos"
        class="mt-3 px-3.5 py-1.5 bg-rose-600 text-white rounded-xl text-xs font-semibold hover:bg-rose-700 transition-colors cursor-pointer"
      >
        Reintentar
      </button>
    </div>

    <!-- Empty State -->
    <div
      v-else-if="despachosFiltrados.length === 0"
      class="py-12 text-center text-slate-400 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs"
    >
      <span class="material-symbols-outlined text-[40px] text-slate-300 mb-2">inventory</span>
      <p class="font-semibold text-slate-700 text-sm">{{ emptyState.titulo }}</p>
      <p class="text-xs text-slate-400 mt-1 max-w-md mx-auto">{{ emptyState.subtitulo }}</p>
      <div v-if="modoFecha === 'manana'" class="mt-4">
        <button
          type="button"
          @click="cambiarModoFecha('cola')"
          class="px-3.5 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold transition-all inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
        >
          <span class="material-symbols-outlined text-[16px]">pending_actions</span>
          <span>Ver Órdenes en Cola / Por Programar →</span>
        </button>
      </div>
    </div>

    <!-- Vista Consolidada Por Técnico -->
    <div v-else-if="agrupacion === 'tecnico'" class="space-y-4">
      <div
        v-for="g in gruposPorTecnico"
        :key="g.tecnico_nombre"
        class="bg-white rounded-xl border border-slate-200/90 shadow-xs overflow-hidden"
      >
        <!-- Header del Pod Técnico -->
        <div class="p-3 sm:p-3.5 bg-slate-50/80 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div class="flex items-center gap-2.5 min-w-0">
            <div class="w-8 h-8 rounded-lg bg-orange-100 text-orange-800 flex items-center justify-center font-bold text-xs shrink-0">
              <span class="material-symbols-outlined text-[18px]">engineering</span>
            </div>
            <div class="min-w-0">
              <h3 class="font-bold text-slate-900 text-sm truncate">{{ g.tecnico_nombre }}</h3>
              <p class="text-[11px] text-slate-400 font-mono">
                {{ g.tecnico_id ? 'ID: ' + g.tecnico_id : 'Cuadrilla' }}
              </p>
            </div>
          </div>

          <div class="flex items-center gap-1.5 flex-wrap">
            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-white border border-slate-200 text-slate-700">
              <span class="material-symbols-outlined text-[14px] text-slate-400">confirmation_number</span>
              <span>{{ g.tickets.length }} {{ g.tickets.length === 1 ? 'ticket' : 'tickets' }}</span>
            </span>

            <span
              v-if="g.retirosCount > 0"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-amber-50 border border-amber-300 text-amber-800"
            >
              <span class="material-symbols-outlined text-[14px] text-amber-600">assignment_return</span>
              <span>{{ g.retirosCount }} {{ g.retirosCount === 1 ? 'retiro' : 'retiros' }}</span>
            </span>

            <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-orange-50 border border-orange-200 text-orange-800">
              <span class="material-symbols-outlined text-[14px] text-orange-500">inventory_2</span>
              <span>{{ g.totalEquiposUnd }} UND</span>
            </span>

            <span
              v-if="g.totalMetrosCable > 0"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-bold bg-sky-50 border border-sky-200 text-sky-800"
            >
              <span>+ {{ g.totalMetrosCable }} MTS</span>
            </span>

            <button
              type="button"
              @click="copiarPicking(g.tecnico_nombre)"
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-[11px] font-semibold bg-white hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200 transition-colors cursor-pointer"
              title="Copiar picking de este técnico"
            >
              <span class="material-symbols-outlined text-[13px] text-orange-600">content_copy</span>
              <span>Picking</span>
            </button>
          </div>
        </div>

        <!-- Materiales Consolidados para este Técnico -->
        <div class="p-3 sm:p-4 space-y-3">
          <h4 class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center gap-1">
            <span class="material-symbols-outlined text-[14px] text-orange-600">checklist</span>
            <span>Consolidado de Materiales para Despacho</span>
          </h4>

          <div v-if="g.materialesConsolidados.length > 0" class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            <div
              v-for="m in g.materialesConsolidados"
              :key="`${m.nombre}||${m.unidad}`"
              class="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/80"
            >
              <span class="text-xs font-medium text-slate-700 truncate pr-2" :title="m.nombre">{{ m.nombre }}</span>
              <span class="font-mono text-xs font-bold text-orange-800 bg-orange-100/80 px-2 py-0.5 rounded-md whitespace-nowrap">
                {{ m.cantidad }} {{ m.unidad }}
              </span>
            </div>
          </div>

          <div
            v-else-if="g.retirosCount > 0"
            class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center gap-2"
          >
            <span class="material-symbols-outlined text-[16px] text-amber-600">assignment_return</span>
            <span>
              Esta cuadrilla solo tiene órdenes de <strong>Retiro / Reingreso a Bodega</strong> (sin despacho de material nuevo).
            </span>
          </div>

          <p v-else class="text-xs text-slate-400 italic">
            No se especificaron materiales para las órdenes de este técnico.
          </p>

          <!-- Desglose de Tickets del Técnico -->
          <details class="group mt-2 pt-2.5 border-t border-slate-100">
            <summary class="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer list-none flex items-center justify-between">
              <span>Ver {{ g.tickets.length }} {{ g.tickets.length === 1 ? 'orden asociada' : 'órdenes asociadas' }}</span>
              <span class="material-symbols-outlined text-[18px] transition-transform group-open:rotate-180">expand_more</span>
            </summary>

            <div class="mt-3 space-y-2 pt-1">
              <div
                v-for="t in g.tickets"
                :key="t.ticket_id"
                class="bg-white rounded-xl border p-3 sm:p-3.5 shadow-xs transition-all hover:border-blue-400 hover:shadow-md"
                :class="bordeIzquierdoTicket(t)"
              >
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-slate-100">
                  <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
                    <button
                      type="button"
                      @click="abrirSmartHub(t)"
                      class="font-mono text-xs font-bold text-[#0B132B] hover:text-blue-700 hover:underline bg-blue-50/80 hover:bg-blue-100 px-2.5 py-0.5 rounded-md border border-blue-200 transition-colors cursor-pointer shrink-0"
                      title="Abrir tarjeta global con toda la información del ticket"
                    >
                      #{{ t.codigo || t.ticket_id }}
                    </button>

                    <button
                      type="button"
                      @click.stop="copiarResumenTicket(t)"
                      class="p-1.5 sm:p-1 rounded-md text-slate-400 hover:text-blue-700 hover:bg-blue-50 border border-slate-200/80 transition-colors cursor-pointer shrink-0"
                      title="Copiar descripción y materiales"
                    >
                      <span class="material-symbols-outlined text-[14px]">content_copy</span>
                    </button>

                    <span
                      @click="abrirSmartHub(t)"
                      class="text-xs font-semibold text-slate-800 hover:text-blue-600 cursor-pointer transition-colors inline-flex items-center gap-1 shrink-0"
                      :title="t.actividad_nombre"
                    >
                      <span class="material-symbols-outlined text-[14px] text-orange-600">assignment</span>
                      <span>{{ t.actividad_nombre || 'Actividad Técnica' }}</span>
                    </span>

                    <span
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border shrink-0"
                      :class="obtenerBadgeEstado(t.estado).clases"
                    >
                      <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEstado(t.estado).punto"></span>
                      {{ obtenerBadgeEstado(t.estado).etiqueta }}
                    </span>

                    <template v-if="t.cliente_nombre || t.entidad_nombre">
                      <span class="text-slate-300 font-light select-none shrink-0">•</span>
                      <span
                        @click="abrirSmartHub(t)"
                        class="text-xs font-bold text-slate-900 hover:text-blue-600 cursor-pointer truncate max-w-[280px]"
                        :title="t.cliente_nombre || t.entidad_nombre"
                      >
                        {{ t.cliente_nombre || t.entidad_nombre }}
                      </span>
                    </template>

                    <span
                      v-if="formatearUbicacion(t)"
                      class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60 shrink-0"
                    >
                      <span class="material-symbols-outlined text-[12px] text-slate-400">location_on</span>
                      <span>{{ formatearUbicacion(t) }}</span>
                    </span>

                    <span
                      v-if="t.es_retiro"
                      class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 shrink-0"
                    >
                      RETIRO A BODEGA
                    </span>
                  </div>

                  <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0">
                    <span class="inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono">
                      <span class="material-symbols-outlined text-[14px]">schedule</span>
                      <span>{{ t.fecha_programada || 'Por agendar' }} {{ t.hora_programada || '' }}</span>
                    </span>
                    <button
                      type="button"
                      @click="abrirSmartHub(t)"
                      class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 shadow-xs transition-all cursor-pointer whitespace-nowrap"
                      title="Abrir Tarjeta Global del Ticket"
                    >
                      <span class="material-symbols-outlined text-[13px]">open_in_new</span>
                      <span>Ver Tarjeta</span>
                    </button>
                  </div>
                </div>

                <div class="mt-2.5 flex flex-col md:flex-row md:items-start md:justify-between gap-3">
                  <div class="space-y-2 flex-1 min-w-0">
                    <div class="flex items-center gap-1.5 text-xs text-slate-600">
                      <span class="material-symbols-outlined text-[16px] text-orange-600">engineering</span>
                      <span>Técnico: <strong class="text-slate-800">{{ t.tecnico_nombre || 'Sin Asignar' }}</strong></span>
                    </div>

                    <div
                      v-if="t.descripcion || t.proposito"
                      @click="abrirSmartHub(t)"
                      class="text-[11.5px] text-slate-700 whitespace-normal break-words leading-relaxed bg-slate-50/90 hover:bg-blue-50/40 px-2.5 py-2 rounded-lg border border-slate-200/80 cursor-pointer transition-colors"
                      title="Click para abrir la tarjeta global del ticket"
                    >
                      <span class="font-bold text-slate-900">Propósito:</span> {{ t.descripcion || t.proposito }}
                    </div>

                    <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
                      <span class="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1">
                        <span class="material-symbols-outlined text-[13px] text-amber-700">inventory_2</span>
                        <span>Materiales:</span>
                      </span>
                      <template v-if="(t.materiales || []).length > 0">
                        <span
                          v-for="(m, idx) in t.materiales"
                          :key="`${m.nombre}-${idx}`"
                          class="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-md border"
                          :class="esPendienteReprog(t) ? 'bg-rose-50/70 border-rose-200 text-slate-800' : 'bg-slate-50 border-slate-200 text-slate-800'"
                        >
                          <span>{{ m.nombre }}</span>
                          <strong class="font-mono text-[10.5px] px-1.5 py-0.2 rounded bg-white border border-slate-200/80 text-orange-700">
                            {{ m.cantidad }} {{ String(m.unidad || 'UND').toUpperCase() }}
                          </strong>
                        </span>
                      </template>
                      <span v-else class="text-[11px] text-slate-400 italic">Sin materiales especificados</span>
                    </div>
                  </div>

                  <div class="flex-shrink-0 pt-1 md:pt-0">
                    <span
                      v-if="esPendienteReprog(t)"
                      class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200"
                    >
                      <span class="material-symbols-outlined text-[15px]">report</span>
                      <span>Falta Reportada</span>
                    </span>
                    <span
                      v-else-if="t.es_retiro"
                      class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
                    >
                      <span class="material-symbols-outlined text-[15px] text-amber-600">assignment_return</span>
                      <span>Reingreso Pendiente</span>
                    </span>
                    <button
                      v-else-if="puedeReportarFalta(t)"
                      type="button"
                      @click="abrirReporteFalta(t)"
                      class="h-8 px-3 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
                      title="Reportar falta de material para solicitar reprogramación"
                    >
                      <span class="material-symbols-outlined text-[16px] text-rose-600">warning</span>
                      <span>Reportar falta de material</span>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </details>
        </div>
      </div>
    </div>

    <!-- Vista Trazabilidad Por Ticket -->
    <div v-else class="space-y-3">
      <div
        v-for="t in despachosFiltrados"
        :key="t.ticket_id"
        class="bg-white rounded-xl border p-3 sm:p-3.5 shadow-xs transition-all hover:border-blue-400 hover:shadow-md"
        :class="bordeIzquierdoTicket(t)"
      >
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-slate-100">
          <div class="flex items-center gap-1.5 sm:gap-2 flex-wrap min-w-0">
            <button
              type="button"
              @click="abrirSmartHub(t)"
              class="font-mono text-xs font-bold text-[#0B132B] hover:text-blue-700 hover:underline bg-blue-50/80 hover:bg-blue-100 px-2.5 py-0.5 rounded-md border border-blue-200 transition-colors cursor-pointer shrink-0"
              title="Abrir tarjeta global con toda la información del ticket"
            >
              #{{ t.codigo || t.ticket_id }}
            </button>

            <button
              type="button"
              @click.stop="copiarResumenTicket(t)"
              class="p-1.5 sm:p-1 rounded-md text-slate-400 hover:text-blue-700 hover:bg-blue-50 border border-slate-200/80 transition-colors cursor-pointer shrink-0"
              title="Copiar descripción y materiales"
            >
              <span class="material-symbols-outlined text-[14px]">content_copy</span>
            </button>

            <span
              @click="abrirSmartHub(t)"
              class="text-xs font-semibold text-slate-800 hover:text-blue-600 cursor-pointer transition-colors inline-flex items-center gap-1 shrink-0"
              :title="t.actividad_nombre"
            >
              <span class="material-symbols-outlined text-[14px] text-orange-600">assignment</span>
              <span>{{ t.actividad_nombre || 'Actividad Técnica' }}</span>
            </span>

            <span
              class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-bold border shrink-0"
              :class="obtenerBadgeEstado(t.estado).clases"
            >
              <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEstado(t.estado).punto"></span>
              {{ obtenerBadgeEstado(t.estado).etiqueta }}
            </span>

            <template v-if="t.cliente_nombre || t.entidad_nombre">
              <span class="text-slate-300 font-light select-none shrink-0">•</span>
              <span
                @click="abrirSmartHub(t)"
                class="text-xs font-bold text-slate-900 hover:text-blue-600 cursor-pointer truncate max-w-[280px]"
                :title="t.cliente_nombre || t.entidad_nombre"
              >
                {{ t.cliente_nombre || t.entidad_nombre }}
              </span>
            </template>

            <span
              v-if="formatearUbicacion(t)"
              class="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/60 shrink-0"
            >
              <span class="material-symbols-outlined text-[12px] text-slate-400">location_on</span>
              <span>{{ formatearUbicacion(t) }}</span>
            </span>

            <span
              v-if="t.es_retiro"
              class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 shrink-0"
            >
              RETIRO A BODEGA
            </span>
          </div>

          <div class="flex items-center justify-between sm:justify-end gap-2 shrink-0">
            <span class="inline-flex items-center gap-1 text-[11px] text-slate-500 font-mono">
              <span class="material-symbols-outlined text-[14px]">schedule</span>
              <span>{{ t.fecha_programada || 'Por agendar' }} {{ t.hora_programada || '' }}</span>
            </span>
            <button
              type="button"
              @click="abrirSmartHub(t)"
              class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold text-white bg-blue-600 hover:bg-blue-700 active:scale-95 shadow-xs transition-all cursor-pointer whitespace-nowrap"
              title="Abrir Tarjeta Global del Ticket"
            >
              <span class="material-symbols-outlined text-[13px]">open_in_new</span>
              <span>Ver Tarjeta</span>
            </button>
          </div>
        </div>

        <div class="mt-2.5 flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div class="space-y-2 flex-1 min-w-0">
            <div class="flex items-center gap-1.5 text-xs text-slate-600">
              <span class="material-symbols-outlined text-[16px] text-orange-600">engineering</span>
              <span>Técnico: <strong class="text-slate-800">{{ t.tecnico_nombre || 'Sin Asignar' }}</strong></span>
            </div>

            <div
              v-if="t.descripcion || t.proposito"
              @click="abrirSmartHub(t)"
              class="text-[11.5px] text-slate-700 whitespace-normal break-words leading-relaxed bg-slate-50/90 hover:bg-blue-50/40 px-2.5 py-2 rounded-lg border border-slate-200/80 cursor-pointer transition-colors"
              title="Click para abrir la tarjeta global del ticket"
            >
              <span class="font-bold text-slate-900">Propósito:</span> {{ t.descripcion || t.proposito }}
            </div>

            <div class="flex items-center gap-1.5 flex-wrap pt-0.5">
              <span class="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1">
                <span class="material-symbols-outlined text-[13px] text-amber-700">inventory_2</span>
                <span>Materiales:</span>
              </span>
              <template v-if="(t.materiales || []).length > 0">
                <span
                  v-for="(m, idx) in t.materiales"
                  :key="`${m.nombre}-${idx}`"
                  class="inline-flex items-center gap-1.5 text-[11px] font-medium px-2 py-0.5 rounded-md border"
                  :class="esPendienteReprog(t) ? 'bg-rose-50/70 border-rose-200 text-slate-800' : 'bg-slate-50 border-slate-200 text-slate-800'"
                >
                  <span>{{ m.nombre }}</span>
                  <strong class="font-mono text-[10.5px] px-1.5 py-0.2 rounded bg-white border border-slate-200/80 text-orange-700">
                    {{ m.cantidad }} {{ String(m.unidad || 'UND').toUpperCase() }}
                  </strong>
                </span>
              </template>
              <span v-else class="text-[11px] text-slate-400 italic">Sin materiales especificados</span>
            </div>
          </div>

          <div class="flex-shrink-0 pt-1 md:pt-0">
            <span
              v-if="esPendienteReprog(t)"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-rose-50 text-rose-800 border border-rose-200"
            >
              <span class="material-symbols-outlined text-[15px]">report</span>
              <span>Falta Reportada</span>
            </span>
            <span
              v-else-if="t.es_retiro"
              class="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl text-xs font-semibold bg-amber-50 text-amber-800 border border-amber-200"
            >
              <span class="material-symbols-outlined text-[15px] text-amber-600">assignment_return</span>
              <span>Reingreso Pendiente</span>
            </span>
            <button
              v-else-if="puedeReportarFalta(t)"
              type="button"
              @click="abrirReporteFalta(t)"
              class="h-8 px-3 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1 transition-all active:scale-95 cursor-pointer"
              title="Reportar falta de material para solicitar reprogramación"
            >
              <span class="material-symbols-outlined text-[16px] text-rose-600">warning</span>
              <span>Reportar falta de material</span>
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- 6. MODAL TELEOPS BOUTIQUE: REPORTAR FALTA DE MATERIAL -->
    <Teleport to="#modal-portal">
      <div
        v-if="ticketParaReporte"
        class="fixed inset-0 z-[9500] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
        @click.self="cerrarReporteFalta"
      >
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-[95vw] max-w-lg overflow-hidden flex flex-col">
          <!-- Cabecera Oscura TeleOps Boutique -->
          <div class="bg-slate-900 text-white px-4 py-3 border-b border-slate-800 flex items-center justify-between gap-2">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-lg bg-white/10 text-orange-400 border border-white/10 flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[19px]">warning</span>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="font-bold text-white text-sm leading-tight">Reportar Falta de Material</h3>
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-600 text-white">Alerta Crítica</span>
                </div>
                <p class="text-[11px] text-slate-400 font-mono truncate mt-0.5">
                  #{{ ticketParaReporte.codigo || ticketParaReporte.ticket_id }} · {{ ticketParaReporte.cliente_nombre || ticketParaReporte.actividad_nombre || 'Orden de Trabajo' }}
                </p>
              </div>
            </div>
            <button
              type="button"
              @click="cerrarReporteFalta"
              class="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:w-8 sm:h-8 rounded-lg text-slate-400 hover:text-white hover:bg-white/10 flex items-center justify-center transition-colors cursor-pointer shrink-0"
              title="Cerrar ventana"
            >
              <span class="material-symbols-outlined text-[18px]">close</span>
            </button>
          </div>

          <div class="p-4 space-y-3 bg-slate-50/50 max-h-[70vh] overflow-y-auto">
            <div class="bg-rose-50 border border-rose-200 rounded-xl px-3 py-2 text-[11px] text-rose-900 flex items-center gap-2">
              <span class="material-symbols-outlined text-[16px] text-rose-600 shrink-0">info</span>
              <span>
                El ticket pasará a <strong>{{ formatearEstadoLegible('PENDIENTE_REPROGRAMACION') }}</strong> y notificará In-App al instante.
              </span>
            </div>

            <div class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-white border border-slate-200 text-xs">
              <span class="inline-flex items-center gap-1.5 text-slate-500">
                <span class="material-symbols-outlined text-[15px] text-orange-600">engineering</span>
                <span>Técnico:</span>
              </span>
              <span class="font-bold text-slate-900 truncate">{{ ticketParaReporte.tecnico_nombre || 'Sin asignar' }}</span>
            </div>

            <div class="space-y-1.5">
              <div class="flex items-center justify-between text-xs">
                <span class="font-bold text-slate-700">Materiales con faltante de stock <span class="text-rose-500">*</span></span>
                <button
                  v-if="(ticketParaReporte.materiales || []).length > 0"
                  type="button"
                  @click="toggleTodosMaterialesFalta"
                  class="text-[11px] font-semibold text-orange-700 hover:text-orange-800 hover:underline cursor-pointer"
                >
                  Marcar / desmarcar todos
                </button>
              </div>
              <div class="space-y-1.5 max-h-36 overflow-y-auto bg-white p-2 rounded-xl border border-slate-200">
                <template v-if="(ticketParaReporte.materiales || []).length > 0">
                  <label
                    v-for="(m, idx) in ticketParaReporte.materiales"
                    :key="`${m.nombre}-${idx}`"
                    class="flex items-center justify-between gap-2 p-2 rounded-lg border border-slate-200/90 bg-white hover:bg-rose-50/40 hover:border-rose-200 cursor-pointer transition-all select-none"
                  >
                    <div class="flex items-center gap-2.5 min-w-0">
                      <input
                        type="checkbox"
                        v-model="materialesFaltantesSeleccionados"
                        :value="`${m.nombre} (${m.cantidad} ${m.unidad || 'UND'})`"
                        class="accent-rose-600 rounded cursor-pointer w-4 h-4"
                      />
                      <span class="text-xs text-slate-800 font-medium truncate">{{ m.nombre }}</span>
                    </div>
                    <span class="font-mono font-bold text-orange-700 text-xs shrink-0">
                      {{ m.cantidad }} {{ m.unidad || 'UND' }}
                    </span>
                  </label>
                </template>
                <div v-else class="p-2 text-center text-xs text-slate-400 italic">
                  No hay materiales registrados en el ticket.
                </div>
              </div>
            </div>

            <div class="space-y-1.5">
              <label class="block text-xs font-bold text-slate-700">Motivo rápido o detalle adicional:</label>
              <div class="flex items-center gap-1.5 flex-wrap">
                <button
                  type="button"
                  @click="aplicarMotivoRapidoFalta('Sin stock disponible en bodega')"
                  class="px-2 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-800 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
                >
                  Sin stock en bodega
                </button>
                <button
                  type="button"
                  @click="aplicarMotivoRapidoFalta('Pedido pendiente por proveedor')"
                  class="px-2 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-800 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
                >
                  Proveedor demorado
                </button>
                <button
                  type="button"
                  @click="aplicarMotivoRapidoFalta('Equipo o insumo averiado en revisión')"
                  class="px-2 py-1 rounded-lg text-[11px] font-medium bg-white hover:bg-rose-50 text-slate-700 hover:text-rose-800 border border-slate-200 hover:border-rose-200 transition-colors cursor-pointer"
                >
                  Equipo averiado
                </button>
              </div>
              <textarea
                v-model="motivoFalta"
                rows="2"
                placeholder="Detalles adicionales, fecha estimada de reposición o alternativa..."
                class="w-full text-xs p-2.5 rounded-xl bg-white border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 outline-none resize-none"
              ></textarea>
            </div>

            <div
              v-if="errorReporteFalta"
              class="rounded-xl bg-amber-50 border border-amber-300 px-3 py-2 text-xs font-medium text-amber-900 flex items-center gap-1.5"
            >
              <span class="material-symbols-outlined text-[16px] text-amber-600 shrink-0">error</span>
              <span>{{ errorReporteFalta }}</span>
            </div>
          </div>

          <div class="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              @click="cerrarReporteFalta"
              class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 border border-slate-200 transition-colors cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              @click="confirmarReporteFalta"
              :disabled="enviandoFalta"
              class="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5 transition-all cursor-pointer active:scale-95 disabled:opacity-70"
            >
              <span class="material-symbols-outlined text-[16px]">{{ enviandoFalta ? 'progress_activity' : 'send' }}</span>
              <span>{{ enviandoFalta ? 'Enviando...' : 'Confirmar y Reportar' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 7. MODAL TELEOPS BOUTIQUE: DESTINATARIOS ALERTA -->
    <Teleport to="#modal-portal">
      <div
        v-if="mostrarModalDestinatarios"
        class="fixed inset-0 z-[9500] bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 animate-fadeIn"
        @click.self="mostrarModalDestinatarios = false"
      >
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl w-[95vw] max-w-xl overflow-hidden flex flex-col">
          <!-- Topbar Oscuro TeleOps Boutique -->
          <div class="bg-slate-900 text-white flex items-center justify-between px-4 py-3 border-b border-slate-800">
            <div class="flex items-center gap-2.5 min-w-0">
              <div class="w-8 h-8 rounded-lg bg-white/10 text-[#FF5E14] border border-white/10 flex items-center justify-center shrink-0">
                <span class="material-symbols-outlined text-[19px]">notifications_active</span>
              </div>
              <div class="min-w-0">
                <div class="flex items-center gap-2 flex-wrap">
                  <h3 class="text-sm font-bold text-white leading-tight truncate">Destinatarios de Alerta In-App</h3>
                  <span class="px-1.5 py-0.5 rounded text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                    Bodega
                  </span>
                </div>
                <p class="text-[11px] font-mono text-slate-400 leading-tight truncate mt-0.5">
                  Config_Notificaciones · Falta de Material
                </p>
              </div>
            </div>
            <button
              type="button"
              @click="mostrarModalDestinatarios = false"
              class="min-h-[44px] min-w-[44px] sm:min-h-0 sm:min-w-0 sm:w-8 sm:h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer shrink-0"
              title="Cerrar"
            >
              <span class="material-symbols-outlined text-[19px]">close</span>
            </button>
          </div>

          <!-- Body -->
          <div class="p-4 flex flex-col gap-3 bg-slate-50/50 max-h-[70vh] overflow-y-auto">
            <label class="flex items-center justify-between p-3 rounded-xl bg-orange-50 border border-orange-200 cursor-pointer shadow-2xs">
              <div class="flex items-center gap-2.5 min-w-0">
                <span class="material-symbols-outlined text-[18px] text-orange-600 shrink-0">notifications_active</span>
                <div class="min-w-0">
                  <span class="text-xs font-bold text-orange-950 block">Notificación In-App y Navegador Activa</span>
                  <span class="text-[10.5px] text-orange-900 block">Alerta al instante cuando Bodega reporte faltantes de stock</span>
                </div>
              </div>
              <input
                v-model="alertasFaltaActivas"
                type="checkbox"
                :disabled="!authStore.can('admin')"
                class="w-4 h-4 accent-orange-600 cursor-pointer shrink-0"
              />
            </label>

            <div>
              <div class="text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Roles Destinatarios con Permiso
              </div>
              <div class="grid grid-cols-1 sm:grid-cols-2 gap-1.5 max-h-60 overflow-y-auto pr-1">
                <label
                  v-for="r in ROLES_NOTIF_DISPONIBLES"
                  :key="r.id"
                  class="flex items-start gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors text-left"
                >
                  <input
                    type="checkbox"
                    :value="r.id"
                    v-model="rolesSeleccionadosModal"
                    :disabled="!authStore.can('admin')"
                    class="mt-0.5 w-4 h-4 rounded accent-orange-600"
                  />
                  <div class="text-xs">
                    <div class="font-bold text-slate-800">
                      {{ r.label }} <span class="font-mono text-[10px] text-slate-400">({{ r.id }})</span>
                    </div>
                    <div class="text-[11px] text-slate-500">{{ r.desc }}</div>
                  </div>
                </label>
              </div>
            </div>

            <div
              v-if="errorConfigModal"
              class="p-2 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 text-xs font-medium"
            >
              {{ errorConfigModal }}
            </div>

            <p
              v-if="!authStore.can('admin')"
              class="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5"
            >
              Solo el rol Administrador puede modificar esta configuración.
            </p>
          </div>

          <!-- Footer -->
          <div class="px-4 py-3 bg-white border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              @click="mostrarModalDestinatarios = false"
              class="inline-flex items-center justify-center px-3 py-2 rounded-xl text-xs font-semibold text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 transition-all cursor-pointer"
            >
              {{ authStore.can('admin') ? 'Cancelar' : 'Cerrar' }}
            </button>
            <button
              v-if="authStore.can('admin')"
              type="button"
              @click="guardarConfigAlertasBodega"
              :disabled="guardandoConfig"
              class="bg-[#FF5E14] hover:bg-[#e05210] text-white text-xs font-bold px-4 py-2 rounded-xl inline-flex items-center gap-1.5 shadow-xs transition-all active:scale-95 cursor-pointer disabled:opacity-70"
            >
              <span class="material-symbols-outlined text-[15px]">save</span>
              <span>{{ guardandoConfig ? 'Guardando...' : 'Guardar Configuración' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Teleport>

    <!-- 8. SMARTHUB MODAL -->
    <SmartHubModal
      :visible="modalSmartHubVisible"
      :ticket="ticketSmartHub"
      @close="modalSmartHubVisible = false"
      @actualizado="cargarDespachos"
    />
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import { formatearEstadoLegible, obtenerBadgeEstado } from '@/utils/ticketDisplay'
import SmartHubModal from '@/components/modals/SmartHubModal.vue'
import type { Ticket } from '@/types'

interface MaterialItem {
  id?: string
  nombre: string
  cantidad: number
  unidad: string
  familia?: string
  es_retiro?: boolean
}

interface PickingItem {
  nombre: string
  unidad: string
  cantidad: number
  familia?: string
}

interface DespachoItem {
  ticket_id: string
  codigo: string
  estado: string
  es_retiro?: boolean
  entidad_id?: string
  entidad_nombre?: string
  cliente_nombre?: string
  tipo_entidad?: string
  tipo_ticket?: string
  prioridad?: string
  zona?: string
  municipio?: string
  fecha_creacion?: string
  actividad_nombre?: string
  descripcion?: string
  proposito?: string
  fecha_programada?: string
  hora_programada?: string
  tecnico_id?: string
  tecnico_nombre?: string
  cuadrilla?: string
  materiales?: MaterialItem[]
}

const LS_GROUP_KEY = 'teleops_bodega_group_mode'
const LS_ALERTAS_KEY = 'teleops_bodega_alertas_inapp'

const ROLES_NOTIF_DISPONIBLES = [
  { id: 'PROGRAMACION', label: 'Programación & Logística', desc: 'Reagenda la orden afectada' },
  { id: 'ADMIN', label: 'Administración (ADMIN)', desc: 'Supervisión global del sistema' },
  { id: 'JEFE_SOPORTE', label: 'Jefe de Soporte', desc: 'Supervisión de órdenes de clientes/escuelas' },
  { id: 'JEFE_NOC', label: 'Jefe NOC', desc: 'Supervisión de infraestructura y nodos' },
  { id: 'SOPORTE', label: 'Soporte 1ª Línea', desc: 'Atención y contacto con clientes' },
  { id: 'NOC', label: 'Ingeniería NOC', desc: 'Monitoreo de red y torres' },
  { id: 'BODEGA', label: 'Bodega (Copia)', desc: 'Confirmación de alerta emitida' },
]

function leerAgrupacionInicial(): 'tecnico' | 'ticket' {
  try {
    const val = localStorage.getItem(LS_GROUP_KEY)
    return val === 'ticket' ? 'ticket' : 'tecnico'
  } catch {
    return 'tecnico'
  }
}

function leerAlertasInicial(): boolean {
  try {
    const val = localStorage.getItem(LS_ALERTAS_KEY)
    return val === null ? true : val === 'true'
  } catch {
    return true
  }
}

const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()

const cargando = ref(false)
const errorCarga = ref('')
const modoFecha = ref<'cola' | 'hoy' | 'manana' | 'rango' | 'historial'>('cola')
const fechaInicio = ref('')
const fechaFin = ref('')
const agrupacion = ref<'tecnico' | 'ticket'>(leerAgrupacionInicial())
const busqueda = ref('')
const estadoChip = ref<'todos' | 'programado' | 'falta' | 'retiros'>('todos')
const pickingAbierto = ref(true)
const alertasDespacho = ref(leerAlertasInicial())

const kpis = ref({
  ticketsEnCola: 0,
  totalTickets: 0,
  cuadrillas: 0,
  totalTecnicos: 0,
  totalUnidades: 0,
  totalEquiposUnd: 0,
  cableadoMts: 0,
  totalMetrosCable: 0,
})

const totalEnColaServer = ref<number | null>(null)
const fechaFiltroInicio = ref('')
const fechaFiltroFin = ref('')
const despachos = ref<DespachoItem[]>([])
const consolidadoPicking = ref<PickingItem[]>([])

const ticketParaReporte = ref<DespachoItem | null>(null)
const motivoFalta = ref('')
const materialesFaltantesSeleccionados = ref<string[]>([])
const errorReporteFalta = ref('')
const enviandoFalta = ref(false)

const mostrarModalDestinatarios = ref(false)
const alertasFaltaActivas = ref(true)
const rolesAlertaBodega = ref('ADMIN,PROGRAMACION,JEFE_SOPORTE,JEFE_NOC')
const rolesSeleccionadosModal = ref<string[]>(['ADMIN', 'PROGRAMACION', 'JEFE_SOPORTE', 'JEFE_NOC'])
const errorConfigModal = ref('')
const guardandoConfig = ref(false)

const modalSmartHubVisible = ref(false)
const ticketSmartHub = ref<Ticket | null>(null)

function emitToast(mensaje: string) {
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje } }))
}

function toggleAlertasInApp(checked: boolean) {
  alertasDespacho.value = checked
  try {
    localStorage.setItem(LS_ALERTAS_KEY, String(checked))
  } catch {}
  emitToast(checked ? 'Alertas In-App de bodega activadas.' : 'Alertas In-App de bodega silenciadas.')
}

function esUnidadMetros(unidad?: string): boolean {
  const u = String(unidad || '').toUpperCase().trim()
  return u === 'MTS' || u === 'METROS' || u === 'MT' || u === 'M'
}

function esItemVirtualRetiro(m: MaterialItem): boolean {
  return !!(
    m &&
    (m.es_retiro ||
      String(m.id || '').toUpperCase() === 'RETIRO-BODEGA' ||
      String(m.unidad || '').toUpperCase() === 'RETIRO')
  )
}

function esPendienteReprog(t: DespachoItem): boolean {
  return String(t.estado || '').trim().toUpperCase() === 'PENDIENTE_REPROGRAMACION'
}

function puedeReportarFalta(t: DespachoItem): boolean {
  const est = String(t.estado || '').trim().toUpperCase()
  return ['PROGRAMADO', 'PENDIENTE', 'CREADO'].includes(est)
}

function bordeIzquierdoTicket(t: DespachoItem): string {
  const est = String(t.estado || '').trim().toUpperCase()
  if (est === 'PENDIENTE_REPROGRAMACION') return 'border-l-4 border-l-rose-500 border-slate-200'
  if (est === 'AUDITAR') return 'border-l-4 border-l-purple-500 border-slate-200'
  if (t.es_retiro) return 'border-l-4 border-l-amber-500 border-slate-200'
  return 'border-l-4 border-l-indigo-500 border-slate-200'
}

function formatearUbicacion(t: DespachoItem): string {
  return [t.municipio || '', t.zona ? `Zona ${t.zona}` : ''].filter(Boolean).join(' • ')
}

const kpiTicketsValor = computed(() => {
  if (modoFecha.value === 'cola') {
    return kpis.value.ticketsEnCola ?? totalEnColaServer.value ?? despachos.value.length
  }
  return kpis.value.totalTickets ?? despachos.value.length
})

const kpiCuadrillasValor = computed(() => kpis.value.cuadrillas ?? kpis.value.totalTecnicos ?? 0)
const kpiUnidadesValor = computed(() => kpis.value.totalUnidades ?? kpis.value.totalEquiposUnd ?? 0)
const kpiCableadoValor = computed(() => kpis.value.cableadoMts ?? kpis.value.totalMetrosCable ?? 0)

const totalEnColaBadge = computed(() => {
  if (typeof totalEnColaServer.value === 'number') return totalEnColaServer.value
  if (typeof kpis.value.ticketsEnCola === 'number' && kpis.value.ticketsEnCola > 0) return kpis.value.ticketsEnCola
  if (modoFecha.value === 'cola') return despachos.value.length
  return 0
})

const kpiLabels = computed(() => {
  if (modoFecha.value === 'cola') {
    return {
      ticketsTitulo: 'TICKETS EN COLA CON MATERIAL',
      ticketsSubtitulo: 'Todas las órdenes activas',
      cuadrillasTitulo: 'CUADRILLAS CON ASIGNACIÓN',
      cuadrillasSubtitulo: 'Técnicos involucrados',
      unidadesTitulo: 'TOTAL UNIDADES DEMANDADAS',
      unidadesSubtitulo: 'Unidades en requerimiento',
    }
  }
  if (modoFecha.value === 'hoy') {
    return {
      ticketsTitulo: 'TICKETS PARA HOY',
      ticketsSubtitulo: fechaFiltroInicio.value || 'Hoy',
      cuadrillasTitulo: 'TÉCNICOS CON DESPACHO',
      cuadrillasSubtitulo: 'Cuadrillas hoy',
      unidadesTitulo: 'TOTAL UNIDADES MATERIAL',
      unidadesSubtitulo: 'Unidades requeridas',
    }
  }
  if (modoFecha.value === 'manana') {
    return {
      ticketsTitulo: 'TICKETS PROGRAMADOS MAÑANA',
      ticketsSubtitulo: fechaFiltroInicio.value || 'Mañana (D+1)',
      cuadrillasTitulo: 'TÉCNICOS CON DESPACHO',
      cuadrillasSubtitulo: 'Cuadrillas asignadas',
      unidadesTitulo: 'TOTAL UNIDADES MATERIAL',
      unidadesSubtitulo: 'Unidades requeridas',
    }
  }
  return {
    ticketsTitulo: 'TICKETS EN PERIODO',
    ticketsSubtitulo: fechaFiltroInicio.value
      ? `${fechaFiltroInicio.value} al ${fechaFiltroFin.value || 'Hoy'}`
      : 'Historial cerrado',
    cuadrillasTitulo: 'CUADRILLAS EN RANGO',
    cuadrillasSubtitulo: 'Cuadrillas registradas',
    unidadesTitulo: 'TOTAL UNIDADES HISTÓRICAS',
    unidadesSubtitulo: 'Despachadas / consumidas',
  }
})

const despachosPorTexto = computed(() => {
  const q = busqueda.value.toLowerCase().trim()
  if (!q) return despachos.value
  return despachos.value.filter(d => {
    const tec = String(d.tecnico_nombre || '').toLowerCase()
    const id = String(d.codigo || d.ticket_id || '').toLowerCase()
    const cli = String(d.cliente_nombre || d.entidad_nombre || '').toLowerCase()
    const act = String(d.actividad_nombre || '').toLowerCase()
    const mats = (d.materiales || []).map(m => String(m.nombre || '').toLowerCase()).join(' ')
    return tec.includes(q) || id.includes(q) || cli.includes(q) || act.includes(q) || mats.includes(q)
  })
})

const contadoresChips = computed(() => {
  const base = despachosPorTexto.value
  return {
    todos: base.length,
    programado: base.filter(d => String(d.estado || '').toUpperCase() === 'PROGRAMADO').length,
    falta: base.filter(d => String(d.estado || '').toUpperCase() === 'PENDIENTE_REPROGRAMACION').length,
    retiros: base.filter(d => !!d.es_retiro).length,
  }
})

const despachosFiltrados = computed(() => {
  return despachosPorTexto.value.filter(d => {
    const estU = String(d.estado || '').toUpperCase()
    if (estadoChip.value === 'programado') return estU === 'PROGRAMADO'
    if (estadoChip.value === 'falta') return estU === 'PENDIENTE_REPROGRAMACION'
    if (estadoChip.value === 'retiros') return !!d.es_retiro
    return true
  })
})

function calcularConsolidadoDeLista(lista: DespachoItem[]): PickingItem[] {
  const mapa = new Map<string, PickingItem>()
  for (const d of lista) {
    for (const m of d.materiales || []) {
      if (esItemVirtualRetiro(m)) continue
      const nom = String(m.nombre || 'Material').replace(/\s+/g, ' ').trim()
      const und = String(m.unidad || 'UND').toUpperCase().trim()
      const cant = Number(m.cantidad) || 0
      const key = `${nom.toUpperCase()}||${und}`
      const prev = mapa.get(key)
      if (prev) {
        prev.cantidad += cant
      } else {
        mapa.set(key, {
          nombre: String(m.nombre || nom),
          unidad: und,
          cantidad: cant,
          familia: m.familia,
        })
      }
    }
  }
  return Array.from(mapa.values()).sort((a, b) => b.cantidad - a.cantidad || a.nombre.localeCompare(b.nombre))
}

const pickingChips = computed<PickingItem[]>(() => {
  const sinFiltrosLocales = !busqueda.value.trim() && estadoChip.value === 'todos'
  if (sinFiltrosLocales && consolidadoPicking.value.length > 0) {
    return consolidadoPicking.value
  }
  return calcularConsolidadoDeLista(despachosFiltrados.value)
})

const emptyState = computed(() => {
  if (modoFecha.value === 'manana') {
    return {
      titulo: 'No hay despachos programados para mañana (D+1)',
      subtitulo: 'Actualmente no hay órdenes agendadas para mañana con retiro de materiales. Puedes consultar las órdenes activas en espera.',
    }
  }
  if (modoFecha.value === 'hoy') {
    return {
      titulo: 'No hay despachos programados para hoy',
      subtitulo: 'No se registran visitas de hoy con requerimiento de material.',
    }
  }
  if (modoFecha.value === 'cola') {
    return {
      titulo: 'No hay órdenes en espera con materiales',
      subtitulo: 'Todas las solicitudes de material han sido atendidas o programadas.',
    }
  }
  return {
    titulo: 'No hay despachos de material registrados para esta fecha',
    subtitulo: 'Verifica el filtro de fechas o comprueba que los tickets tengan materiales solicitados.',
  }
})

const gruposPorTecnico = computed(() => {
  const grupos: Record<
    string,
    {
      tecnico_nombre: string
      tecnico_id: string
      tickets: DespachoItem[]
      retirosCount: number
      materialesMap: Record<string, { nombre: string; unidad: string; cantidad: number }>
      totalEquiposUnd: number
      totalMetrosCable: number
    }
  > = {}

  despachosFiltrados.value.forEach(d => {
    const k = d.tecnico_nombre || 'Sin Asignar'
    if (!grupos[k]) {
      grupos[k] = {
        tecnico_nombre: k,
        tecnico_id: d.tecnico_id || '',
        tickets: [],
        retirosCount: 0,
        materialesMap: {},
        totalEquiposUnd: 0,
        totalMetrosCable: 0,
      }
    }
    grupos[k].tickets.push(d)
    if (d.es_retiro) grupos[k].retirosCount++

    ;(d.materiales || []).forEach(m => {
      if (esItemVirtualRetiro(m)) return
      const nom = m.nombre || 'Material'
      const und = String(m.unidad || 'UND').toUpperCase().trim()
      const cant = Number(m.cantidad) || 0
      const mk = `${nom.toLowerCase()}||${und}`
      if (!grupos[k].materialesMap[mk]) {
        grupos[k].materialesMap[mk] = { nombre: nom, unidad: und, cantidad: 0 }
      }
      grupos[k].materialesMap[mk].cantidad += cant
      if (esUnidadMetros(und)) {
        grupos[k].totalMetrosCable += cant
      } else {
        grupos[k].totalEquiposUnd += cant
      }
    })
  })

  return Object.values(grupos)
    .sort((a, b) => a.tecnico_nombre.localeCompare(b.tecnico_nombre))
    .map(g => ({
      ...g,
      materialesConsolidados: Object.values(g.materialesMap).sort((a, b) => b.cantidad - a.cantidad),
    }))
})

function cambiarAgrupacion(modo: 'tecnico' | 'ticket') {
  agrupacion.value = modo
  try {
    localStorage.setItem(LS_GROUP_KEY, modo)
  } catch {}
}

function cambiarModoFecha(modo: 'cola' | 'hoy' | 'manana' | 'rango' | 'historial') {
  modoFecha.value = modo
  if (modo !== 'rango' && modo !== 'historial') {
    fechaInicio.value = ''
    fechaFin.value = ''
  }
  despachos.value = []
  consolidadoPicking.value = []
  cargarDespachos()
}

function aplicarRangoFechas() {
  if (!fechaInicio.value || !fechaFin.value) return
  if (fechaInicio.value > fechaFin.value) {
    emitToast('La fecha inicial no puede ser mayor a la fecha final.')
    return
  }
  modoFecha.value = 'rango'
  cargarDespachos()
}

function limpiarRangoFechas() {
  fechaInicio.value = ''
  fechaFin.value = ''
  modoFecha.value = 'historial'
  cargarDespachos()
}

async function copiarTextoPortapapeles(texto: string, mensajeExito: string) {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(texto)
    } else {
      const ta = document.createElement('textarea')
      ta.value = texto
      ta.style.position = 'fixed'
      ta.style.opacity = '0'
      document.body.appendChild(ta)
      ta.select()
      document.execCommand('copy')
      document.body.removeChild(ta)
    }
    emitToast(mensajeExito)
  } catch {
    emitToast('No se pudo copiar al portapapeles.')
  }
}

function copiarPicking(tecnicoFiltro?: string) {
  const base = tecnicoFiltro
    ? despachosFiltrados.value.filter(d => (d.tecnico_nombre || 'Sin Asignar') === tecnicoFiltro)
    : despachosFiltrados.value

  const lista =
    !tecnicoFiltro && !busqueda.value.trim() && estadoChip.value === 'todos' && consolidadoPicking.value.length > 0
      ? consolidadoPicking.value
      : calcularConsolidadoDeLista(base)

  if (!lista.length) {
    emitToast('No hay materiales en la vista actual para copiar.')
    return
  }

  const titulo = tecnicoFiltro
    ? `PICKING BODEGA - ${tecnicoFiltro}`
    : `PICKING BODEGA (${modoFecha.value.toUpperCase()})`
  const texto = [titulo, ...lista.map(m => `- ${m.nombre}: ${m.cantidad} ${m.unidad}`)].join('\n')
  copiarTextoPortapapeles(
    texto,
    tecnicoFiltro ? `Picking de ${tecnicoFiltro} copiado (${lista.length} SKUs).` : `Lista de picking copiada (${lista.length} SKUs).`
  )
}

function copiarResumenTicket(t: DespachoItem) {
  const mats = (t.materiales || [])
    .map(m =>
      esItemVirtualRetiro(m)
        ? '- RETIRO EN SITIO (Reingreso a Bodega)'
        : `- ${m.nombre}: ${m.cantidad} ${String(m.unidad || 'UND').toUpperCase()}`
    )
    .join('\n')
  const texto = [
    `Ticket #${t.codigo || t.ticket_id}`,
    `Actividad: ${t.actividad_nombre || '—'}`,
    t.cliente_nombre ? `Entidad: ${t.cliente_nombre}` : '',
    `Técnico: ${t.tecnico_nombre || 'Sin Asignar'}`,
    t.fecha_programada ? `Agenda: ${t.fecha_programada} ${t.hora_programada || ''}`.trim() : '',
    mats ? `Materiales:\n${mats}` : '',
  ]
    .filter(Boolean)
    .join('\n')
  copiarTextoPortapapeles(texto, `Resumen de #${t.codigo || t.ticket_id} copiado.`)
}

function abrirSmartHub(t: DespachoItem) {
  const rawTipo = String(t.tipo_entidad || t.tipo_ticket || '').toUpperCase()
  const tipoServicio: Ticket['tipo_servicio'] = rawTipo.includes('ESCUELA')
    ? 'ESCUELA'
    : rawTipo.includes('INFRA')
      ? 'INFRA'
      : rawTipo.includes('INTERNO')
        ? 'INTERNO'
        : 'CLIENTE'

  ticketSmartHub.value = {
    ticket_id: t.ticket_id,
    numero_ticket: t.codigo || t.ticket_id,
    cliente_id: t.entidad_id,
    cliente_nombre: t.cliente_nombre || t.entidad_nombre || 'ENTIDAD',
    tipo_servicio: tipoServicio,
    actividad: t.actividad_nombre || 'Actividad Técnica',
    estado: (t.estado || 'Programado') as Ticket['estado'],
    prioridad: (t.prioridad || 'Media') as Ticket['prioridad'],
    zona: t.zona || '',
    tecnico_id: t.tecnico_id,
    tecnico_nombre: t.tecnico_nombre,
    fecha_creacion: t.fecha_creacion || '',
    fecha_programada: t.fecha_programada,
    hora_programada: t.hora_programada,
    puntos: 0,
    observacion: t.descripcion || t.proposito || '',
  }
  modalSmartHubVisible.value = true
}

function aplicarPayloadBodega(data: any) {
  despachos.value = data.despachos || []
  consolidadoPicking.value = data.consolidadoPicking || []
  kpis.value = {
    ticketsEnCola: data.kpis?.ticketsEnCola ?? data.total_en_cola ?? (data.despachos || []).length,
    totalTickets: data.kpis?.totalTickets ?? data.total_despachos ?? (data.despachos || []).length,
    cuadrillas: data.kpis?.cuadrillas ?? data.kpis?.totalTecnicos ?? data.total_tecnicos ?? 0,
    totalTecnicos: data.kpis?.totalTecnicos ?? data.kpis?.cuadrillas ?? 0,
    totalUnidades: data.kpis?.totalUnidades ?? data.kpis?.totalEquiposUnd ?? data.total_unidades ?? 0,
    totalEquiposUnd: data.kpis?.totalEquiposUnd ?? data.kpis?.totalUnidades ?? 0,
    cableadoMts: data.kpis?.cableadoMts ?? data.kpis?.totalMetrosCable ?? data.total_metros ?? 0,
    totalMetrosCable: data.kpis?.totalMetrosCable ?? data.kpis?.cableadoMts ?? 0,
  }
  if (typeof data.total_en_cola === 'number') {
    totalEnColaServer.value = data.total_en_cola
  } else if (typeof data.kpis?.ticketsEnCola === 'number') {
    totalEnColaServer.value = data.kpis.ticketsEnCola
  }
  fechaFiltroInicio.value = data.fecha_filtro_inicio || ''
  fechaFiltroFin.value = data.fecha_filtro_fin || ''
}

let seqCarga = 0
async function cargarDespachos() {
  const reqSeq = ++seqCarga
  errorCarga.value = ''

  if (modoFecha.value === 'cola') {
    const swr = teleopsStore.getDomain<any>('bodega')
    if (swr?.exito && Array.isArray(swr.despachos) && despachos.value.length === 0) {
      aplicarPayloadBodega(swr)
    }
  }

  cargando.value = despachos.value.length === 0
  try {
    const data = await api.getBodegaDespachos({
      modo: modoFecha.value,
      fechaInicio: fechaInicio.value || undefined,
      fechaFin: fechaFin.value || undefined,
    })
    if (reqSeq !== seqCarga) return
    if (data?.exito || Array.isArray(data?.despachos)) {
      aplicarPayloadBodega(data)
      if (modoFecha.value === 'cola') teleopsStore.setDomain('bodega', data, true)
    } else {
      throw new Error(data?.error || 'Error al obtener despachos.')
    }
  } catch (err: any) {
    if (reqSeq !== seqCarga) return
    console.error('Error cargando bodega:', err)
    errorCarga.value = err?.message || 'Error consultando despachos de bodega.'
    if (despachos.value.length > 0) {
      emitToast(`Mostrando datos recientes (error al refrescar: ${errorCarga.value})`)
    }
  } finally {
    if (reqSeq === seqCarga) cargando.value = false
  }
}

function abrirReporteFalta(ticket: DespachoItem) {
  if (!puedeReportarFalta(ticket)) {
    emitToast('Solo se puede reportar falta de material en órdenes activas antes de Auditoría.')
    return
  }
  ticketParaReporte.value = ticket
  motivoFalta.value = ''
  materialesFaltantesSeleccionados.value = []
  errorReporteFalta.value = ''
}

function cerrarReporteFalta() {
  ticketParaReporte.value = null
  errorReporteFalta.value = ''
}

function toggleTodosMaterialesFalta() {
  const mats = ticketParaReporte.value?.materiales || []
  if (!mats.length) return
  const valores = mats.map(m => `${m.nombre} (${m.cantidad} ${m.unidad || 'UND'})`)
  const faltan = valores.some(v => !materialesFaltantesSeleccionados.value.includes(v))
  materialesFaltantesSeleccionados.value = faltan ? valores : []
}

function aplicarMotivoRapidoFalta(texto: string) {
  const actual = motivoFalta.value.trim()
  motivoFalta.value = actual ? (actual.includes(texto) ? actual : `${actual} · ${texto}`) : texto
}

async function confirmarReporteFalta() {
  if (!ticketParaReporte.value || enviandoFalta.value) return
  const texto = motivoFalta.value.trim()
  if (materialesFaltantesSeleccionados.value.length === 0 && !texto) {
    errorReporteFalta.value =
      'Por favor selecciona al menos un material faltante con su casilla o redacta la explicación en el campo de texto.'
    return
  }
  errorReporteFalta.value = ''

  let motivoFinal = ''
  if (materialesFaltantesSeleccionados.value.length > 0) {
    motivoFinal = 'Faltante de stock en: [' + materialesFaltantesSeleccionados.value.join(', ') + ']'
    if (texto) motivoFinal += ' | Detalle: ' + texto
  } else {
    motivoFinal = texto
  }

  const target = ticketParaReporte.value
  const prevEstado = target.estado
  target.estado = 'PENDIENTE_REPROGRAMACION'
  enviandoFalta.value = true

  try {
    const data = await teleopsStore.optimisticMutate({
      fn: async () => {
        return api.reportarFaltaMaterialBodega({
          ticketId: target.ticket_id,
          motivo: motivoFinal,
        })
      },
      domain: 'bodega',
      domainListField: 'despachos',
      domainPk: 'ticket_id',
      domainId: target.ticket_id,
      patch: { estado: 'PENDIENTE_REPROGRAMACION' },
      onRollback: () => {
        target.estado = prevEstado
      },
    })
    if (data?.exito || data?.ok) {
      teleopsStore.invalidateAfterMutation('bodega')
      emitToast(`Falta de material reportada. El ticket pasó a ${formatearEstadoLegible('PENDIENTE_REPROGRAMACION')}.`)
      ticketParaReporte.value = null
      materialesFaltantesSeleccionados.value = []
      await cargarDespachos()
    } else {
      throw new Error(data?.error || 'No fue posible registrar la falta de material.')
    }
  } catch (err: any) {
    target.estado = prevEstado
    errorReporteFalta.value = err?.message || 'Error al reportar falta de material.'
  } finally {
    enviandoFalta.value = false
  }
}

function sincronizarRolesDesdeTexto(texto: string) {
  const lista = String(texto || '')
    .split(',')
    .map(s => s.trim().toUpperCase())
    .filter(Boolean)
  rolesSeleccionadosModal.value = lista.length > 0 ? lista : ['PROGRAMACION', 'ADMIN', 'JEFE_SOPORTE', 'JEFE_NOC']
}

async function abrirModalDestinatarios() {
  errorConfigModal.value = ''
  sincronizarRolesDesdeTexto(rolesAlertaBodega.value)
  mostrarModalDestinatarios.value = true
  await cargarConfigAlertasBodega()
}

async function cargarConfigAlertasBodega() {
  try {
    const cfg = await api.getConfigAlertasBodega()
    if (cfg?.ok) {
      alertasFaltaActivas.value = !!cfg.alertasActivas
      rolesAlertaBodega.value = cfg.rolesDestino || 'ADMIN,PROGRAMACION,JEFE_SOPORTE,JEFE_NOC'
      sincronizarRolesDesdeTexto(rolesAlertaBodega.value)
    }
  } catch {}
}

async function guardarConfigAlertasBodega() {
  if (!authStore.can('admin') || guardandoConfig.value) return
  if (alertasFaltaActivas.value && rolesSeleccionadosModal.value.length === 0) {
    errorConfigModal.value = 'Selecciona al menos un rol destinatario.'
    return
  }
  errorConfigModal.value = ''
  guardandoConfig.value = true
  const rolesStr = rolesSeleccionadosModal.value.join(',')
  try {
    await api.guardarConfigAlertasBodega({
      alertasActivas: alertasFaltaActivas.value,
      rolesDestino: rolesStr,
    })
    rolesAlertaBodega.value = rolesStr
    mostrarModalDestinatarios.value = false
    emitToast('Roles destinatarios actualizados correctamente.')
  } catch (err: any) {
    errorConfigModal.value = err?.message || 'Error al guardar configuración.'
  } finally {
    guardandoConfig.value = false
  }
}

onMounted(() => {
  cargarDespachos()
  cargarConfigAlertasBodega()
})
</script>
