<template>
  <div class="space-y-6 select-none">
    <!-- 1. Header con Título y Acciones Rápidas -->
    <div class="flex flex-col md:flex-row md:items-center md:justify-between gap-4 pb-2 border-b border-slate-200/80">
      <div>
        <div class="flex items-center gap-2.5">
          <Package class="w-7 h-7 text-brand-orange" />
          <h1 class="text-xl sm:text-2xl font-bold text-slate-800 tracking-tight">Bodega & Despachos de Material</h1>
          <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold bg-orange-100 text-orange-800 border border-orange-200">
            Operaciones
          </span>
        </div>
        <p class="text-xs sm:text-sm text-slate-500 mt-1">
          Alistamiento, consolidado por cuadrilla y trazabilidad de materiales para servicios programados.
        </p>
      </div>

      <div class="flex items-center gap-2 flex-wrap">
        <!-- Toggle: Recibir alertas de despacho -->
        <label class="h-9 px-3 rounded-xl bg-white hover:bg-slate-50 border border-slate-200/90 flex items-center gap-2 cursor-pointer transition-all text-xs font-medium text-slate-700 shadow-2xs" title="Activar o desactivar la recepción de alertas diarias de despacho">
          <BellRing class="w-4 h-4 text-brand-orange" />
          <span>Recibir alertas de despacho</span>
          <input 
            type="checkbox" 
            v-model="alertasDespacho" 
            class="sr-only peer"
          />
          <div class="w-7 h-4 bg-slate-300 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-3 after:w-3 after:transition-all peer-checked:bg-brand-orange relative"></div>
        </label>

        <!-- Botón Destinatarios Alerta -->
        <button 
          type="button" 
          @click="mostrarModalDestinatarios = true"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
        >
          <ShieldAlert class="w-4 h-4 text-violet-600" />
          <span>Destinatarios Alerta</span>
        </button>

        <!-- Botón Refrescar -->
        <button 
          type="button" 
          @click="cargarDespachos"
          class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white hover:bg-slate-50 border border-slate-200 hover:border-slate-300 active:scale-95 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer"
        >
          <RotateCw class="w-4 h-4 text-emerald-600" />
          <span>Refrescar</span>
        </button>
      </div>
    </div>

    <!-- 2. Toolbar de Filtros y Agrupación -->
    <div class="bg-white rounded-2xl border border-slate-200/80 shadow-[0_4px_20px_-4px_rgba(15,23,42,0.04)] p-3 sm:p-4 space-y-3">
      <div class="flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <!-- Filtro Rápido de Modo / Fecha -->
        <div class="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60 overflow-x-auto">
          <button 
            type="button" 
            @click="cambiarModoFecha('cola')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer"
            :class="modoFecha === 'cola' ? 'bg-white text-brand-orange shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            En Cola
          </button>
          <button 
            type="button" 
            @click="cambiarModoFecha('hoy')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer"
            :class="modoFecha === 'hoy' ? 'bg-white text-brand-orange shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            Hoy
          </button>
          <button 
            type="button" 
            @click="cambiarModoFecha('manana')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer"
            :class="modoFecha === 'manana' ? 'bg-white text-brand-orange shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            Mañana (D+1)
          </button>
          <button 
            type="button" 
            @click="cambiarModoFecha('rango')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer"
            :class="modoFecha === 'rango' ? 'bg-white text-brand-orange shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            Rango Personalizado
          </button>
          <button 
            type="button" 
            @click="cambiarModoFecha('historial')"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all whitespace-nowrap cursor-pointer"
            :class="modoFecha === 'historial' ? 'bg-white text-brand-orange shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            Historial
          </button>
        </div>

        <!-- Inputs de Rango (solo visibles si modoFecha === 'rango') -->
        <div v-if="modoFecha === 'rango'" class="flex items-center gap-2 flex-wrap">
          <div class="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
            <span class="text-[11px] font-semibold text-slate-500">Desde:</span>
            <input type="date" v-model="fechaInicio" @change="cargarDespachos" class="bg-transparent text-xs text-slate-700 outline-none" />
          </div>
          <div class="flex items-center gap-1 bg-slate-50 border border-slate-200 rounded-xl px-2.5 py-1">
            <span class="text-[11px] font-semibold text-slate-500">Hasta:</span>
            <input type="date" v-model="fechaFin" @change="cargarDespachos" class="bg-transparent text-xs text-slate-700 outline-none" />
          </div>
        </div>

        <!-- Switch de Agrupación: Por Técnico / Por Ticket -->
        <div class="flex items-center gap-1.5 p-1 bg-slate-100/80 rounded-xl border border-slate-200/60 ml-auto">
          <button 
            type="button" 
            @click="agrupacion = 'tecnico'"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            :class="agrupacion === 'tecnico' ? 'bg-white text-brand-orange shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <Wrench class="w-4 h-4" />
            <span>Por Técnico</span>
          </button>
          <button 
            type="button" 
            @click="agrupacion = 'ticket'"
            class="px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
            :class="agrupacion === 'ticket' ? 'bg-white text-brand-orange shadow-2xs border border-orange-200' : 'text-slate-600 hover:text-slate-900'"
          >
            <TicketIcon class="w-4 h-4" />
            <span>Por Ticket</span>
          </button>
        </div>
      </div>

      <!-- Buscador Rápido -->
      <div class="relative">
        <Search class="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input 
          v-model="busqueda"
          type="text" 
          placeholder="Buscar por técnico, ID de ticket, actividad o nombre de material..." 
          class="w-full h-9 pl-9 pr-4 bg-slate-50/70 border border-slate-200/70 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-brand-orange focus:ring-2 focus:ring-orange-100 transition-all outline-none"
        />
      </div>
    </div>

    <!-- 3. KPIs Bento de Despacho -->
    <div class="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
      <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">
            {{ modoFecha === 'cola' ? 'Tickets en Cola' : modoFecha === 'historial' ? 'Tickets Cerrados' : 'Tickets Programados' }}
          </span>
          <Calendar class="w-5 h-5 text-slate-400" />
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-2xl font-bold text-slate-800 font-mono">{{ kpis.totalTickets }}</span>
          <span class="text-[11px] font-medium text-slate-400">{{ fechaFiltroTexto }}</span>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">Técnicos con Despacho</span>
          <Users class="w-5 h-5 text-brand-orange" />
        </div>
        <div class="mt-2 flex items-baseline gap-2">
          <span class="text-2xl font-bold text-brand-orange font-mono">{{ kpis.cuadrillas ?? kpis.totalTecnicos }}</span>
          <span class="text-[11px] font-medium text-slate-400">cuadrillas asignadas</span>
        </div>
      </div>

      <div class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs">
        <div class="flex items-center justify-between">
          <span class="text-xs font-semibold text-slate-500">Total Unidades Material</span>
          <Package class="w-5 h-5 text-emerald-500" />
        </div>
        <div class="mt-2 flex items-baseline gap-2 flex-wrap">
          <span class="text-2xl font-bold text-emerald-700 font-mono">{{ kpis.totalEquiposUnd ?? kpis.totalUnidades }}</span>
          <span class="text-[11px] font-medium text-slate-400">UND requeridas</span>
          <span v-if="(kpis.cableadoMts ?? kpis.totalMetrosCable) > 0" class="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200/80 px-2 py-0.5 rounded-md font-mono">+ {{ kpis.cableadoMts ?? kpis.totalMetrosCable }} MTS cable</span>
        </div>
      </div>
    </div>

    <!-- 3B. Consolidado Global de Picking -->
    <div v-if="!cargando && consolidadoPickingFiltrado.length > 0" class="bg-white rounded-2xl border border-slate-200/80 p-4 shadow-xs space-y-2.5">
      <div class="flex items-center justify-between">
        <h2 class="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1.5">
          <CheckSquare class="w-4 h-4 text-brand-orange" />
          <span>Consolidado Global de Picking ({{ consolidadoPickingFiltrado.length }} SKUs)</span>
        </h2>
      </div>
      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2">
        <div
          v-for="item in consolidadoPickingFiltrado"
          :key="`${item.nombre}||${item.unidad}`"
          class="flex items-center justify-between gap-2 px-3 py-2 rounded-xl bg-slate-50 border border-slate-200/80"
        >
          <div class="min-w-0">
            <p class="text-xs font-semibold text-slate-800 truncate" :title="item.nombre">{{ item.nombre }}</p>
            <p v-if="item.familia" class="text-[10px] text-slate-400 truncate">{{ item.familia }}</p>
          </div>
          <span class="font-mono text-xs font-bold text-orange-800 bg-orange-100/80 px-2 py-0.5 rounded-md shrink-0">
            {{ item.cantidad }} {{ item.unidad }}
          </span>
        </div>
      </div>
    </div>

    <!-- 4. Contenedor Principal de Resultados -->
    <div v-if="cargando" class="py-16 text-center text-slate-400">
      <RotateCw class="w-8 h-8 mx-auto mb-3 animate-spin text-brand-orange" />
      <p class="text-xs font-medium">Consultando despachos agendados...</p>
    </div>

    <!-- Empty State -->
    <div v-else-if="despachosFiltrados.length === 0" class="py-16 text-center text-slate-400 bg-white border border-slate-200 rounded-2xl p-6 shadow-xs">
      <Package class="w-12 h-12 text-slate-300 mx-auto mb-2" />
      <p class="font-semibold text-slate-600 text-sm">No hay despachos de material registrados para esta fecha</p>
      <p class="text-xs text-slate-400 mt-1">Verifica el filtro de fechas o comprueba que los tickets tengan materiales solicitados.</p>
    </div>

    <!-- Vista Consolidada Por Técnico -->
    <div v-else-if="agrupacion === 'tecnico'" class="space-y-4">
      <div 
        v-for="g in gruposPorTecnico" 
        :key="g.tecnico_nombre"
        class="bg-white rounded-2xl border border-slate-200/90 shadow-xs overflow-hidden"
      >
        <!-- Header del Pod Técnico -->
        <div class="p-4 bg-slate-50/70 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-orange-100 text-orange-800 flex items-center justify-center font-bold text-xs">
              <Wrench class="w-5 h-5 text-brand-orange" />
            </div>
            <div>
              <h3 class="font-bold text-slate-800 text-sm">{{ g.tecnico_nombre }}</h3>
              <p class="text-[11px] text-slate-400 font-mono">{{ g.tecnico_id ? 'ID: ' + g.tecnico_id : 'Cuadrilla' }}</p>
            </div>
          </div>
          <div class="flex items-center gap-2 flex-wrap">
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white border border-slate-200 text-slate-700">
              <TicketIcon class="w-3.5 h-3.5 text-slate-400" />
              <span>{{ g.tickets.length }} {{ g.tickets.length === 1 ? 'ticket' : 'tickets' }}</span>
            </span>
            <span class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-orange-50 border border-orange-200 text-orange-800">
              <Package class="w-3.5 h-3.5 text-brand-orange" />
              <span>{{ g.totalEquiposUnd }} UND</span>
            </span>
            <span v-if="g.totalMetrosCable > 0" class="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-xs font-bold bg-emerald-50 border border-emerald-200 text-emerald-800">
              <span>+ {{ g.totalMetrosCable }} MTS</span>
            </span>
          </div>
        </div>

        <!-- Consolidado de Materiales para este Técnico -->
        <div class="p-4 space-y-3">
          <h4 class="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-1">
            <CheckSquare class="w-4 h-4 text-brand-orange" />
            <span>Consolidado de Materiales para Despacho</span>
          </h4>

          <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2">
            <div 
              v-for="m in g.materialesConsolidados" 
              :key="m.nombre"
              class="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-200/80"
            >
              <span class="text-xs font-medium text-slate-700 truncate pr-2" :title="m.nombre">{{ m.nombre }}</span>
              <span class="font-mono text-xs font-bold text-orange-800 bg-orange-100/80 px-2 py-0.5 rounded-md whitespace-nowrap">
                {{ m.cantidad }} {{ m.unidad }}
              </span>
            </div>
          </div>

          <!-- Desglose de Tickets del Técnico -->
          <details class="group mt-3 pt-3 border-t border-slate-100">
            <summary class="text-xs font-semibold text-slate-500 hover:text-slate-800 cursor-pointer list-none flex items-center justify-between">
              <span>Ver {{ g.tickets.length }} órdenes asociadas</span>
              <ChevronDown class="w-4 h-4 transition-transform group-open:rotate-180" />
            </summary>
            <div class="mt-3 space-y-2 pt-1">
              <div 
                v-for="t in g.tickets" 
                :key="t.ticket_id"
                class="bg-white rounded-xl border border-slate-200 p-3.5 shadow-2xs hover:border-blue-400 transition-all"
              >
                <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2 border-b border-slate-100">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span class="font-mono text-xs font-bold text-slate-900 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      #{{ t.codigo }}
                    </span>
                    <span class="text-xs font-semibold text-slate-800">{{ t.actividad_nombre }}</span>
                    <span 
                      class="text-[10px] font-bold px-2 py-0.5 rounded-full"
                      :class="t.estado === 'Programado' ? 'bg-sky-50 text-sky-800 border border-sky-200' : 'bg-rose-50 text-rose-700 border border-rose-200'"
                    >
                      {{ t.estado }}
                    </span>
                    <span
                      v-if="t.es_retiro"
                      class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300"
                    >
                      RETIRO DE MATERIALES (REINGRESO A BODEGA)
                    </span>
                  </div>
                  <div class="flex items-center gap-2">
                    <span class="text-xs text-slate-500 font-mono">{{ t.fecha_programada }} {{ t.hora_programada }}</span>
                    <button 
                      v-if="!['Cerrado', 'Cancelado'].includes(t.estado)"
                      type="button" 
                      @click="abrirReporteFalta(t)"
                      class="h-7 px-2.5 rounded-lg text-[11px] font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1 transition-all"
                    >
                      <AlertTriangle class="w-3.5 h-3.5 text-rose-600" />
                      <span>Falta de material</span>
                    </button>
                  </div>
                </div>

                <div class="pt-2 flex items-center gap-1.5 flex-wrap">
                  <span class="text-[11px] font-bold text-slate-500">Materiales:</span>
                  <span 
                    v-for="m in t.materiales" 
                    :key="m.nombre"
                    class="inline-flex items-center gap-1 text-[11px] font-medium bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md border border-slate-200"
                  >
                    <span>{{ m.nombre }}:</span>
                    <strong class="font-mono text-brand-orange">{{ m.cantidad }} {{ m.unidad }}</strong>
                  </span>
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
        class="bg-white rounded-xl border border-slate-200 p-4 shadow-xs hover:border-blue-400 transition-all"
      >
        <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-2.5 border-b border-slate-100">
          <div class="flex items-center gap-2 flex-wrap">
            <span class="font-mono text-xs font-bold text-slate-900 bg-blue-50 px-2.5 py-0.5 rounded-md border border-blue-200">
              #{{ t.codigo }}
            </span>
            <span class="text-xs font-bold text-slate-800">{{ t.actividad_nombre }}</span>
            <span 
              class="text-[10px] font-bold px-2 py-0.5 rounded-full"
              :class="t.estado === 'Programado' ? 'bg-sky-50 text-sky-800 border border-sky-200' : 'bg-rose-50 text-rose-700 border border-rose-200'"
            >
              {{ t.estado }}
            </span>
            <span
              v-if="t.es_retiro"
              class="text-[10px] font-bold px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300"
            >
              RETIRO DE MATERIALES (REINGRESO A BODEGA)
            </span>
          </div>

          <div class="flex items-center gap-2">
            <span class="text-xs text-slate-500 font-mono">{{ t.fecha_programada }} {{ t.hora_programada }}</span>
            <button 
              v-if="!['Cerrado', 'Cancelado'].includes(t.estado)"
              type="button" 
              @click="abrirReporteFalta(t)"
              class="h-8 px-3 rounded-xl text-xs font-semibold text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200 flex items-center gap-1.5 transition-all cursor-pointer"
            >
              <AlertTriangle class="w-3.5 h-3.5 text-rose-600" />
              <span>Reportar falta de material</span>
            </button>
          </div>
        </div>

        <div class="mt-2.5 flex flex-col md:flex-row md:items-start md:justify-between gap-3">
          <div class="space-y-1.5">
            <div class="text-xs text-slate-600">
              <span>Técnico: <strong class="text-slate-800">{{ t.tecnico_nombre }}</strong></span>
            </div>
            <div class="text-xs text-slate-500">
              <span>Cliente: <strong class="text-slate-700">{{ t.cliente_nombre }}</strong></span>
            </div>
            <div class="flex items-center gap-1.5 flex-wrap pt-1">
              <span class="text-[11px] font-bold text-slate-500">Materiales Requeridos:</span>
              <span 
                v-for="m in t.materiales" 
                :key="m.nombre"
                class="inline-flex items-center gap-1 text-[11px] font-medium bg-slate-100 text-slate-800 px-2 py-0.5 rounded-md border border-slate-200"
              >
                <span>{{ m.nombre }}:</span>
                <strong class="font-mono text-brand-orange">{{ m.cantidad }} {{ m.unidad }}</strong>
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- 5. Modal: Reportar Falta de Material -->
    <div 
      v-if="ticketParaReporte" 
      class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 max-w-lg w-full space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100">
          <div class="flex items-center gap-2">
            <AlertTriangle class="w-5 h-5 text-rose-600" />
            <h3 class="font-bold text-slate-800 text-sm sm:text-base">Reportar Falta de Material</h3>
          </div>
          <button @click="ticketParaReporte = null" class="text-slate-400 hover:text-slate-600 p-1">
            <X class="w-4 h-4" />
          </button>
        </div>

        <div class="bg-rose-50 border border-rose-200 rounded-xl p-3 text-xs text-rose-800">
          <p class="font-semibold flex items-center gap-1">
            <AlertTriangle class="w-3.5 h-3.5" />
            <span>Acción con impacto en la operación:</span>
          </p>
          <p class="mt-0.5">El ticket pasará automáticamente a estado <strong>{{ formatearEstadoLegible('PENDIENTE_REPROGRAMACION') }}</strong> y se registrará trazabilidad inmutable.</p>
        </div>

        <div class="space-y-1.5 text-xs text-slate-600">
          <div class="flex justify-between">
            <span>Ticket:</span>
            <span class="font-mono font-bold text-slate-900">#{{ ticketParaReporte.codigo }}</span>
          </div>
          <div class="flex justify-between">
            <span>Técnico Asignado:</span>
            <span class="font-medium text-slate-900">{{ ticketParaReporte.tecnico_nombre }}</span>
          </div>
        </div>

        <div v-if="(ticketParaReporte.materiales || []).length > 0" class="space-y-1.5">
          <div class="flex items-center justify-between text-xs text-slate-600">
            <span class="font-semibold">Materiales faltantes (selecciona cuáles faltan):</span>
            <span class="text-[11px] font-semibold text-rose-600">Se registrará en bitácora</span>
          </div>
          <div class="max-h-44 overflow-y-auto space-y-1.5 border border-slate-200 rounded-xl p-2 bg-slate-50">
            <label
              v-for="(m, idx) in ticketParaReporte.materiales"
              :key="m.nombre + idx"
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
              <span class="font-mono font-bold text-orange-700 text-xs shrink-0">{{ m.cantidad }} {{ m.unidad || 'UND' }}</span>
            </label>
          </div>
        </div>

        <div class="space-y-1.5">
          <label class="block text-xs font-semibold text-slate-700">
            Detalle / Explicación adicional (obligatorio si no seleccionas casillas):
          </label>
          <textarea 
            v-model="motivoFalta"
            rows="3" 
            placeholder="Describe claramente qué material falta o por qué no es posible completar el alistamiento..." 
            class="w-full text-xs p-2.5 rounded-xl border border-slate-200 focus:border-rose-500 focus:ring-2 focus:ring-rose-100 outline-none resize-none"
          ></textarea>
        </div>

        <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <button 
            type="button" 
            @click="ticketParaReporte = null"
            class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 transition-colors"
          >
            Cancelar
          </button>
          <button 
            type="button" 
            @click="confirmarReporteFalta"
            class="px-4 py-2 rounded-xl text-xs font-bold bg-rose-600 hover:bg-rose-700 text-white shadow-sm flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <Send class="w-3.5 h-3.5" />
            <span>Confirmar y Reportar</span>
          </button>
        </div>
      </div>
    </div>

    <!-- 6. Modal: Destinatarios Alerta -->
    <div 
      v-if="mostrarModalDestinatarios" 
      class="fixed inset-0 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4 z-50 animate-in fade-in duration-150"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl p-5 max-w-md w-full space-y-4">
        <div class="flex items-center justify-between pb-3 border-b border-slate-100">
          <div class="flex items-center gap-2">
            <ShieldAlert class="w-5 h-5 text-violet-600" />
            <h3 class="font-bold text-slate-800 text-sm">Destinatarios de Alertas</h3>
          </div>
          <button @click="mostrarModalDestinatarios = false" class="text-slate-400 hover:text-slate-600 p-1">
            <X class="w-4 h-4" />
          </button>
        </div>

        <p class="text-xs text-slate-500">
          Configuración de roles y correos que reciben notificación instantánea ante faltantes de material.
        </p>

        <div class="space-y-3 text-xs">
          <label class="flex items-center gap-2 p-2.5 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer">
            <input
              v-model="alertasFaltaActivas"
              type="checkbox"
              :disabled="!authStore.can('admin')"
              class="rounded text-brand-orange accent-brand-orange"
            />
            <span class="font-semibold text-slate-800">Activar alertas automáticas por falta de material</span>
          </label>
          <div>
            <label class="block text-[11px] font-bold text-slate-600 mb-1">Roles destinatarios (separados por coma)</label>
            <input
              v-model.trim="rolesAlertaBodega"
              type="text"
              :disabled="!authStore.can('admin')"
              placeholder="ADMIN,PROGRAMACION,JEFE_SOPORTE"
              class="w-full px-3 py-2 rounded-lg border border-slate-200 text-xs disabled:bg-slate-100"
            />
          </div>
          <p v-if="!authStore.can('admin')" class="text-[11px] text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1.5">
            Solo el rol Administrador puede modificar esta configuración.
          </p>
        </div>

        <div class="flex justify-end gap-2 pt-2 border-t border-slate-100">
          <button
            type="button"
            @click="mostrarModalDestinatarios = false"
            class="px-3.5 py-2 bg-slate-100 text-slate-700 rounded-xl text-xs font-bold hover:bg-slate-200"
          >
            Cerrar
          </button>
          <button
            v-if="authStore.can('admin')"
            type="button"
            @click="guardarConfigAlertasBodega"
            class="px-4 py-2 bg-slate-900 text-white rounded-xl text-xs font-bold hover:bg-slate-800"
          >
            Guardar Configuración
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import { formatearEstadoLegible } from '@/utils/ticketDisplay'
import { 
  Package, 
  BellRing, 
  ShieldAlert, 
  RotateCw, 
  Wrench, 
  Ticket as TicketIcon, 
  Search, 
  Calendar, 
  Users, 
  CheckSquare, 
  ChevronDown, 
  AlertTriangle, 
  Send, 
  X 
} from 'lucide-vue-next'

const teleopsStore = useTeleOpsStore()
const cargando = ref(false)
const modoFecha = ref<'cola' | 'hoy' | 'manana' | 'rango' | 'historial'>('cola')
const fechaInicio = ref('')
const fechaFin = ref('')
const agrupacion = ref<'tecnico' | 'ticket'>('tecnico')
const busqueda = ref('')
const alertasDespacho = ref(true)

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

const fechaFiltroBadge = ref('')
const despachos = ref<any[]>([])
const consolidadoPicking = ref<Array<{ nombre: string; unidad: string; cantidad: number; familia?: string }>>([])

const fechaFiltroTexto = computed(() => {
  if (fechaFiltroBadge.value) return fechaFiltroBadge.value
  if (modoFecha.value === 'cola') return 'En cola activa'
  if (modoFecha.value === 'historial') return 'Historial cerrado'
  return ''
})

const consolidadoPickingFiltrado = computed(() => {
  if (!busqueda.value) return consolidadoPicking.value
  const q = busqueda.value.toLowerCase().trim()
  return consolidadoPicking.value.filter(i =>
    String(i.nombre || '').toLowerCase().includes(q) ||
    String(i.familia || '').toLowerCase().includes(q)
  )
})

const ticketParaReporte = ref<any>(null)
const motivoFalta = ref('')
const materialesFaltantesSeleccionados = ref<string[]>([])
const mostrarModalDestinatarios = ref(false)

const despachosFiltrados = computed(() => {
  if (!busqueda.value) return despachos.value
  const q = busqueda.value.toLowerCase().trim()
  return despachos.value.filter(d => {
    const tec = String(d.tecnico_nombre || '').toLowerCase()
    const id = String(d.codigo || '').toLowerCase()
    const act = String(d.actividad_nombre || '').toLowerCase()
    const mats = (d.materiales || []).map((m: any) => String(m.nombre || '').toLowerCase()).join(' ')
    return tec.includes(q) || id.includes(q) || act.includes(q) || mats.includes(q)
  })
})

const gruposPorTecnico = computed(() => {
  const grupos: Record<string, any> = {}
  despachosFiltrados.value.forEach(d => {
    const k = d.tecnico_nombre || 'Sin Asignar'
    if (!grupos[k]) {
      grupos[k] = {
        tecnico_nombre: k,
        tecnico_id: d.tecnico_id || '',
        tickets: [],
        materialesConsolidados: {},
        totalCant: 0,
        totalEquiposUnd: 0,
        totalMetrosCable: 0
      }
    }
    grupos[k].tickets.push(d)

    ;(d.materiales || []).forEach((m: any) => {
      const nom = m.nombre || 'Material'
      const und = String(m.unidad || 'UND').toUpperCase()
      const cant = Number(m.cantidad) || 0
      const mk = `${nom.toLowerCase()}||${und}`
      if (!grupos[k].materialesConsolidados[mk]) {
        grupos[k].materialesConsolidados[mk] = { nombre: nom, unidad: und, cantidad: 0 }
      }
      grupos[k].materialesConsolidados[mk].cantidad += cant
      grupos[k].totalCant += cant
      if (und === 'MTS' || und === 'METROS' || und === 'M') {
        grupos[k].totalMetrosCable += cant
      } else if (!m.es_retiro) {
        grupos[k].totalEquiposUnd += cant
      }
    })
  })

  return Object.values(grupos).map(g => ({
    ...g,
    materialesConsolidados: Object.values(g.materialesConsolidados)
  }))
})

function cambiarModoFecha(modo: 'cola' | 'hoy' | 'manana' | 'rango' | 'historial') {
  modoFecha.value = modo
  despachos.value = []
  consolidadoPicking.value = []
  cargarDespachos()
}

async function cargarDespachos() {
  if (modoFecha.value === 'cola') {
    const swr = teleopsStore.getDomain<any>('bodega')
    if (swr?.exito && Array.isArray(swr.despachos) && despachos.value.length === 0) {
      despachos.value = swr.despachos
      consolidadoPicking.value = swr.consolidadoPicking || []
      kpis.value = swr.kpis || kpis.value
      fechaFiltroBadge.value = swr.fecha_filtro_inicio || ''
    }
  }
  cargando.value = despachos.value.length === 0
  try {
    const data = await api.getBodegaDespachos({
      modo: modoFecha.value,
      fechaInicio: fechaInicio.value,
      fechaFin: fechaFin.value
    })
    if (data?.exito || Array.isArray(data?.despachos)) {
      despachos.value = data.despachos || []
      consolidadoPicking.value = data.consolidadoPicking || []
      kpis.value = data.kpis || {
        ticketsEnCola: 0,
        totalTickets: 0,
        cuadrillas: 0,
        totalTecnicos: 0,
        totalUnidades: 0,
        totalEquiposUnd: 0,
        cableadoMts: 0,
        totalMetrosCable: 0,
      }
      fechaFiltroBadge.value = data.fecha_filtro_inicio || ''
      if (modoFecha.value === 'cola') teleopsStore.setDomain('bodega', data, true)
    }
  } catch (err) {
    console.error('Error cargando bodega:', err)
  } finally {
    cargando.value = false
  }
}

function abrirReporteFalta(ticket: any) {
  ticketParaReporte.value = ticket
  motivoFalta.value = ''
  materialesFaltantesSeleccionados.value = []
}

async function confirmarReporteFalta() {
  const texto = motivoFalta.value.trim()
  if (materialesFaltantesSeleccionados.value.length === 0 && !texto) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Por favor selecciona al menos un material faltante o describe el motivo obligatorio' } }))
    return
  }

  let motivoFinal = ''
  if (materialesFaltantesSeleccionados.value.length > 0) {
    motivoFinal = 'Faltante de stock en: [' + materialesFaltantesSeleccionados.value.join(', ') + ']'
    if (texto) motivoFinal += ' | Detalle: ' + texto
  } else {
    motivoFinal = texto
  }

  const target = ticketParaReporte.value
  const prevEstado = target?.estado
  if (target) target.estado = 'PENDIENTE_REPROGRAMACION'

  try {
    const data = await teleopsStore.optimisticMutate({
      fn: async () => {
        return api.reportarFaltaMaterialBodega({
          ticketId: target.ticket_id,
          motivo: motivoFinal
        })
      },
      domain: 'bodega',
      domainListField: 'despachos',
      domainPk: 'ticket_id',
      domainId: target.ticket_id,
      patch: { estado: 'PENDIENTE_REPROGRAMACION' },
      onRollback: () => {
        if (target) target.estado = prevEstado
      }
    })
    if (data?.exito || data?.ok) {
      teleopsStore.invalidateAfterMutation('bodega')
      window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Falta de material reportada. El ticket pasó a ${formatearEstadoLegible('PENDIENTE_REPROGRAMACION')}.` } }))
      ticketParaReporte.value = null
      materialesFaltantesSeleccionados.value = []
      await cargarDespachos()
    }
  } catch (err) {
    console.error('Error reportando falta:', err)
  }
}

const authStore = useAuthStore()
const alertasFaltaActivas = ref(true)
const rolesAlertaBodega = ref('ADMIN,PROGRAMACION,JEFE_SOPORTE')

async function cargarConfigAlertasBodega() {
  try {
    const cfg = await api.getConfigAlertasBodega()
    if (cfg?.ok) {
      alertasFaltaActivas.value = !!cfg.alertasActivas
      rolesAlertaBodega.value = cfg.rolesDestino || 'ADMIN,PROGRAMACION,JEFE_SOPORTE'
    }
  } catch {}
}

async function guardarConfigAlertasBodega() {
  if (!authStore.can('admin')) return
  try {
    await api.guardarConfigAlertasBodega({
      alertasActivas: alertasFaltaActivas.value,
      rolesDestino: rolesAlertaBodega.value,
    })
    mostrarModalDestinatarios.value = false
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Configuración de alertas de bodega guardada.' } }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al guardar configuración' } }))
  }
}

onMounted(() => {
  cargarDespachos()
  cargarConfigAlertasBodega()
})
</script>
