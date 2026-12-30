<template>
  <Teleport to="body">
    <div
      v-if="visible && ticketActual"
      class="fixed inset-0 z-[9500] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-fadeIn"
      @click.self="$emit('close')"
    >
      <main
        class="w-full max-w-4xl flex flex-col text-left font-sans bg-white rounded-2xl border border-slate-200 shadow-2xl overflow-hidden max-h-[94vh]"
        role="dialog"
        aria-modal="true"
        :aria-label="`Orden ${ticketNumero}`"
      >
        <!-- 1. Header limpio (sin borde naranja grueso arriba) -->
        <header class="px-4 py-3 sm:px-5 sm:py-3.5 border-b border-slate-100 bg-white shrink-0">
          <div class="flex items-center justify-between gap-2">
            <div class="flex items-center gap-2 min-w-0">
              <span class="font-mono font-bold text-xs sm:text-[13px] px-2.5 py-1 rounded-md bg-blue-50 text-sky-700 border border-blue-200/80 shadow-2xs shrink-0 tracking-tight">
                #{{ ticketNumero }}
              </span>
              <span class="text-slate-300 font-light select-none">•</span>
              <span class="text-xs text-slate-500 font-medium truncate">
                Orden de Despacho &bull;
                <strong class="font-normal tabular-nums text-slate-600">{{ fechaCreacionFmt }}</strong>
              </span>
            </div>

            <div class="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
              <span
                class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs border"
                :class="prioInfo.clases"
              >
                <span class="w-1.5 h-1.5 rounded-full" :class="prioInfo.punto"></span>
                <span>{{ prioInfo.etiqueta }}</span>
              </span>

              <span
                v-if="esRetiro"
                class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300"
              >
                RETIRO
              </span>

              <template v-if="rolActual === 'TECNICO'">
                <span
                  v-if="estadoNorm === 'CERRADO'"
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-mono"
                >
                  <CheckCircle2 class="w-3 h-3 text-emerald-600" />
                  <span>+{{ puntosDisplay }} pts desembolsados</span>
                </span>
                <span
                  v-else
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-medium bg-slate-100 text-slate-500 border border-slate-200 font-mono italic"
                  title="Puntos sujetos a validación de auditoría"
                >
                  <Hourglass class="w-3 h-3 text-slate-400" />
                  <span>Puntos tras auditoría</span>
                </span>
              </template>
              <template v-else>
                <span
                  v-if="puntosDisplay > 0"
                  class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200/60 font-mono"
                >
                  +{{ puntosDisplay }} pts
                </span>
                <span
                  v-else
                  class="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-semibold bg-slate-100 text-slate-600 border border-slate-200 font-mono"
                >
                  0 pts
                </span>
              </template>

              <button
                type="button"
                aria-label="Cerrar modal (Esc)"
                title="Cerrar (Esc)"
                @click="$emit('close')"
                class="w-8 h-8 flex items-center justify-center text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-colors focus:outline-none focus:ring-2 focus:ring-slate-300 shrink-0 ml-1 cursor-pointer"
              >
                ✕
              </button>
            </div>
          </div>
        </header>

        <!-- 2. Stepper Horizontal + Banner Contextual -->
        <div class="shrink-0">
          <!-- Cancelado -->
          <nav
            v-if="estadoNorm === 'CANCELADO'"
            aria-label="Ciclo de vida del ticket"
            class="px-4 sm:px-5 py-2.5 bg-rose-50/75 border-b border-rose-100"
          >
            <div class="flex items-center justify-center gap-2 text-xs font-bold text-rose-600">
              <span class="w-2 h-2 rounded-full bg-rose-500 animate-ping"></span>
              <span>TICKET CANCELADO</span>
            </div>
          </nav>

          <!-- Stepper 5 Etapas -->
          <nav
            v-else
            aria-label="Ciclo de vida del ticket"
            class="px-4 sm:px-5 py-2.5 bg-slate-50/75 border-b border-slate-100"
          >
            <!-- Móvil -->
            <div class="sm:hidden flex flex-col gap-1.5">
              <div class="flex items-center justify-between w-full px-1">
                <template v-for="(paso, idx) in pasosCiclo" :key="`mob-${paso.key}`">
                  <span
                    class="rounded-full shrink-0"
                    :class="
                      idx < pasoActualIdx
                        ? 'w-2.5 h-2.5 bg-emerald-500'
                        : idx === pasoActualIdx
                          ? `w-3.5 h-3.5 ring-4 animate-pulse ${paso.dotRingClass}`
                          : 'w-2.5 h-2.5 bg-slate-300'
                    "
                    :title="paso.label"
                  ></span>
                  <div
                    v-if="idx < pasosCiclo.length - 1"
                    class="flex-1 h-0.5 mx-1"
                    :class="idx < pasoActualIdx ? 'bg-emerald-300' : 'bg-slate-200'"
                  ></div>
                </template>
              </div>
              <div class="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                <span class="text-slate-400 font-medium">Etapa {{ pasoActualIdx + 1 }} de 5:</span>
                <span class="font-bold flex items-center gap-1" :class="pasoActualMeta.txtClass">
                  <span class="w-1.5 h-1.5 rounded-full" :class="pasoActualMeta.dotClass"></span>
                  <span>{{ pasoActualMeta.label }}</span>
                  <span
                    v-if="etiquetaEstadoExtendido"
                    class="ml-1 px-1.5 py-0.2 rounded text-[10px] font-semibold bg-slate-200 text-slate-700"
                  >
                    {{ etiquetaEstadoExtendido }}
                  </span>
                </span>
              </div>
            </div>

            <!-- Desktop / Tablet -->
            <div class="max-sm:hidden flex items-center justify-between text-xs overflow-x-auto">
              <template v-for="(paso, idx) in pasosCiclo" :key="`desk-${paso.key}`">
                <div
                  class="flex items-center gap-1.5 shrink-0"
                  :class="
                    idx === pasoActualIdx
                      ? `font-bold ${paso.txtClass}`
                      : idx < pasoActualIdx
                        ? 'font-medium text-emerald-600'
                        : 'text-slate-400 font-medium'
                  "
                >
                  <span
                    class="rounded-full shrink-0"
                    :class="
                      idx === pasoActualIdx
                        ? `w-2.5 h-2.5 ring-4 animate-pulse ${paso.dotRingClass}`
                        : idx < pasoActualIdx
                          ? 'w-2 h-2 bg-emerald-500'
                          : 'w-2 h-2 bg-slate-300'
                    "
                  ></span>
                  <span>{{ paso.label }}</span>
                  <span
                    v-if="idx === pasoActualIdx && paso.key === 'Programado' && estadoVisita === 'Confirmada'"
                    class="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300"
                  >
                    ✓ Confirmada
                  </span>
                  <span
                    v-else-if="idx === pasoActualIdx && paso.key === 'Programado'"
                    class="inline-flex px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-300 animate-pulse"
                  >
                    Por Confirmar
                  </span>
                </div>
                <div
                  v-if="idx < pasosCiclo.length - 1"
                  class="flex-1 mx-2 h-0.5"
                  :class="idx < pasoActualIdx ? 'bg-emerald-200' : 'bg-slate-200'"
                ></div>
              </template>
            </div>
          </nav>

          <!-- Banner Contextual: Rechazo Documental / Subsanación -->
          <div
            v-if="esRechazoEvidencias"
            class="mx-4 sm:mx-5 mt-3 p-3 rounded-xl bg-amber-50 border border-amber-300 flex items-center justify-between gap-3 text-xs text-amber-950 shadow-2xs flex-wrap sm:flex-nowrap"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-8 h-8 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs animate-pulse">
                📷
              </span>
              <div class="min-w-0">
                <div class="font-bold text-amber-950 flex items-center gap-1.5 flex-wrap">
                  <span>RECHAZO DOCUMENTAL — FALTA DE EVIDENCIAS EN PLATAFORMA</span>
                  <span class="inline-flex px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-amber-200 text-amber-900">
                    SUBSANACIÓN SOPORTE
                  </span>
                </div>
                <div class="text-[11.5px] text-amber-800 mt-0.5 truncate">
                  <template v-if="ultimaObservacion">
                    Motivo: <em class="italic">"{{ ultimaObservacion }}"</em>
                  </template>
                  <template v-else>
                    La actividad se realizó en campo. Soporte debe completar fotos y datos.
                  </template>
                </div>
              </div>
            </div>
            <button
              v-if="authStore.can('subsanar')"
              type="button"
              @click="abrirAccion('subsanar')"
              class="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-amber-600 hover:bg-amber-700 shadow-xs transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <span>Subsanar y Enviar a Auditar</span>
            </button>
          </div>

          <!-- Banner Rojo Contextual: Actividad Incompleta / Requiere Reprogramación -->
          <div
            v-else-if="esRechazoCampo"
            class="mx-4 sm:mx-5 mt-3 p-3 rounded-xl bg-rose-50 border border-rose-300 flex items-center justify-between gap-3 text-xs text-rose-950 shadow-2xs flex-wrap sm:flex-nowrap"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-8 h-8 rounded-lg bg-rose-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs animate-pulse">
                ✕
              </span>
              <div class="min-w-0">
                <div class="font-bold text-rose-950 flex items-center gap-1.5 flex-wrap">
                  <span>ACTIVIDAD INCOMPLETA EN TERRENO — REQUIERE REPROGRAMACIÓN</span>
                  <span class="inline-flex px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-rose-200 text-rose-900">
                    NUEVA VISITA
                  </span>
                </div>
                <div class="text-[11.5px] text-rose-800 mt-0.5 truncate" :title="ultimaObservacion || undefined">
                  <template v-if="ultimaObservacion">
                    Motivo: <em class="italic">"{{ ultimaObservacion }}"</em>
                  </template>
                  <template v-else>
                    No se culminó la actividad en campo. Reagendar visita técnica sin borrar la traza anterior.
                  </template>
                </div>
              </div>
            </div>
            <button
              v-if="authStore.can('programar')"
              type="button"
              @click="solicitarProgramar"
              class="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 shadow-xs transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <Calendar class="w-3.5 h-3.5" />
              <span>Reprogramar Visita</span>
            </button>
          </div>

          <!-- Banner Visita Parcial / En Espera / Pospuesto -->
          <div
            v-else-if="esVisitaParcial"
            class="mx-4 sm:mx-5 mt-3 p-3 rounded-xl bg-sky-50 border border-sky-300 flex items-center justify-between gap-3 text-xs text-sky-950 shadow-2xs flex-wrap sm:flex-nowrap"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-8 h-8 rounded-lg bg-sky-600 text-white flex items-center justify-center font-bold text-sm shrink-0 shadow-xs">
                ⏸
              </span>
              <div class="min-w-0">
                <div class="font-bold text-sky-950 flex items-center gap-1.5 flex-wrap">
                  <span>VISITA PARCIAL EN TERRENO — PENDIENTE DE REPROGRAMACIÓN</span>
                  <span class="inline-flex px-1.5 py-0.2 rounded text-[10px] font-mono font-bold bg-sky-200 text-sky-900">
                    AVANCE REGISTRADO
                  </span>
                </div>
                <div class="text-[11.5px] text-sky-800 mt-0.5 truncate">
                  <template v-if="ultimaObservacion">
                    Detalle: <em class="italic">"{{ ultimaObservacion }}"</em>
                  </template>
                  <template v-else>
                    Labores ejecutadas guardadas. Pendiente reagendar para culminar.
                  </template>
                </div>
              </div>
            </div>
            <button
              v-if="authStore.can('programar')"
              type="button"
              @click="solicitarProgramar"
              class="px-3 py-1.5 rounded-lg text-[11px] font-bold text-white bg-sky-700 hover:bg-sky-800 shadow-xs transition-colors shrink-0 flex items-center gap-1 cursor-pointer"
            >
              <Calendar class="w-3.5 h-3.5" />
              <span>Reagendar Visita</span>
            </button>
          </div>

          <!-- Banner Visita Programada (Confirmada / Por Confirmar) -->
          <div
            v-else-if="estadoNorm === 'PROGRAMADO' && estadoVisita === 'Confirmada'"
            class="mx-4 sm:mx-5 mt-2.5 p-2.5 sm:p-3 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-3 text-xs text-emerald-950 shadow-2xs"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-7 h-7 rounded-lg bg-emerald-600 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs">
                ✓
              </span>
              <div class="min-w-0">
                <div class="font-bold text-emerald-950 flex items-center gap-1.5 flex-wrap">
                  <span>VISITA CONFIRMADA</span>
                  <span v-if="fechaHoraProgSaneada" class="font-mono text-[11px] text-emerald-900 font-medium inline-flex items-center gap-1">
                    📅 {{ fechaHoraProgSaneada }}
                  </span>
                </div>
                <div v-if="ultimaObservacion" class="text-[11.5px] text-emerald-800 mt-0.5 truncate italic">
                  "{{ ultimaObservacion }}"
                </div>
              </div>
            </div>
            <button
              v-if="puedeOperarVisita"
              type="button"
              @click="abrirAccion('novedad')"
              class="px-3 py-1.5 rounded-lg text-[11px] font-semibold text-amber-900 bg-amber-100 hover:bg-amber-200 border border-amber-300 transition-colors cursor-pointer shrink-0"
            >
              Novedad
            </button>
          </div>

          <div
            v-else-if="estadoNorm === 'PROGRAMADO'"
            class="mx-4 sm:mx-5 mt-2.5 p-2.5 sm:p-3 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-between gap-3 text-xs text-amber-950 shadow-2xs"
          >
            <div class="flex items-center gap-2.5 min-w-0">
              <span class="w-7 h-7 rounded-lg bg-amber-500 text-white flex items-center justify-center font-bold text-xs shrink-0 shadow-xs animate-pulse">
                !
              </span>
              <div class="min-w-0">
                <div class="font-bold text-amber-950">VISITA POR CONFIRMAR</div>
                <div class="text-[11.5px] text-amber-800 mt-0.5">
                  <template v-if="ultimaObservacion">
                    <strong class="text-amber-950 italic">"{{ ultimaObservacion }}"</strong><br />
                  </template>
                  Confirmar disponibilidad antes de que la cuadrilla se desplace.
                </div>
              </div>
            </div>
            <button
              v-if="authStore.can('editar')"
              type="button"
              :disabled="enviandoAccion"
              @click="ejecutarConfirmarVisita"
              class="px-3.5 py-1.5 rounded-lg text-[11px] font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 shadow-xs transition-colors shrink-0 cursor-pointer"
            >
              ✓ Confirmar Visita
            </button>
          </div>
        </div>

        <!-- 3. 2 Pestañas Exactas -->
        <nav
          aria-label="Secciones del Ticket"
          class="px-5 pt-2 pb-0 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between gap-2 shrink-0"
        >
          <div class="flex items-center gap-1 sm:gap-2">
            <button
              type="button"
              @click="tabActiva = 'ficha'"
              :class="
                tabActiva === 'ficha'
                  ? 'text-sky-700 border-b-2 border-sky-600 pb-2 px-3 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer'
                  : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent pb-2 px-3 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer'
              "
            >
              <FileText class="w-4 h-4" />
              <span>Ficha Técnica</span>
            </button>

            <button
              type="button"
              @click="abrirTabTrazabilidad"
              :class="
                tabActiva === 'bitacora'
                  ? 'text-sky-700 border-b-2 border-sky-600 pb-2 px-3 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer'
                  : 'text-slate-500 hover:text-slate-800 border-b-2 border-transparent pb-2 px-3 font-semibold text-xs flex items-center gap-1.5 transition-all cursor-pointer'
              "
            >
              <History class="w-4 h-4" />
              <span>Bitácora de Eventos</span>
              <span class="inline-flex items-center px-1.5 py-0.2 rounded-full text-[10px] font-bold bg-slate-200 text-slate-700">
                {{ detalleAsignaciones.length }}
              </span>
            </button>
          </div>
        </nav>

        <!-- 4. Tab 1: Ficha Técnica (2 Columnas lg:grid-cols-12) -->
        <div
          v-if="tabActiva === 'ficha'"
          class="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-4 custom-scrollbar"
        >
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 sm:gap-5 items-start">
            <!-- Columna Izquierda (7 cols) -->
            <div class="lg:col-span-7 space-y-3.5">
              <!-- Tarjeta Entidad -->
              <div class="bg-white p-3.5 sm:p-4 rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5">
                <div class="flex items-start justify-between gap-2">
                  <div class="min-w-0 flex-1">
                    <div class="flex items-center gap-1.5">
                      <Building2 class="w-[18px] h-[18px] text-slate-500 shrink-0" />
                      <h2
                        class="text-sm sm:text-base font-bold text-slate-900 tracking-tight leading-snug break-words m-0"
                        :title="nombreEntidad"
                      >
                        {{ nombreEntidad }}
                      </h2>
                    </div>
                    <div class="flex items-center gap-1.5 text-xs text-slate-600 mt-0.5 flex-wrap">
                      <span class="shrink-0">📍</span>
                      <span class="font-semibold text-slate-800">{{ ticketActual.zona || 'Sin Zona' }}</span>
                      <span v-if="direccionDisplay" class="inline-flex items-center gap-1.5 min-w-0 max-w-full">
                        <span class="text-slate-400 max-sm:hidden">•</span>
                        <span class="text-slate-500 truncate" :title="direccionDisplay">{{ direccionDisplay }}</span>
                      </span>
                    </div>
                  </div>

                  <button
                    v-if="coordenadasValidas"
                    type="button"
                    @click="miniMapaAbierto = true"
                    title="Ver en Mini-Mapa interactivo in-app y navegación GPS"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-blue-700 bg-blue-50/90 hover:bg-blue-100 border border-blue-200/80 transition-all cursor-pointer active:scale-95 shadow-2xs shrink-0"
                  >
                    <MapPin class="w-4 h-4" />
                    <span>Ver Mapa / Navegar GPS</span>
                  </button>
                </div>

                <!-- Actividad Compacta -->
                <div class="pt-2 border-t border-slate-100 flex items-center justify-between gap-2 flex-wrap">
                  <div class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100/90 border border-slate-200 text-xs font-semibold text-slate-800">
                    <Wrench class="w-3.5 h-3.5 text-sky-600 shrink-0" />
                    <span>{{ nombreActividad }}</span>
                    <span v-if="actividadIdDisplay" class="font-mono text-[10px] text-slate-500 font-normal">
                      ({{ actividadIdDisplay }})
                    </span>
                  </div>
                </div>

                <!-- Teléfono Copiable -->
                <div v-if="telefonoDisplay" class="pt-2 border-t border-slate-100 flex items-center gap-2 flex-wrap">
                  <button
                    type="button"
                    @click="copiarTelefono(telefonoDisplay)"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-blue-50 border border-slate-200 hover:border-blue-200 text-xs font-mono font-semibold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
                    title="Clic para copiar teléfono"
                  >
                    <Phone class="w-3.5 h-3.5 text-emerald-600" />
                    <span>{{ telefonoDisplay }}</span>
                    <Copy class="w-3 h-3 text-slate-400" />
                  </button>
                </div>
              </div>

              <!-- Diagnóstico Técnico & Solución en Campo -->
              <div class="space-y-1.5">
                <span class="text-[10.5px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                  DIAGNÓSTICO TÉCNICO &amp; SOLUCIÓN EN CAMPO
                </span>
                <div class="bg-white p-3.5 rounded-xl border border-slate-200/90 shadow-2xs space-y-2.5 text-xs leading-relaxed text-slate-700">
                  <template v-if="!descripcionDesglosada.hayContenido">
                    <p class="text-slate-400 italic m-0">Sin reporte detallado de falla.</p>
                  </template>
                  <template v-else-if="descripcionDesglosada.esTextoPlano">
                    <div class="p-3 rounded-xl bg-slate-50/90 border border-slate-200/80 space-y-1">
                      <div class="flex items-center gap-1.5 text-slate-500 font-bold text-[10.5px] uppercase tracking-wider">
                        <FileText class="w-3.5 h-3.5 text-[#FF5E14]" />
                        <span>Descripción de la Labor / Falla</span>
                      </div>
                      <p class="text-xs text-slate-800 font-medium leading-relaxed whitespace-pre-line m-0">
                        {{ descripcionDesglosada.observaciones }}
                      </p>
                    </div>
                  </template>
                  <template v-else>
                    <!-- Causas Detectadas -->
                    <div v-if="descripcionDesglosada.causas.length > 0" class="space-y-1.5">
                      <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                        <span>DIAGNÓSTICO &amp; CAUSAS DETECTADAS</span>
                      </span>
                      <div class="flex flex-wrap gap-1.5 pt-0.5">
                        <span
                          v-for="(causa, idx) in descripcionDesglosada.causas"
                          :key="idx"
                          class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-amber-50 text-amber-900 border border-amber-200/90 shadow-2xs"
                        >
                          <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                          <span>{{ causa }}</span>
                        </span>
                      </div>
                    </div>

                    <!-- Observaciones / Síntoma Reportado -->
                    <div
                      v-if="descripcionDesglosada.observaciones"
                      class="p-3 rounded-xl bg-slate-50 border border-slate-200/90 space-y-1"
                    >
                      <div class="text-slate-500 font-bold text-[10.5px] uppercase tracking-wider">
                        Observaciones &amp; Síntoma Reportado
                      </div>
                      <p class="text-xs text-slate-800 font-medium leading-relaxed whitespace-pre-line m-0">
                        {{ descripcionDesglosada.observaciones }}
                      </p>
                    </div>

                    <!-- Caja Solución / Estado Técnico -->
                    <div
                      v-if="esSolucionPendiente && estadoNorm === 'AUDITAR'"
                      class="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs font-medium"
                    >
                      <span>Intervención en terreno finalizada — En proceso de auditoría y certificación</span>
                    </div>
                    <div
                      v-else-if="esSolucionPendiente && estadoNorm === 'CERRADO'"
                      class="flex items-center gap-2 p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-900 text-xs font-medium"
                    >
                      <span>Servicio completado y certificado</span>
                    </div>
                    <div
                      v-else-if="esSolucionPendiente"
                      class="flex items-center gap-2 p-2.5 rounded-xl bg-amber-50/70 border border-amber-200/80 text-amber-900 text-xs font-medium"
                    >
                      <span>Pendiente de intervención técnica en campo</span>
                    </div>
                    <div
                      v-else
                      class="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200 text-emerald-950 text-xs space-y-1"
                    >
                      <div class="text-emerald-700 font-bold text-[10.5px] uppercase tracking-wider">
                        Solución Aplicada en Campo
                      </div>
                      <p class="text-xs text-emerald-900 font-semibold leading-relaxed whitespace-pre-line m-0">
                        {{ descripcionDesglosada.solucion }}
                      </p>
                    </div>
                  </template>
                </div>
              </div>

              <!-- Materiales y Equipos Utilizados -->
              <div class="p-3.5 rounded-xl border border-slate-200/80 bg-white shadow-2xs space-y-1.5">
                <div class="flex items-center justify-between">
                  <span class="text-[10.5px] font-mono font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                    <Package class="w-4 h-4 text-blue-600" />
                    <span>MATERIALES Y EQUIPOS UTILIZADOS</span>
                    <span v-if="materialesLista.length > 0" class="text-slate-500 font-mono font-normal">
                      ({{ materialesLista.length }})
                    </span>
                  </span>
                </div>
                <div class="flex flex-wrap gap-1.5 pt-0.5">
                  <template v-if="materialesLista.length > 0">
                    <template v-for="(mat, idx) in materialesLista" :key="idx">
                      <div
                        v-if="mat.esRetiro"
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 shadow-2xs"
                      >
                        <span class="font-bold">RETIRO DE MATERIALES · Reingreso pendiente a Bodega</span>
                      </div>
                      <div
                        v-else
                        class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-slate-50 border border-slate-200/90 rounded-lg text-xs font-mono text-slate-800 shadow-2xs"
                      >
                        <span
                          class="w-1.5 h-1.5 rounded-full shrink-0"
                          :class="mat.tipo === 'EQUIPO' ? 'bg-sky-600' : 'bg-emerald-600'"
                        ></span>
                        <span class="font-semibold text-slate-900">{{ mat.nombre }}</span>
                        <span class="px-1.5 py-0.2 rounded bg-white text-blue-700 font-bold border border-slate-200 text-[11px]">
                          × {{ mat.cantidad }}
                        </span>
                      </div>
                    </template>
                  </template>
                  <div
                    v-else-if="esRetiro"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 bg-amber-50 border border-amber-300 rounded-lg text-xs text-amber-900 shadow-2xs"
                  >
                    <span class="font-bold">RETIRO DE MATERIALES · Reingreso pendiente a Bodega</span>
                  </div>
                  <span v-else class="text-slate-400 text-xs italic">Sin materiales asignados</span>
                </div>
              </div>

              <!-- Evidencias Fotográficas (EvidenceGallery + Upload) -->
              <div class="p-3.5 rounded-xl border border-slate-200/80 bg-slate-50/70 space-y-2.5">
                <div class="flex items-center justify-between gap-2 flex-wrap">
                  <div>
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-500 block">
                      Evidencias de Campo (Imagen / PDF)
                    </span>
                    <span class="text-[10px] text-slate-400">Formatos: JPG, PNG, WEBP, PDF · Máx. 5 MB</span>
                  </div>
                  <label
                    v-if="puedeSubirEvidencia"
                    class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] text-white font-bold text-[11px] cursor-pointer transition-all"
                    :class="{ 'opacity-60 pointer-events-none': subiendoEvidencia }"
                  >
                    <Upload class="w-3.5 h-3.5" />
                    <span>{{ subiendoEvidencia ? 'Subiendo...' : 'Adjuntar archivo' }}</span>
                    <input
                      ref="inputEvidenciaRef"
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      class="sr-only"
                      :disabled="subiendoEvidencia"
                      @change="manejarArchivoEvidencia"
                    />
                  </label>
                </div>

                <div v-if="errorEvidencia" class="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
                  {{ errorEvidencia }}
                </div>

                <EvidenceGallery
                  :evidencias="evidenciasCombinadas"
                  empty-text="Aún no hay evidencias adjuntas para esta orden."
                />
              </div>
            </div>

            <!-- Columna Derecha (5 cols) -->
            <div class="lg:col-span-5 flex flex-col space-y-3.5">
              <!-- Cuadrilla Asignada -->
              <div class="flex items-start justify-between gap-2 text-xs px-3.5 py-2.5 bg-slate-50/90 rounded-xl border border-slate-200/80">
                <div class="flex items-start gap-2 min-w-0 flex-1">
                  <HardHat class="w-[18px] h-[18px] text-slate-500 mt-0.5 shrink-0" />
                  <div class="min-w-0 flex-1">
                    <span class="text-[10px] uppercase font-bold text-slate-400 block">CUADRILLA ASIGNADA</span>
                    <span
                      class="font-semibold text-slate-900 line-clamp-2 break-words leading-snug block"
                      :title="ticketActual.tecnico_nombre || 'Por asignar'"
                    >
                      {{ ticketActual.tecnico_nombre || 'Por asignar' }}
                    </span>
                    <span v-if="fechaHoraProgSaneada" class="text-[11px] font-mono text-sky-700 mt-0.5 block">
                      📅 {{ fechaHoraProgSaneada }}
                    </span>
                  </div>
                </div>
                <span class="inline-flex items-center gap-1 text-[11px] font-semibold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-full border border-slate-200 shrink-0 whitespace-nowrap">
                  <span>{{ personalRequerido }} Requerido</span>
                </span>
              </div>

              <!-- Centro de Operaciones -->
              <div class="space-y-2.5 bg-slate-50/60 p-3.5 rounded-xl border border-slate-200/80">
                <span class="text-[10.5px] font-mono font-bold uppercase tracking-wider text-slate-400 block">
                  CENTRO DE OPERACIONES
                </span>

                <!-- Vista Solo Lectura: TECNICO -->
                <div
                  v-if="rolActual === 'TECNICO'"
                  class="p-3 rounded-xl bg-slate-50 border border-slate-200 text-center text-xs text-slate-700 shadow-2xs"
                >
                  <div class="font-bold flex items-center justify-center gap-1.5">
                    <span>Orden Asignada · Solo Lectura</span>
                  </div>
                  <div class="text-[11px] text-slate-500 mt-1">
                    Consulte la ficha técnica, bitácora de novedades y mapa. El reporte operativo lo gestiona Soporte / Programación.
                  </div>
                </div>

                <!-- Vista Solo Lectura: BODEGA -->
                <div
                  v-else-if="rolActual === 'BODEGA'"
                  class="p-3 rounded-xl bg-orange-50/60 border border-orange-200/80 text-center text-xs text-slate-700 shadow-2xs"
                >
                  <div class="font-bold text-orange-900">Despacho de Bodega · Solo Lectura</div>
                  <div class="text-[11px] text-slate-600 mt-1">
                    Ficha técnica completa de la orden para alistamiento de materiales y verificación logística.
                  </div>
                </div>

                <!-- Operación Estándar -->
                <template v-else>
                  <!-- Subsanar Evidencias -->
                  <button
                    v-if="esRechazoEvidencias && authStore.can('subsanar')"
                    type="button"
                    @click="abrirAccion('subsanar')"
                    class="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 shadow-sm transition-all cursor-pointer active:scale-95"
                  >
                    <span>Subsanar Evidencias</span>
                  </button>

                  <!-- Agendar / Reprogramar Visita -->
                  <button
                    v-if="esEstadoProgramable && authStore.can('programar')"
                    type="button"
                    @click="solicitarProgramar"
                    :class="claseBotonProgramar"
                    class="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-white shadow-sm transition-all active:scale-[0.99] cursor-pointer"
                  >
                    <Calendar class="w-4 h-4" />
                    <span>{{ textoBotonProgramar }}</span>
                  </button>

                  <!-- Estado Programado -->
                  <template v-else-if="estadoNorm === 'PROGRAMADO'">
                    <button
                      v-if="authStore.can('editar')"
                      type="button"
                      :disabled="enviandoAccion"
                      @click="cambiarEstado('Auditar')"
                      class="w-full inline-flex items-center justify-center gap-2 px-4 py-3 rounded-xl text-xs sm:text-[13px] font-bold text-white bg-orange-600 hover:bg-orange-700 disabled:opacity-50 shadow-md shadow-orange-500/20 transition-all active:scale-[0.99] cursor-pointer"
                    >
                      <CheckCircle2 class="w-4 h-4" />
                      <span>Enviar a Auditoría</span>
                    </button>

                    <button
                      v-if="authStore.can('editar') && estadoVisita !== 'Confirmada'"
                      type="button"
                      :disabled="enviandoAccion"
                      @click="ejecutarConfirmarVisita"
                      class="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 shadow-sm transition-all cursor-pointer active:scale-95"
                    >
                      <CheckCircle2 class="w-4 h-4" />
                      <span>Confirmar Visita</span>
                    </button>
                  </template>

                  <!-- Estado Auditar -->
                  <template v-else-if="estadoNorm === 'AUDITAR'">
                    <button
                      v-if="authStore.can('aprobarAuditoria')"
                      type="button"
                      :disabled="enviandoAccion"
                      @click="cambiarEstado('Cerrado')"
                      class="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2.5 rounded-xl text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 shadow-sm transition-all cursor-pointer active:scale-95"
                    >
                      <CheckCircle2 class="w-4 h-4" />
                      <span>{{ puntosDisplay > 0 ? 'Aprobar & Liquidar' : 'Aprobar Cierre' }}</span>
                    </button>
                    <div
                      v-else
                      class="p-3 rounded-xl bg-amber-50 border border-amber-200 text-center text-xs text-amber-900 shadow-2xs"
                    >
                      <div class="font-bold">En Revisión por Auditoría</div>
                      <div class="text-[11px] text-amber-700 mt-1">
                        Intervención registrada en campo. Auditoría validará los puntos.
                      </div>
                    </div>
                  </template>

                  <!-- Estado Cerrado -->
                  <div
                    v-else-if="estadoNorm === 'CERRADO'"
                    class="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-center text-xs text-emerald-900 shadow-2xs"
                  >
                    <div class="font-bold">Ticket Finalizado y Liquidado</div>
                    <div class="text-[11px] text-emerald-700 mt-1 font-bold">
                      {{ puntosDisplay > 0 ? `+${puntosDisplay} pts otorgados` : '0 pts (Regla #7)' }}
                    </div>
                  </div>
                </template>

                <!-- Botón Celeste: Ver Bitácora de Eventos -->
                <button
                  type="button"
                  @click="abrirTabTrazabilidad"
                  class="w-full inline-flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold text-sky-700 bg-sky-50/80 hover:bg-sky-100 border border-sky-200/80 shadow-2xs transition-all cursor-pointer active:scale-95 whitespace-nowrap"
                >
                  <span class="flex items-center gap-1.5">
                    <History class="w-4 h-4 text-sky-600" />
                    <span>Ver Bitácora de Eventos</span>
                  </span>
                  <span class="px-2 py-0.2 rounded-full text-[10px] font-mono font-bold bg-white text-sky-700 border border-sky-200">
                    {{ detalleAsignaciones.length }} eventos
                  </span>
                </button>

                <!-- Enlaces Discretos: Novedad · Posponer · Cancelar Ticket -->
                <div
                  v-if="mostrarEnlacesOperativos"
                  class="pt-2 border-t border-slate-200/80 flex items-center justify-center gap-3 text-xs font-medium text-center flex-wrap"
                >
                  <button
                    v-if="estadoNorm === 'PROGRAMADO' && rolActual !== 'BODEGA'"
                    type="button"
                    @click="abrirAccion('novedad')"
                    class="text-amber-700 hover:text-amber-900 hover:underline transition-colors cursor-pointer"
                  >
                    Novedad
                  </button>
                  <span
                    v-if="estadoNorm === 'PROGRAMADO' && rolActual !== 'BODEGA' && authStore.can('editar')"
                    class="text-slate-300"
                  >
                    •
                  </span>
                  <button
                    v-if="estadoNorm === 'PROGRAMADO' && authStore.can('editar')"
                    type="button"
                    @click="abrirAccion('posponer')"
                    class="text-slate-600 hover:text-slate-900 hover:underline transition-colors cursor-pointer"
                  >
                    Posponer
                  </button>
                  <span
                    v-if="estadoNorm === 'PROGRAMADO' && authStore.can('cancelar') && estadoNorm !== 'CANCELADO'"
                    class="text-slate-300"
                  >
                    •
                  </span>
                  <button
                    v-if="!['CERRADO', 'CANCELADO'].includes(estadoNorm) && authStore.can('cancelar')"
                    type="button"
                    @click="abrirAccion('cancelar')"
                    class="text-rose-600 hover:text-rose-800 hover:underline transition-colors cursor-pointer"
                  >
                    Cancelar Ticket
                  </button>
                </div>
              </div>

              <!-- Resumen Operativo & Regla #7 -->
              <div class="flex-1 bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 flex flex-col justify-between gap-2.5">
                <div class="flex items-center justify-between gap-2 pb-1.5 border-b border-slate-200/70">
                  <span class="text-[10.5px] font-mono font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 min-w-0">
                    <span class="truncate">RESUMEN OPERATIVO &amp; REGLA #7</span>
                  </span>
                  <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-white text-slate-700 border border-slate-200 uppercase shrink-0 whitespace-nowrap">
                    {{ tipoServicioDisplay }}
                  </span>
                </div>

                <div class="grid grid-cols-2 gap-2 text-[11px]">
                  <div class="bg-white p-2 rounded-lg border border-slate-200/70">
                    <span class="text-[10px] text-slate-400 uppercase font-bold block">ESTADO ORDEN</span>
                    <span class="font-semibold text-slate-800">
                      {{ formatearEstadoLegible(ticketActual.estado) }}
                    </span>
                  </div>
                  <div class="bg-white p-2 rounded-lg border border-slate-200/70">
                    <span class="text-[10px] text-slate-400 uppercase font-bold block">LIQUIDACIÓN BAREMO</span>
                    <span v-if="puntosDisplay > 0" class="font-mono font-bold text-emerald-700">
                      +{{ puntosDisplay }} pts Liquidables
                    </span>
                    <span v-else class="font-semibold text-amber-800">Excluido (Regla #7)</span>
                  </div>
                </div>

                <p class="text-[10.5px] text-slate-500 leading-relaxed m-0">
                  {{
                    puntosDisplay > 0
                      ? 'Los puntos certificados se acreditarán a la cuadrilla al aprobar auditoría.'
                      : 'Las órdenes internas o sin puntaje no suman bonificación ni conteo en liquidación técnica.'
                  }}
                  {{ esRetiro ? ' Incluye reingreso de material retirado a Bodega.' : '' }}
                </p>
              </div>
            </div>
          </div>
        </div>

        <!-- 5. Tab 2: Bitácora de Eventos -->
        <div
          v-else
          class="p-4 sm:p-5 overflow-y-auto flex-1 min-h-0 space-y-4 bg-slate-50/30 custom-scrollbar"
        >
          <div class="flex items-center justify-between pb-3 border-b border-slate-200/80 gap-2 flex-wrap">
            <div>
              <h2 class="text-xs sm:text-sm font-bold text-slate-800 flex items-center gap-1.5 m-0">
                <History class="w-4 h-4 text-sky-600" />
                <span>Bitácora Cronológica de Eventos e Intervenciones</span>
              </h2>
              <p class="text-[11px] text-slate-500 mt-0.5 m-0">
                Historial secuencial de asignaciones, novedades de visita, evidencias y auditorías.
              </p>
            </div>
            <div class="flex items-center gap-2 shrink-0">
              <button
                type="button"
                @click="cargarDetalleTicket(true)"
                :disabled="cargandoDetalle"
                class="px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                {{ cargandoDetalle ? 'Actualizando...' : 'Refrescar' }}
              </button>
              <button
                type="button"
                @click="tabActiva = 'ficha'"
                class="inline-flex items-center gap-1 text-xs font-semibold text-sky-700 hover:text-sky-800 bg-white hover:bg-sky-50 px-3 py-1.5 rounded-lg border border-sky-200 shadow-2xs transition-colors cursor-pointer"
              >
                <span>&larr; Volver a Ficha Técnica</span>
              </button>
            </div>
          </div>

          <div
            v-if="cargandoDetalle && detalleAsignaciones.length === 0 && detalleCambios.length === 0"
            class="py-8 text-center rounded-xl border border-dashed border-slate-200 bg-white text-slate-500 text-xs"
          >
            Cargando bitácora de trazabilidad...
          </div>

          <div
            v-else-if="errorDetalle"
            class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center justify-between gap-3"
          >
            <span>{{ errorDetalle }}</span>
            <button
              type="button"
              @click="cargarDetalleTicket(true)"
              class="px-3 py-1 rounded-lg bg-white border border-rose-300 text-rose-700 font-bold text-[11px] cursor-pointer shrink-0"
            >
              Reintentar
            </button>
          </div>

          <template v-else>
            <div
              v-if="detalleAsignaciones.length === 0"
              class="p-6 text-center rounded-xl border border-dashed border-slate-200 bg-white text-slate-400 text-xs"
            >
              Sin asignaciones ni eventos operativos registrados todavía.
            </div>

            <div v-else class="space-y-3">
              <div
                v-for="(asig, idx) in detalleAsignaciones"
                :key="asig.asignacion_id || idx"
                class="bg-white border border-slate-200/90 hover:border-slate-300 rounded-xl p-3.5 shadow-2xs space-y-2"
              >
                <div class="flex items-center justify-between gap-2 flex-wrap pb-2 border-b border-slate-100">
                  <div class="flex items-center gap-2 flex-wrap">
                    <span
                      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-xs font-bold border"
                      :class="obtenerBadgeEvento(asig.evento).clases"
                    >
                      <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEvento(asig.evento).punto"></span>
                      <span>{{ obtenerBadgeEvento(asig.evento).etiqueta }}</span>
                    </span>
                    <span
                      v-if="asig.estado_visita"
                      class="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700 border border-slate-200"
                    >
                      {{ asig.estado_visita }}
                    </span>
                    <span class="text-[10px] text-slate-400 font-mono">#{{ idx + 1 }}</span>
                  </div>
                  <span class="text-[11px] font-mono text-slate-500">
                    {{ formatearFechaRegistro(asig.fecha_registro) }}
                  </span>
                </div>

                <div class="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  <div class="flex items-center gap-1.5 text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100">
                    <HardHat class="w-4 h-4 text-slate-400 shrink-0" />
                    <div class="min-w-0">
                      <span class="text-[10px] uppercase font-bold text-slate-400 block">Cuadrilla</span>
                      <strong class="text-slate-900 truncate block">{{ asig.tecnico_nombre || 'Sin cuadrilla asignada' }}</strong>
                    </div>
                  </div>
                  <div
                    v-if="sanearFechaYmd(asig.fecha_programada) || sanearHoraHm(asig.hora_programada)"
                    class="flex items-center gap-1.5 text-slate-700 bg-slate-50 p-2 rounded-lg border border-slate-100"
                  >
                    <Calendar class="w-4 h-4 text-slate-400 shrink-0" />
                    <div>
                      <span class="text-[10px] uppercase font-bold text-slate-400 block">Agenda Operativa</span>
                      <span class="font-mono font-bold text-slate-800">
                        {{ formatearAgenda(asig.fecha_programada, asig.hora_programada) }}
                      </span>
                    </div>
                  </div>
                </div>

                <div
                  v-if="asig.observacion"
                  class="p-2.5 rounded-lg bg-amber-50/70 border-l-3 border-amber-400 text-xs text-slate-800 font-medium"
                >
                  <span class="italic">"{{ asig.observacion }}"</span>
                </div>

                <div class="pt-1 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-400">
                  <span>
                    Registrado por:
                    <strong class="font-semibold text-slate-700">{{ asig.creado_por || 'Sistema' }}</strong>
                  </span>
                  <span class="font-mono text-[10px]">{{ asig.ticket_id || ticketActual.ticket_id }}</span>
                </div>
              </div>
            </div>

            <!-- Acordeón Registro de Cambios -->
            <details class="rounded-xl border border-slate-200 bg-white overflow-hidden">
              <summary class="px-3.5 py-2.5 cursor-pointer font-bold text-xs text-slate-700 flex items-center justify-between select-none bg-slate-50/80">
                <span>Auditoría de Cambios del Sistema ({{ detalleCambios.length }})</span>
                <span class="text-[10px] text-slate-400 font-normal">Ver / ocultar</span>
              </summary>
              <div class="px-3.5 pb-3 pt-1 space-y-2 border-t border-slate-200 bg-white text-xs">
                <div v-if="detalleCambios.length === 0" class="text-[11px] text-slate-400 py-2">
                  Sin registros de cambio asociados.
                </div>
                <div
                  v-for="(chg, cIdx) in detalleCambios"
                  :key="chg.cambio_id || chg.id || cIdx"
                  class="py-2 border-b border-slate-100 last:border-b-0 space-y-1"
                >
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold border"
                      :class="obtenerBadgeEvento(chg.accion).clases"
                    >
                      {{ obtenerBadgeEvento(chg.accion).etiqueta }}
                    </span>
                    <span class="text-[10px] font-mono text-slate-400">
                      {{ formatearFechaRegistro(chg.fecha) }} · {{ chg.usuario_email || 'Sistema' }}
                    </span>
                  </div>
                  <div v-if="chg.campo" class="text-[11px] text-slate-600">
                    Campo <strong class="text-slate-800">{{ chg.campo }}</strong>:
                    <span class="text-slate-400">{{ chg.valor_anterior || '—' }}</span> →
                    <span class="text-slate-900 font-semibold">{{ chg.valor_nuevo || '—' }}</span>
                  </div>
                  <div v-if="chg.detalle" class="text-[11px] text-slate-500">{{ chg.detalle }}</div>
                </div>
              </div>
            </details>
          </template>
        </div>

        <!-- 6. Footer limpio -->
        <footer class="px-5 py-3 bg-slate-50/90 border-t border-slate-100 flex items-center justify-end shrink-0">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-700 hover:text-slate-900 bg-white hover:bg-slate-100 border border-slate-300 shadow-2xs transition-colors focus:outline-none focus:ring-2 focus:ring-slate-300 cursor-pointer active:scale-95"
          >
            Cerrar <span class="text-[10px] text-slate-400 ml-0.5 font-normal">(Esc)</span>
          </button>
        </footer>
      </main>
    </div>

    <!-- SUB-MODAL ESTRUCTURADO PARA ACCIONES M5B (POSPONER / NOVEDAD / SUBSANAR / CANCELAR) -->
    <div
      v-if="accionActiva && ticketActual"
      class="fixed inset-0 z-[9650] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3"
      @click.self="cerrarAccion"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden font-mono text-xs">
        <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h4 class="font-bold text-sm text-slate-900 m-0">{{ tituloAccionActiva }}</h4>
            <p class="text-[10px] text-slate-500 m-0">{{ ticketNumero }} · {{ nombreEntidad }}</p>
          </div>
          <button
            type="button"
            @click="cerrarAccion"
            class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 cursor-pointer"
          >
            ✕
          </button>
        </div>

        <form @submit.prevent="confirmarAccionActiva" class="p-5 space-y-3.5">
          <!-- POSPONER / EN ESPERA -->
          <template v-if="accionActiva === 'posponer'">
            <div class="space-y-2">
              <label class="block text-[10px] font-bold uppercase text-slate-500">Tipo de pausa</label>
              <label
                class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer"
                :class="!formAccion.seAsistio ? 'border-orange-400 bg-orange-50/50' : 'border-slate-200'"
              >
                <input type="radio" :value="false" v-model="formAccion.seAsistio" class="mt-0.5" />
                <div>
                  <span class="font-bold text-slate-900 block">Posponer (sin desplazamiento)</span>
                  <span class="text-[10px] text-slate-500">Estado destino: POSPONER</span>
                </div>
              </label>
              <label
                class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer"
                :class="formAccion.seAsistio ? 'border-amber-400 bg-amber-50/50' : 'border-slate-200'"
              >
                <input type="radio" :value="true" v-model="formAccion.seAsistio" class="mt-0.5" />
                <div>
                  <span class="font-bold text-slate-900 block">En Espera (visita parcial con avance)</span>
                  <span class="text-[10px] text-slate-500">Estado destino: EN_ESPERA</span>
                </div>
              </label>
            </div>

            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Motivo obligatorio *</label>
              <textarea
                v-model="formAccion.motivo"
                rows="3"
                required
                placeholder="Describe el motivo de la posposición o espera..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 outline-none"
              ></textarea>
            </div>

            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Fecha sugerida (opcional)</label>
              <input
                v-model="formAccion.fechaSugerida"
                type="date"
                class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 outline-none"
              />
            </div>
          </template>

          <!-- NOVEDAD DE VISITA -->
          <template v-else-if="accionActiva === 'novedad'">
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Descripción de la novedad *</label>
              <textarea
                v-model="formAccion.motivo"
                rows="3"
                required
                placeholder="Ej: Cliente no contesta, acceso restringido, lluvia en zona..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-amber-500 outline-none"
              ></textarea>
            </div>
          </template>

          <!-- SUBSANAR EVIDENCIAS -->
          <template v-else-if="accionActiva === 'subsanar'">
            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Observación de subsanación *</label>
              <textarea
                v-model="formAccion.motivo"
                rows="3"
                required
                placeholder="Describe las correcciones o soportes adjuntados..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 outline-none"
              ></textarea>
            </div>

            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Adjuntar evidencia (JPG, PNG, WEBP, PDF ≤ 5 MB)
              </label>
              <input
                type="file"
                accept=".jpg,.jpeg,.png,.webp,.pdf"
                @change="seleccionarArchivoSubsanar"
                class="w-full text-[11px] file:mr-2 file:px-3 file:py-1.5 file:rounded-lg file:border-0 file:bg-sky-50 file:text-sky-700 file:font-bold"
              />
              <span v-if="archivoSubsanar" class="text-[10px] text-emerald-700 block mt-1">
                Archivo listo: {{ archivoSubsanar.name }}
              </span>
            </div>

            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                URL adicional (opcional, https://)
              </label>
              <input
                v-model="formAccion.evidenciasUrl"
                type="url"
                placeholder="https://..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 outline-none"
              />
            </div>
          </template>

          <!-- CANCELAR -->
          <template v-else-if="accionActiva === 'cancelar'">
            <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
              <strong>Atención:</strong> Cancelar esta orden cambia su estado a <strong>Cancelado</strong> y revierte sus puntos de liquidación a <strong>0</strong>.
            </div>

            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                Motivo de cancelación administrativa *
              </label>
              <textarea
                v-model="formAccion.motivo"
                rows="3"
                required
                placeholder="Indica la justificación administrativa..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-rose-500 outline-none"
              ></textarea>
            </div>

            <label class="flex items-center gap-2 text-[11px] text-slate-700 cursor-pointer">
              <input type="checkbox" v-model="formAccion.confirmacionExplicita" />
              <span>Confirmo que deseo cancelar definitivamente esta orden.</span>
            </label>
          </template>

          <div v-if="errorAccion" class="px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
            {{ errorAccion }}
          </div>

          <div class="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
            <button
              type="button"
              :disabled="enviandoAccion"
              @click="cerrarAccion"
              class="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
            >
              Volver
            </button>
            <button
              type="submit"
              :disabled="enviandoAccion"
              class="px-4 py-2 rounded-xl text-white font-bold cursor-pointer disabled:opacity-50"
              :class="accionActiva === 'cancelar' ? 'bg-rose-600 hover:bg-rose-700' : 'bg-[#0B132B] hover:bg-[#1B284F]'"
            >
              {{ enviandoAccion ? 'Procesando...' : textoBotonAccion }}
            </button>
          </div>
        </form>
      </div>
    </div>

    <MiniMapaModal
      :visible="miniMapaAbierto"
      :coordenadas="coordenadasValidas"
      :titulo="nombreEntidad"
      :subtitulo="ticketNumero"
      @close="miniMapaAbierto = false"
    />

    <ModalAsignar
      :visible="modalAsignarLocalAbierto"
      :ticket="(ticketActual as Ticket)"
      @close="modalAsignarLocalAbierto = false"
      @asignado="onAsignadoLocal"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, getCurrentInstance, onMounted, onBeforeUnmount } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import {
  encolarAccionOffline,
  esErrorDeRed,
  useOfflineQueue,
  type OfflineActionType,
} from '@/services/offlineQueue'
import { formatearEstadoLegible, normalizarPrioridad } from '@/utils/ticketDisplay'
import { obtenerBadgeEvento, extraerListaEvidencias, sanitizarUrlEvidencia } from '@/utils/eventDisplay'
import MiniMapaModal from '@/components/modals/MiniMapaModal.vue'
import EvidenceGallery from '@/components/modals/EvidenceGallery.vue'
import ModalAsignar from '@/components/modals/ModalAsignar.vue'
import type { Ticket } from '@/types'
import {
  Wrench,
  Calendar,
  CheckCircle2,
  Upload,
  FileText,
  History,
  Building2,
  MapPin,
  Phone,
  Copy,
  Package,
  HardHat,
  Hourglass
} from 'lucide-vue-next'

type TipoAccionModal = 'posponer' | 'novedad' | 'subsanar' | 'cancelar' | null

interface MaterialChip {
  nombre: string
  cantidad: number
  unidad?: string
  tipo?: string
  esRetiro?: boolean
}

const MAX_FILE_BYTES = 5 * 1024 * 1024
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])

const props = defineProps<{
  visible: boolean
  ticket: Ticket | null
}>()

const emit = defineEmits(['close', 'actualizar', 'actualizado', 'programar'])
const instance = getCurrentInstance()
const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()
const { refreshForUser } = useOfflineQueue()

const tabActiva = ref<'ficha' | 'bitacora'>('ficha')
const miniMapaAbierto = ref(false)
const modalAsignarLocalAbierto = ref(false)
const enviandoAccion = ref(false)

// Estado detalle / trazabilidad (M5A)
const cargandoDetalle = ref(false)
const errorDetalle = ref('')
const detalleTicket = ref<Record<string, any> | null>(null)
const detalleAsignaciones = ref<any[]>([])
const detalleCambios = ref<any[]>([])

// Estado subida evidencias
const subiendoEvidencia = ref(false)
const errorEvidencia = ref('')
const inputEvidenciaRef = ref<HTMLInputElement | null>(null)

// Estado sub-modal estructurado (M5B)
const accionActiva = ref<TipoAccionModal>(null)
const errorAccion = ref('')
const archivoSubsanar = ref<File | null>(null)
const formAccion = ref({
  motivo: '',
  seAsistio: false,
  fechaSugerida: '',
  evidenciasUrl: '',
  confirmacionExplicita: false
})

// Ticket fusionado (prop + detalleTicket cuando llega del backend)
const ticketActual = computed<Record<string, any> | null>(() => {
  if (!props.ticket && !detalleTicket.value) return null
  return { ...(props.ticket || {}), ...(detalleTicket.value || {}) }
})

const rolActual = computed(() => authStore.rolActivo)
const ticketNumero = computed(() => String(ticketActual.value?.numero_ticket || ticketActual.value?.ticket_id || ''))
const nombreEntidad = computed(() => String(ticketActual.value?.entidad_nombre || ticketActual.value?.cliente_nombre || 'Entidad sin nombre'))
const nombreActividad = computed(() => String(ticketActual.value?.actividad_nombre || ticketActual.value?.actividad || 'Mantenimiento'))
const actividadIdDisplay = computed(() => String(ticketActual.value?.actividad_id || '').trim())
const direccionDisplay = computed(() => String(ticketActual.value?.direccion_servicio || ticketActual.value?.direccion || '').trim())
const telefonoDisplay = computed(() => String(ticketActual.value?.telefono || '').trim())
const personalRequerido = computed(() => Math.max(1, Number(ticketActual.value?.personal_requerido || 1)))
const puntosDisplay = computed(() => Number(ticketActual.value?.puntos_otorgados ?? ticketActual.value?.puntos ?? 0))

const tipoServicioDisplay = computed(() => {
  const raw = String(ticketActual.value?.tipo_servicio || 'CLIENTE').trim().toUpperCase()
  return raw === 'INFRA' ? 'INFRAESTRUCTURA' : raw
})

// --- Saneamiento de fechas/horas Excel/Sheets ---
function sanearFechaYmd(raw?: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s || s.startsWith('1899-') || s.startsWith('1900-01-00')) return ''
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return s
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) {
    if (s.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(s)) {
      const d = new Date(s)
      if (!isNaN(d.getTime())) {
        return d.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
      }
    }
    return s.slice(0, 10)
  }
  return s
}

function sanearHoraHm(raw?: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return ''
  if (s.startsWith('1899-') || s.startsWith('1900-') || /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s)) {
    const d = new Date(s)
    if (isNaN(d.getTime())) return ''
    return d
      .toLocaleTimeString('en-GB', {
        timeZone: 'America/Bogota',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
      })
      .replace(/^24:/, '00:')
  }
  if (s.includes('1899-')) return ''
  const m = s.match(/^(\d{1,2}):(\d{2})(?::\d{2})?$/)
  if (m) return `${m[1].padStart(2, '0')}:${m[2]}`
  return s
}

function formatearFechaRegistro(raw?: unknown): string {
  const s = String(raw ?? '').trim()
  if (!s) return '—'
  if (s.startsWith('1899-')) return sanearHoraHm(s) || '—'
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(s) && (s.endsWith('Z') || /[+-]\d{2}:?\d{2}$/.test(s))) {
    const d = new Date(s)
    if (!isNaN(d.getTime())) {
      const ymd = d.toLocaleDateString('en-CA', { timeZone: 'America/Bogota' })
      const hm = d
        .toLocaleTimeString('en-GB', {
          timeZone: 'America/Bogota',
          hour: '2-digit',
          minute: '2-digit',
          hour12: false,
        })
        .replace(/^24:/, '00:')
      return `${ymd} ${hm}`
    }
  }
  if (/^\d{4}-\d{2}-\d{2}[T ]\d{2}:\d{2}/.test(s)) {
    return s.replace('T', ' ').slice(0, 16)
  }
  return s
}

function formatearAgenda(fecha?: unknown, hora?: unknown): string {
  const f = sanearFechaYmd(fecha)
  const h = sanearHoraHm(hora)
  if (f && h) return `${f} ${h}`
  return f || h || ''
}

const fechaCreacionFmt = computed(() => {
  const f = sanearFechaYmd(ticketActual.value?.fecha_creacion)
  return f || formatearFechaRegistro(ticketActual.value?.fecha_creacion)
})

const fechaHoraProgSaneada = computed(() =>
  formatearAgenda(ticketActual.value?.fecha_programada, ticketActual.value?.hora_programada)
)

const coordenadasValidas = computed<{ lat: number; lng: number } | undefined>(() => {
  const raw = ticketActual.value?.coordenadas
  if (!raw) return undefined
  if (typeof raw === 'object' && raw.lat != null && raw.lng != null) {
    const lat = Number(raw.lat)
    const lng = Number(raw.lng)
    if (Number.isFinite(lat) && Number.isFinite(lng) && (lat !== 0 || lng !== 0)) {
      return { lat, lng }
    }
  }
  if (typeof raw === 'string') {
    const s = raw.trim()
    try {
      const parsed = JSON.parse(s)
      if (parsed && parsed.lat != null && parsed.lng != null) {
        return { lat: Number(parsed.lat), lng: Number(parsed.lng) }
      }
    } catch {}
    const m = s.match(/^\s*(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)\s*$/)
    if (m) return { lat: Number(m[1]), lng: Number(m[2]) }
  }
  return undefined
})

// --- Estado / Stepper / Banners ---
const estadoNorm = computed(() =>
  String(ticketActual.value?.estado || 'Creado')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase()
    .replace(/\s+/g, '_')
)

const pasosCiclo = [
  { key: 'Creado', label: 'Creado', txtClass: 'text-blue-700', dotClass: 'bg-blue-600', dotRingClass: 'bg-blue-600 ring-blue-100' },
  { key: 'Programado', label: 'Programado', txtClass: 'text-indigo-700', dotClass: 'bg-indigo-600', dotRingClass: 'bg-indigo-600 ring-indigo-100' },
  { key: 'Pendiente', label: 'Pendiente', txtClass: 'text-amber-800', dotClass: 'bg-amber-600', dotRingClass: 'bg-amber-600 ring-amber-100' },
  { key: 'Auditar', label: 'Auditar', txtClass: 'text-purple-700', dotClass: 'bg-purple-600', dotRingClass: 'bg-purple-600 ring-purple-100' },
  { key: 'Cerrado', label: 'Cerrado', txtClass: 'text-emerald-700', dotClass: 'bg-emerald-600', dotRingClass: 'bg-emerald-600 ring-emerald-100' },
]

const pasoActualIdx = computed(() => {
  const est = estadoNorm.value
  if (est === 'CREADO') return 0
  if (est === 'PROGRAMADO' || est === 'EN_RUTA') return 1
  if (['PENDIENTE', 'PENDIENTE_REPROGRAMACION', 'EN_ESPERA', 'POSPONER'].includes(est)) return 2
  if (['AUDITAR', 'AUDITORIA', 'REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(est)) return 3
  if (est === 'CERRADO') return 4
  return 0
})

const pasoActualMeta = computed(() => pasosCiclo[pasoActualIdx.value] || pasosCiclo[0])

const etiquetaEstadoExtendido = computed(() => {
  const map: Record<string, string> = {
    PENDIENTE_REPROGRAMACION: 'Pendiente de Reprogramación',
    EN_ESPERA: 'En Espera',
    POSPONER: 'Pospuesto',
    REVISOR_SOPORTE: 'En Revisión Soporte',
    DEBUILT_PENDIENTE: 'Pendiente Debuilt',
  }
  return map[estadoNorm.value] || ''
})

const ultimaAsignacion = computed(() => {
  const arr = detalleAsignaciones.value
  return arr.length > 0 ? arr[arr.length - 1] : null
})

const ultimoEventoNorm = computed(() =>
  String(ultimaAsignacion.value?.evento || ticketActual.value?.ultimo_evento || '')
    .trim()
    .toUpperCase()
)

const ultimaObservacion = computed(() =>
  String(ultimaAsignacion.value?.observacion || ticketActual.value?.ultima_observacion_visita || '').trim()
)

const estadoVisita = computed(() => {
  const evVis = String(ultimaAsignacion.value?.estado_visita || ticketActual.value?.estado_visita || '').trim()
  if (evVis) return evVis
  if (ultimoEventoNorm.value === 'VISITA_CONFIRMADA') return 'Confirmada'
  return ''
})

const esAuditar = computed(() => estadoNorm.value === 'AUDITAR')
const esRechazoEvidencias = computed(
  () =>
    !esAuditar.value &&
    (['RECHAZO_EVIDENCIAS', 'RECHAZO_DOCUMENTAL'].includes(ultimoEventoNorm.value) ||
      ['REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(estadoNorm.value))
)
const esRechazoCampo = computed(
  () =>
    !esAuditar.value &&
    (['RECHAZO_REPROGRAMAR', 'RECHAZO_AUDITORIA', 'RECHAZO_ACTIVIDAD_INCOMPLETA'].includes(ultimoEventoNorm.value) ||
      estadoNorm.value === 'PENDIENTE_REPROGRAMACION')
)
const esVisitaParcial = computed(
  () =>
    !esAuditar.value &&
    (['VISITA_PARCIAL_PENDIENTE', 'POSPOSICION_PREVENTIVA'].includes(ultimoEventoNorm.value) ||
      ['EN_ESPERA', 'POSPONER'].includes(estadoNorm.value))
)

const prioInfo = computed(() => normalizarPrioridad(ticketActual.value?.prioridad))

// --- Desglose de diagnóstico, causas y solución ---
function corregirOrtografiaTecnica(str: string): string {
  if (!str) return ''
  return str
    .replace(/\bAlineacion\b/gi, 'alineación')
    .replace(/\bSenal\b/gi, 'señal')
    .replace(/\bConexion\b/gi, 'conexión')
    .replace(/\bTransmision\b/gi, 'transmisión')
    .replace(/\bConfiguracion\b/gi, 'configuración')
    .replace(/\bCalibracion\b/gi, 'calibración')
    .replace(/\bOptica\b/gi, 'óptica')
    .replace(/\bAtenuacion\b/gi, 'atenuación')
    .replace(/\bAlimentacion\b/gi, 'alimentación')
    .replace(/\bVerificacion\b/gi, 'verificación')
    .replace(/\bValidacion\b/gi, 'validación')
    .replace(/\bDiagnostico\b/gi, 'diagnóstico')
    .replace(/\bInstalacion\b/gi, 'instalación')
    .replace(/\bReparacion\b/gi, 'reparación')
    .replace(/\bSincronizacion\b/gi, 'sincronización')
    .replace(/\bElectrico\b/gi, 'eléctrico')
    .replace(/\bElectrica\b/gi, 'eléctrica')
}

const descripcionDesglosada = computed(() => {
  const raw = String(
    ticketActual.value?.motivo_falla ||
      ticketActual.value?.descripcion ||
      ticketActual.value?.diagnostico ||
      ''
  ).trim()

  if (!raw) {
    return { hayContenido: false, causas: [] as string[], observaciones: '', solucion: '', esTextoPlano: true }
  }

  const cMatch = raw.match(/CAUSA:\s*([\s\S]*?)(?=\r?\n(?:PROCEDIMIENTO|REPORTE|OBSERVACIONES|OBS|SOLUCION):|$)/i)
  const rMatch = raw.match(/(?:REPORTE|OBSERVACIONES|OBS|SINTOMA):\s*([\s\S]*?)(?=\r?\n(?:PROCEDIMIENTO|SOLUCION):|$)/i)
  const pMatch = raw.match(/PROCEDIMIENTO:\s*([\s\S]*?)(?=\r?\nSOLUCION:|$)/i)
  const sMatch = raw.match(/SOLUCION:\s*([\s\S]*?)$/i)

  if (!cMatch && !pMatch && !rMatch && !sMatch) {
    return {
      hayContenido: true,
      causas: [] as string[],
      observaciones: corregirOrtografiaTecnica(raw),
      solucion: String(ticketActual.value?.solucion || '').trim(),
      esTextoPlano: true,
    }
  }

  const causas =
    cMatch && cMatch[1].trim()
      ? cMatch[1]
          .split(/[,;]+/)
          .map(c => corregirOrtografiaTecnica(c.trim()))
          .filter(Boolean)
      : []

  let obs = rMatch ? rMatch[1].trim() : ''
  if (!obs && pMatch) {
    const pTxt = pMatch[1].trim()
    const oMatch = pTxt.match(/Obs:\s*([\s\S]*)$/i)
    if (oMatch) {
      obs = oMatch[1].trim()
    } else {
      obs = pTxt
        .replace(/^RETIRO BODEGA:\s*Se retirarán materiales[^|]*\|?\s*/i, '')
        .replace(/^Sin materiales requeridos\s*\|?\s*/i, '')
        .replace(/^Materiales:\s*[^|]*\|?\s*/i, '')
        .replace(/^Intervención técnica en sitio\s*\|?\s*/i, '')
        .replace(/^Orden de retiro de materiales en sitio\s*\|?\s*/i, '')
        .replace(/^RETIRO BODEGA:\s*/i, '')
        .trim()
    }
  }
  obs = corregirOrtografiaTecnica(obs)

  const solRaw = (sMatch ? sMatch[1].trim() : '') || String(ticketActual.value?.solucion || '').trim()
  const solucion = corregirOrtografiaTecnica(solRaw)

  return { hayContenido: true, causas, observaciones: obs, solucion, esTextoPlano: false }
})

const esSolucionPendiente = computed(() => {
  const sol = descripcionDesglosada.value.solucion
  return !sol || /pendiente/i.test(sol)
})

// --- Parseo de Materiales ---
function parsearMateriales(raw: unknown): MaterialChip[] {
  if (!raw) return []
  if (Array.isArray(raw)) {
    return raw
      .map(item => {
        if (!item) return null
        if (typeof item === 'string') {
          const m = item.match(/^(.*?)(?:\s*[x×]\s*(\d+))?$/i)
          return {
            nombre: m ? m[1].trim() : item.trim(),
            cantidad: m && m[2] ? Number(m[2]) : 1,
          }
        }
        const esRet = Boolean(
          item.es_retiro ||
            String(item.id || '').toUpperCase() === 'RETIRO-BODEGA' ||
            String(item.unidad || '').toUpperCase() === 'RETIRO'
        )
        return {
          nombre: String(item.nombre || item.material || item.item || item.descripcion || '').trim(),
          cantidad: Number(item.cantidad || item.cant || item.qty || 1),
          unidad: item.unidad ? String(item.unidad).trim() : '',
          tipo: item.tipo ? String(item.tipo).trim().toUpperCase() : '',
          esRetiro: esRet,
        }
      })
      .filter((x): x is MaterialChip => Boolean(x && x.nombre))
  }
  if (typeof raw === 'string') {
    const str = raw.trim()
    if (!str || str === '[]' || str === 'null') return []
    if (str.startsWith('[') || str.startsWith('{')) {
      try {
        const parsed = JSON.parse(str)
        return parsearMateriales(Array.isArray(parsed) ? parsed : [parsed])
      } catch {
        try {
          const sanitized = str.replace(/&quot;/g, '"').replace(/[“”]/g, '"').replace(/'/g, '"')
          const parsed = JSON.parse(sanitized)
          return parsearMateriales(Array.isArray(parsed) ? parsed : [parsed])
        } catch {}
      }
    }
    return str
      .split(/[\n,;]+/)
      .map(s => s.trim())
      .filter(Boolean)
      .map(s => {
        const m = s.match(/^(.*?)(?:\s*[x×]\s*(\d+))?$/i)
        return {
          nombre: m ? m[1].trim() : s,
          cantidad: m && m[2] ? Number(m[2]) : 1,
        }
      })
  }
  return []
}

const materialesLista = computed(() => parsearMateriales(ticketActual.value?.materiales))

const esRetiro = computed(() => {
  const desc = String(ticketActual.value?.motivo_falla || ticketActual.value?.descripcion || '')
  const act = String(ticketActual.value?.actividad_nombre || ticketActual.value?.actividad || '')
  return Boolean(
    ticketActual.value?.es_retiro ||
      /RETIRO BODEGA/i.test(desc) ||
      /DESINSTAL/i.test(act) ||
      materialesLista.value.some(m => m.esRetiro)
  )
})

// --- Permisos y Botones Centro de Operaciones ---
const puedeSubirEvidencia = computed(() => rolActual.value !== 'BODEGA')
const puedeOperarVisita = computed(() => !['TECNICO', 'BODEGA'].includes(rolActual.value))

const esEstadoProgramable = computed(() =>
  ['CREADO', 'PENDIENTE', 'PENDIENTE_REPROGRAMACION', 'EN_ESPERA', 'POSPONER'].includes(estadoNorm.value)
)

const textoBotonProgramar = computed(() => {
  if (
    estadoNorm.value === 'PENDIENTE_REPROGRAMACION' ||
    ['RECHAZO_REPROGRAMAR', 'RECHAZO_ACTIVIDAD_INCOMPLETA'].includes(ultimoEventoNorm.value)
  ) {
    return 'Reprogramar Visita'
  }
  if (ultimoEventoNorm.value === 'VISITA_PARCIAL_PENDIENTE' || ['EN_ESPERA', 'POSPONER'].includes(estadoNorm.value)) {
    return 'Reagendar Visita'
  }
  return 'Agendar Visita'
})

const claseBotonProgramar = computed(() => {
  if (estadoNorm.value === 'PENDIENTE_REPROGRAMACION') return 'bg-rose-600 hover:bg-rose-700'
  if (estadoNorm.value === 'PENDIENTE') return 'bg-amber-600 hover:bg-amber-700'
  return 'bg-blue-600 hover:bg-blue-700'
})

const mostrarEnlacesOperativos = computed(() => {
  if (['TECNICO', 'BODEGA'].includes(rolActual.value)) return false
  const hayNovedad = estadoNorm.value === 'PROGRAMADO'
  const hayPosponer = estadoNorm.value === 'PROGRAMADO' && authStore.can('editar')
  const hayCancelar = !['CERRADO', 'CANCELADO'].includes(estadoNorm.value) && authStore.can('cancelar')
  return hayNovedad || hayPosponer || hayCancelar
})

const evidenciasCombinadas = computed(() => {
  const fuentes: string[] = []
  if (detalleTicket.value?.evidencias_url) {
    fuentes.push(...extraerListaEvidencias(detalleTicket.value.evidencias_url).map(i => i.url))
  }
  if (props.ticket?.evidencias_urls) {
    fuentes.push(...extraerListaEvidencias(props.ticket.evidencias_urls).map(i => i.url))
  }
  for (const a of detalleAsignaciones.value) {
    if (a?.evidencias_url) {
      fuentes.push(...extraerListaEvidencias(a.evidencias_url).map(i => i.url))
    }
  }
  return fuentes
})

const tituloAccionActiva = computed(() => {
  switch (accionActiva.value) {
    case 'posponer':
      return 'Posponer / En Espera'
    case 'novedad':
      return 'Registrar Novedad de Visita'
    case 'subsanar':
      return 'Subsanar Evidencias'
    case 'cancelar':
      return 'Cancelar Orden Administrativamente'
    default:
      return ''
  }
})

const textoBotonAccion = computed(() => {
  switch (accionActiva.value) {
    case 'posponer':
      return formAccion.value.seAsistio ? 'Pasar a En Espera' : 'Confirmar Posposición'
    case 'novedad':
      return 'Registrar Novedad'
    case 'subsanar':
      return 'Enviar Subsanación'
    case 'cancelar':
      return 'Confirmar Cancelación'
    default:
      return 'Guardar'
  }
})

function onKeydownEscape(ev: KeyboardEvent) {
  if (ev.key !== 'Escape' || !props.visible) return
  if (modalAsignarLocalAbierto.value) {
    modalAsignarLocalAbierto.value = false
    return
  }
  if (miniMapaAbierto.value) {
    miniMapaAbierto.value = false
    return
  }
  if (accionActiva.value) {
    cerrarAccion()
    return
  }
  emit('close')
}

onMounted(() => {
  window.addEventListener('keydown', onKeydownEscape)
})
onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydownEscape)
})

watch(
  () => [props.visible, props.ticket?.ticket_id] as const,
  ([vis, id]) => {
    if (vis && id) {
      tabActiva.value = 'ficha'
      accionActiva.value = null
      modalAsignarLocalAbierto.value = false
      errorEvidencia.value = ''
      detalleTicket.value = null
      detalleAsignaciones.value = []
      detalleCambios.value = []
      cargarDetalleTicket(false)
    }
  },
  { immediate: true }
)

async function cargarDetalleTicket(forzar = false) {
  if (!props.ticket?.ticket_id) return
  if (cargandoDetalle.value && !forzar) return
  cargandoDetalle.value = true
  errorDetalle.value = ''
  try {
    const res = await api.getTicketDetalle(props.ticket.ticket_id)
    detalleTicket.value = res.ticket || null
    detalleAsignaciones.value = Array.isArray(res.asignaciones) ? res.asignaciones : []
    detalleCambios.value = Array.isArray(res.cambios) ? res.cambios : []
  } catch (err: any) {
    errorDetalle.value = err?.message || 'No fue posible cargar la trazabilidad del ticket.'
  } finally {
    cargandoDetalle.value = false
  }
}

function abrirTabTrazabilidad() {
  tabActiva.value = 'bitacora'
  if (detalleAsignaciones.value.length === 0 && !cargandoDetalle.value) {
    cargarDetalleTicket(true)
  }
}

function solicitarProgramar() {
  if (!ticketActual.value) return
  const tieneListener = Boolean(instance?.vnode?.props?.onProgramar)
  if (tieneListener) {
    emit('programar', ticketActual.value)
  } else {
    modalAsignarLocalAbierto.value = true
  }
}

function onAsignadoLocal() {
  modalAsignarLocalAbierto.value = false
  notificarYRefrescar(`Orden ${ticketNumero.value} reprogramada correctamente.`)
}

function leerArchivoABase64(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => {
      const res = String(reader.result || '')
      const commaIdx = res.indexOf(',')
      resolve(commaIdx >= 0 ? res.slice(commaIdx + 1) : res)
    }
    reader.onerror = () => reject(new Error('No se pudo leer el archivo seleccionado.'))
    reader.readAsDataURL(file)
  })
}

function validarArchivoCliente(file: File): string | null {
  if (!ALLOWED_MIMES.has(file.type)) {
    return 'Tipo de archivo no permitido. Usa JPG, PNG, WEBP o PDF.'
  }
  if (file.size > MAX_FILE_BYTES) {
    return 'El archivo supera el límite máximo de 5 MB.'
  }
  return null
}

async function manejarArchivoEvidencia(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0]
  if (!file || !props.ticket) return

  errorEvidencia.value = ''
  const errVal = validarArchivoCliente(file)
  if (errVal) {
    errorEvidencia.value = errVal
    input.value = ''
    return
  }

  subiendoEvidencia.value = true
  try {
    const base64 = await leerArchivoABase64(file)
    await api.subirEvidenciaTicket(props.ticket.ticket_id, {
      nombre: file.name,
      mime: file.type,
      base64
    })
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: `Evidencia "${file.name}" cargada correctamente.` } }))
    await cargarDetalleTicket(true)
    teleopsStore.invalidateAfterMutation('tickets')
  } catch (err: any) {
    errorEvidencia.value = err?.message || 'Error al subir la evidencia.'
  } finally {
    subiendoEvidencia.value = false
    if (inputEvidenciaRef.value) inputEvidenciaRef.value.value = ''
  }
}

function abrirAccion(tipo: Exclude<TipoAccionModal, null>) {
  accionActiva.value = tipo
  errorAccion.value = ''
  archivoSubsanar.value = null
  formAccion.value = {
    motivo: tipo === 'subsanar' ? 'Evidencias subsanadas y verificadas' : '',
    seAsistio: false,
    fechaSugerida: '',
    evidenciasUrl: '',
    confirmacionExplicita: false
  }
}

function cerrarAccion() {
  if (enviandoAccion.value) return
  accionActiva.value = null
  errorAccion.value = ''
  archivoSubsanar.value = null
}

function seleccionarArchivoSubsanar(ev: Event) {
  const input = ev.target as HTMLInputElement
  const file = input.files?.[0] || null
  errorAccion.value = ''
  if (!file) {
    archivoSubsanar.value = null
    return
  }
  const errVal = validarArchivoCliente(file)
  if (errVal) {
    errorAccion.value = errVal
    archivoSubsanar.value = null
    input.value = ''
    return
  }
  archivoSubsanar.value = file
}

function notificarYRefrescar(mensaje: string) {
  teleopsStore.invalidateAfterMutation('tickets')
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje } }))
  window.dispatchEvent(new CustomEvent('teleops:refrescar'))
  emit('actualizar', props.ticket)
  emit('actualizado', props.ticket)
  emit('close')
}

function encolarOfflineSiEsRed(
  err: unknown,
  tipo: OfflineActionType,
  payload: Record<string, any>
): boolean {
  const emailUsuario = authStore.usuario?.email || ''
  if (!props.ticket || !emailUsuario || !esErrorDeRed(err)) {
    return false
  }
  encolarAccionOffline(emailUsuario, {
    tipo,
    ticketId: props.ticket.ticket_id,
    numeroTicket: props.ticket.numero_ticket,
    payload,
  })
  refreshForUser(emailUsuario)
  accionActiva.value = null
  window.dispatchEvent(
    new CustomEvent('teleops:toast', {
      detail: { mensaje: 'Sin conexión: acción guardada en cola offline para sincronizar' },
    })
  )
  emit('close')
  return true
}

async function confirmarAccionActiva() {
  if (!props.ticket || !accionActiva.value || enviandoAccion.value) return
  errorAccion.value = ''
  const motivo = formAccion.value.motivo.trim()
  if (!motivo) {
    errorAccion.value = 'Debes ingresar un motivo u observación.'
    return
  }

  if (accionActiva.value === 'cancelar' && !formAccion.value.confirmacionExplicita) {
    errorAccion.value = 'Marca la casilla de confirmación explícita para cancelar.'
    return
  }

  let payloadPosponer: {
    estadoDestino: 'POSPONER' | 'EN_ESPERA'
    seAsistio: boolean
    motivoPendiente: string
  } | null = null

  enviandoAccion.value = true
  try {
    if (accionActiva.value === 'novedad') {
      await api.registrarNovedadVisita(props.ticket.ticket_id, motivo)
      accionActiva.value = null
      notificarYRefrescar(`Novedad registrada en ${ticketNumero.value}.`)
    } else if (accionActiva.value === 'posponer') {
      const estadoDestino = formAccion.value.seAsistio ? 'EN_ESPERA' : 'POSPONER'
      const motivoFinal = formAccion.value.fechaSugerida
        ? `${motivo} (Fecha sugerida: ${formAccion.value.fechaSugerida})`
        : motivo
      payloadPosponer = {
        estadoDestino,
        seAsistio: formAccion.value.seAsistio,
        motivoPendiente: motivoFinal,
      }
      await api.posponerTicket(props.ticket.ticket_id, payloadPosponer)
      props.ticket.estado = estadoDestino as any
      accionActiva.value = null
      notificarYRefrescar(`Orden actualizada a ${formatearEstadoLegible(estadoDestino)}.`)
    } else if (accionActiva.value === 'subsanar') {
      const urlsSubsanadas: string[] = []
      if (archivoSubsanar.value) {
        const base64 = await leerArchivoABase64(archivoSubsanar.value)
        const up = await api.subirEvidenciaTicket(props.ticket.ticket_id, {
          nombre: archivoSubsanar.value.name,
          mime: archivoSubsanar.value.type,
          base64
        })
        if (up?.url) urlsSubsanadas.push(up.url)
      }
      if (formAccion.value.evidenciasUrl.trim()) {
        const urlSegura = sanitizarUrlEvidencia(formAccion.value.evidenciasUrl)
        if (!urlSegura) {
          errorAccion.value = 'La URL de evidencia debe iniciar por https:// o /uploads/.'
          return
        }
        urlsSubsanadas.push(urlSegura)
      }
      await api.subsanarTicket(props.ticket.ticket_id, {
        observacion: motivo,
        evidenciasUrl: urlsSubsanadas.length > 0 ? urlsSubsanadas.join('\n') : undefined
      })
      props.ticket.estado = 'Auditar'
      accionActiva.value = null
      notificarYRefrescar(`Evidencias subsanadas. Orden devuelta a ${formatearEstadoLegible('Auditar')}.`)
    } else if (accionActiva.value === 'cancelar') {
      await api.cancelarTicket(props.ticket.ticket_id, motivo)
      props.ticket.estado = 'Cancelado' as any
      props.ticket.puntos = 0
      accionActiva.value = null
      notificarYRefrescar(`Orden ${ticketNumero.value} cancelada.`)
    }
  } catch (err: any) {
    if (accionActiva.value === 'novedad' && encolarOfflineSiEsRed(err, 'registrarNovedadVisita', { motivo })) {
      return
    }
    if (accionActiva.value === 'posponer' && payloadPosponer && encolarOfflineSiEsRed(err, 'posponerTicket', payloadPosponer)) {
      return
    }
    errorAccion.value = err?.message || 'Error ejecutando la acción operativa.'
  } finally {
    enviandoAccion.value = false
  }
}

async function ejecutarConfirmarVisita() {
  if (!props.ticket || enviandoAccion.value) return
  enviandoAccion.value = true
  const observacion = 'Visita confirmada desde SmartHub'
  try {
    await api.confirmarVisita(props.ticket.ticket_id, observacion)
    notificarYRefrescar(`Visita confirmada en orden ${ticketNumero.value}.`)
  } catch (err: any) {
    if (encolarOfflineSiEsRed(err, 'confirmarVisita', { observacion })) {
      return
    }
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al confirmar visita' } }))
  } finally {
    enviandoAccion.value = false
  }
}

function copiarTelefono(tel: string) {
  navigator.clipboard?.writeText(tel).catch(() => {})
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Teléfono copiado: ' + tel } }))
}

async function cambiarEstado(nuevoEstado: string) {
  if (!props.ticket || enviandoAccion.value) return
  enviandoAccion.value = true
  const prevEstado = props.ticket.estado
  props.ticket.estado = nuevoEstado as any
  teleopsStore.upsertTickets([props.ticket], true)
  const payloadAuditar = {
    solucion: props.ticket.solucion,
    procedimiento: props.ticket.procedimiento,
  }
  try {
    if (nuevoEstado === 'Auditar') {
      await api.marcarAuditar(props.ticket.ticket_id, payloadAuditar)
    } else if (nuevoEstado === 'Cerrado') {
      await api.aprobarTicket(props.ticket.ticket_id, {
        feedback: props.ticket.solucion,
        puntos: props.ticket.puntos
      })
    }
    notificarYRefrescar(`Orden ${ticketNumero.value} actualizada a ${formatearEstadoLegible(nuevoEstado)}.`)
  } catch (err: any) {
    props.ticket.estado = prevEstado
    teleopsStore.upsertTickets([props.ticket], true)
    if (nuevoEstado === 'Auditar' && encolarOfflineSiEsRed(err, 'marcarAuditar', payloadAuditar)) {
      return
    }
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Error actualizando estado: ' + (err?.message || 'Error de red') } }))
  } finally {
    enviandoAccion.value = false
  }
}
</script>
