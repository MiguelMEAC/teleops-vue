<template>
  <Teleport to="body">
    <div
      v-if="visible && ticket"
      class="fixed inset-0 z-[9550] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4"
      @click.self="$emit('close')"
    >
      <div
        class="w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200/80 overflow-hidden flex flex-col relative text-slate-800 font-sans text-left max-h-[92vh] min-h-0"
        role="dialog"
        aria-modal="true"
        :aria-label="`Despachar ${ticket.numero_ticket || ticket.ticket_id}`"
      >
        <!-- 1. HEADER -->
        <header class="px-4 sm:px-6 py-3 sm:py-4 border-b border-slate-100 flex items-center justify-between gap-2 sm:gap-4 bg-white shrink-0">
          <div class="flex items-center gap-2.5 sm:gap-3 min-w-0">
            <div class="w-9 h-9 sm:w-10 sm:h-10 rounded-xl bg-orange-50 border border-orange-200 text-[#FF5E14] flex items-center justify-center shrink-0">
              <span class="material-symbols-outlined text-[20px] sm:text-2xl text-[#FF5E14]">send_to_mobile</span>
            </div>
            <div class="min-w-0">
              <div class="flex items-center gap-2 flex-wrap">
                <h2 class="text-sm sm:text-lg font-bold text-slate-900 tracking-tight leading-none m-0">
                  Despachar {{ ticket.numero_ticket || ticket.ticket_id }}
                </h2>
                <span
                  class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold border"
                  :class="estadoBadge.clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="estadoBadge.punto"></span>
                  {{ estadoBadge.etiqueta }}
                </span>
                <span
                  class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-lg text-xs font-mono font-semibold border shadow-2xs"
                  :class="slaInfo.clases"
                  :title="slaInfo.titulo"
                >
                  <span class="w-2 h-2 rounded-full" :class="slaInfo.punto"></span>
                  <span>{{ slaInfo.dias }}d</span>
                </span>
              </div>
              <p class="text-xs sm:text-sm text-slate-500 mt-1 flex items-center gap-1.5 flex-wrap m-0">
                <span class="font-medium text-slate-800 truncate">{{ ticket.cliente_nombre }}</span>
                <span class="text-slate-300">·</span>
                <span class="inline-flex items-center gap-1 text-slate-600 font-medium shrink-0">
                  <span>📍</span>
                  <span>{{ ticket.zona || 'Sin Zona' }}</span>
                </span>
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2 shrink-0">
            <span class="max-sm:hidden inline-flex items-center text-[10.5px] font-mono text-slate-400 bg-slate-50 border border-slate-200 px-2 py-0.5 rounded-md">
              Ctrl+Enter ↵
            </span>
            <button
              type="button"
              @click="$emit('close')"
              class="w-9 h-9 flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer text-base font-semibold"
              title="Cerrar ventana (Esc)"
              aria-label="Cerrar"
            >
              ✕
            </button>
          </div>
        </header>

        <!-- 2. LAYOUT 2 COLUMNAS (7 : 5) -->
        <div class="grid grid-cols-1 lg:grid-cols-12 flex-1 min-h-0 overflow-y-auto divide-y lg:divide-y-0 lg:divide-x divide-slate-100">
          <!-- COLUMNA IZQUIERDA (7 cols) -->
          <div class="lg:col-span-7 p-4 sm:p-6 space-y-4 bg-white lg:overflow-y-auto">
            <!-- RESUMEN DEL SERVICIO -->
            <section class="rounded-xl border border-slate-200/80 p-3.5 sm:p-4 bg-slate-50/50 space-y-2.5 sm:space-y-3 shadow-2xs">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <span class="text-xs font-bold uppercase tracking-wider text-slate-500">Resumen del Servicio</span>
                <div class="flex items-center gap-2 shrink-0">
                  <span
                    class="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs border"
                    :class="prioridadInfo.clases"
                  >
                    <span class="w-1.5 h-1.5 rounded-full" :class="prioridadInfo.punto"></span>
                    Prioridad {{ prioridadInfo.etiqueta }}
                  </span>
                  <span class="px-2 py-0.5 rounded-md text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-200 font-mono">
                    {{ puntosTexto }}
                  </span>
                </div>
              </div>

              <div class="text-xs text-slate-600 space-y-2">
                <span class="font-semibold text-slate-900 block text-sm leading-snug">
                  {{ actividadTitulo }}
                </span>

                <!-- Causa / Falla extraída de motivo_falla -->
                <div v-if="causasFalla.length > 0" class="flex items-center gap-1.5 flex-wrap">
                  <span
                    v-for="(causa, idx) in causasFalla"
                    :key="idx"
                    class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-900 border border-amber-200 shadow-2xs"
                  >
                    {{ causa }}
                  </span>
                </div>

                <!-- Observación / Diagnóstico / Descripción -->
                <div
                  v-if="observacionServicio"
                  class="p-2.5 rounded-lg bg-white border border-slate-200/90 text-xs text-slate-700 leading-relaxed shadow-2xs"
                >
                  <span class="text-[10px] font-bold text-slate-400 uppercase tracking-wide block mb-0.5">
                    Observación / Síntoma:
                  </span>
                  {{ observacionServicio }}
                </div>
              </div>

              <!-- Materiales y Equipos precargados -->
              <div v-if="materialesLista.length > 0 || materialTextoPlano" class="pt-2.5 border-t border-slate-200/60">
                <div class="flex items-center justify-between text-xs mb-2">
                  <span class="font-semibold text-slate-700 flex items-center gap-1.5">
                    <span class="material-symbols-outlined text-[15px] text-slate-400">inventory_2</span>
                    Materiales y Equipos precargados
                  </span>
                  <button
                    v-if="materialesLista.length > 3"
                    type="button"
                    @click="mostrarTodosMateriales = !mostrarTodosMateriales"
                    class="text-sky-700 hover:text-sky-800 font-semibold cursor-pointer text-[11px] flex items-center gap-0.5"
                  >
                    <span>{{ mostrarTodosMateriales ? 'Ocultar detalle' : `Ver los ${materialesLista.length} ítems` }}</span>
                    <span class="material-symbols-outlined text-[14px]">
                      {{ mostrarTodosMateriales ? 'expand_less' : 'expand_more' }}
                    </span>
                  </button>
                  <span v-else-if="materialesLista.length > 0" class="font-mono text-[10px] text-slate-400 font-semibold">
                    {{ materialesLista.length }} {{ materialesLista.length === 1 ? 'ítem' : 'ítems' }}
                  </span>
                </div>

                <!-- Chips azules (máx 3 visibles por defecto) -->
                <div v-if="materialesLista.length > 0" class="flex flex-wrap gap-1.5">
                  <span
                    v-for="(mat, idx) in materialesVisibles"
                    :key="idx"
                    class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-sky-50/70 border border-sky-200 text-xs text-slate-800 shadow-2xs"
                  >
                    <span class="w-1.5 h-1.5 rounded-full bg-blue-500 shrink-0"></span>
                    <span class="font-medium uppercase">{{ mat.nombre }}</span>
                    <span class="font-mono text-slate-500 text-[11px]">({{ mat.cantidad }} {{ mat.unidad }})</span>
                  </span>
                </div>

                <!-- Texto plano fallback si materiales es string libre -->
                <div
                  v-else-if="materialTextoPlano"
                  class="p-2 rounded-lg border border-slate-200 bg-white text-xs text-slate-700 font-mono truncate"
                >
                  {{ materialTextoPlano }}
                </div>

                <!-- Lista desplegable completa (> 3 ítems) -->
                <div
                  v-if="mostrarTodosMateriales && materialesLista.length > 3"
                  class="mt-2.5 space-y-1 text-xs bg-white rounded-lg p-2.5 border border-slate-200 text-slate-600 max-h-36 overflow-y-auto shadow-2xs"
                >
                  <div
                    v-for="(mat, idx) in materialesLista"
                    :key="idx"
                    class="flex justify-between items-center py-1"
                    :class="{ 'border-b border-slate-100': idx < materialesLista.length - 1 }"
                  >
                    <span class="truncate pr-2 font-medium uppercase">{{ mat.nombre }}</span>
                    <strong class="text-slate-800 font-mono whitespace-nowrap shrink-0">
                      {{ mat.cantidad }} {{ mat.unidad }}
                    </strong>
                  </div>
                </div>
              </div>
            </section>

            <!-- FECHA Y HORARIO DE ATENCIÓN -->
            <section class="space-y-3">
              <div class="flex items-center justify-between">
                <label class="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[16px] text-blue-600">schedule</span>
                  Fecha y Horario de Atención
                </label>
                <span class="text-[11px] text-slate-400">Hora local (GMT-5)</span>
              </div>

              <!-- Botones rápidos Hoy / Mañana + Input Date -->
              <div class="grid grid-cols-2 sm:grid-cols-3 gap-2">
                <button
                  type="button"
                  @click="fecha = hoyISO"
                  class="py-2 px-3 rounded-xl text-xs text-center transition cursor-pointer"
                  :class="fecha === hoyISO
                    ? 'border-2 border-sky-600 bg-sky-50 font-semibold text-sky-700 shadow-xs'
                    : 'border border-slate-200 hover:border-slate-300 bg-white font-medium text-slate-700'"
                >
                  Hoy
                </button>
                <button
                  type="button"
                  @click="fecha = mananaISO"
                  class="py-2 px-3 rounded-xl text-xs text-center transition cursor-pointer"
                  :class="fecha === mananaISO
                    ? 'border-2 border-sky-600 bg-sky-50 font-semibold text-sky-700 shadow-xs'
                    : 'border border-slate-200 hover:border-slate-300 bg-white font-medium text-slate-700'"
                >
                  Mañana <span class="text-[11px] opacity-80">({{ mananaHumana }})</span>
                </button>
                <div class="col-span-2 sm:col-span-1">
                  <input
                    v-model="fecha"
                    type="date"
                    class="w-full h-full min-h-[36px] py-1.5 px-2.5 text-xs font-medium border border-slate-200 rounded-xl text-slate-700 focus:ring-2 focus:ring-sky-100 focus:border-sky-600 outline-none bg-white"
                  />
                </div>
              </div>

              <!-- 3 Tarjetas clicables de franja horaria -->
              <div class="grid grid-cols-3 gap-2">
                <button
                  v-for="franja in franjasHorarias"
                  :key="franja.id"
                  type="button"
                  @click="franjaSeleccionada = franja.id"
                  class="py-2.5 px-2.5 sm:px-3 rounded-xl text-left transition cursor-pointer"
                  :class="franjaSeleccionada === franja.id
                    ? 'border-2 border-[#FF5E14] bg-orange-50/60 shadow-xs'
                    : 'border border-slate-200 hover:border-orange-300 bg-white'"
                >
                  <div
                    class="text-[11px] font-medium flex items-center gap-1"
                    :class="franjaSeleccionada === franja.id ? 'text-[#FF5E14]' : 'text-slate-500'"
                  >
                    <span
                      class="material-symbols-outlined text-[14px]"
                      :class="franja.iconColor"
                    >
                      {{ franja.icon }}
                    </span>
                    <span>{{ franja.titulo }}</span>
                  </div>
                  <div class="text-xs font-bold text-slate-900 mt-0.5">{{ franja.subtitulo }}</div>
                </button>
              </div>
            </section>

            <!-- INDICACIONES DE VISITA -->
            <section class="space-y-2">
              <div class="flex items-center justify-between gap-2">
                <label
                  for="modalAsignarIndicaciones"
                  class="text-xs font-bold uppercase tracking-wider text-slate-600 flex items-center gap-1.5"
                >
                  <span class="material-symbols-outlined text-[16px] text-slate-500">notes</span>
                  Indicaciones de Visita
                </label>
                <span class="text-[10px] font-mono text-slate-400 shrink-0">{{ indicaciones.length }} / 500 car.</span>
              </div>

              <textarea
                id="modalAsignarIndicaciones"
                ref="indicacionesRef"
                v-model="indicaciones"
                rows="2"
                maxlength="500"
                placeholder="Agrega instrucciones especiales para la llegada del técnico..."
                class="w-full p-2.5 text-xs text-slate-800 border border-slate-200 rounded-xl focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition placeholder:text-slate-400 outline-none resize-none leading-relaxed bg-white"
              ></textarea>

              <div class="flex items-center gap-1.5 flex-wrap text-xs">
                <span class="max-sm:hidden text-[11px] text-slate-400 font-medium mr-0.5">Sugerencias:</span>
                <button
                  v-for="sug in sugerenciasRapidas"
                  :key="sug"
                  type="button"
                  @click="agregarSugerencia(sug)"
                  class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs transition cursor-pointer whitespace-nowrap"
                >
                  + {{ sug }}
                </button>
              </div>
            </section>
          </div>

          <!-- COLUMNA DERECHA (5 cols): ASIGNAR CUADRILLA -->
          <div class="lg:col-span-5 p-4 sm:p-6 space-y-4 bg-slate-50/40 lg:overflow-y-auto">
            <!-- Header Asignar Cuadrilla + Badge -->
            <div class="space-y-1.5">
              <div class="flex items-center justify-between gap-2">
                <div>
                  <h3 class="text-xs font-bold uppercase tracking-wider text-slate-600 m-0">Asignar Cuadrilla</h3>
                  <p class="text-[11px] text-slate-500 mt-0.5 m-0">
                    Dotación requerida: {{ personalRequerido }} {{ personalRequerido === 1 ? 'técnico' : 'técnicos' }}
                  </p>
                </div>
                <div
                  class="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border shrink-0"
                  :class="tecnicoId
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-rose-50 text-rose-700 border-rose-200'"
                >
                  <span
                    class="w-1.5 h-1.5 rounded-full mr-1.5"
                    :class="tecnicoId ? 'bg-emerald-500' : 'bg-rose-500'"
                  ></span>
                  <span>{{ tecnicoId ? '1 técnico asignado' : '0 técnicos asignados' }}</span>
                </div>
              </div>

              <div
                v-if="tecnicoSeleccionado && !esTecnicoEnZona(tecnicoSeleccionado)"
                class="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-1 flex items-center gap-1.5 shadow-2xs"
              >
                <span class="material-symbols-outlined text-[13px] text-amber-600 shrink-0">location_off</span>
                <span class="truncate flex-1 font-medium">
                  Técnico fuera de zona ({{ zonaTicket }}). Valide desplazamiento.
                </span>
              </div>
            </div>

            <!-- Buscador Rápido -->
            <div class="relative">
              <span class="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none text-slate-400">
                <span class="material-symbols-outlined text-[17px]">search</span>
              </span>
              <input
                v-model="busquedaTecnico"
                type="text"
                placeholder="Buscar por nombre o especialidad..."
                class="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-200 rounded-xl text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-600 transition shadow-2xs"
              />
            </div>

            <!-- Sección Sugerido en {{ ticket.zona }} -->
            <div class="space-y-2">
              <div class="flex items-center justify-between text-xs text-slate-500">
                <span class="font-medium flex items-center gap-1 min-w-0 truncate">
                  <span class="material-symbols-outlined text-[15px] text-emerald-600 shrink-0">verified</span>
                  <span class="truncate">Sugerido en {{ zonaTicket }}</span>
                </span>
                <span
                  class="text-[11px] font-medium px-2 py-0.5 rounded-full border shrink-0"
                  :class="hayCoincidenciaZona
                    ? 'text-emerald-600 bg-emerald-50 border-emerald-200/80'
                    : 'text-amber-700 bg-amber-50 border-amber-200'"
                >
                  {{ hayCoincidenciaZona ? 'En Zona' : 'Sugerido' }}
                </span>
              </div>

              <div v-if="tecnicosSugeridosFiltrados.length > 0" class="space-y-2 max-h-64 overflow-y-auto pr-0.5">
                <div
                  v-for="tec in tecnicosSugeridosFiltrados"
                  :key="tec.tecnico_id"
                  @click="seleccionarTecnico(tec.tecnico_id)"
                  class="group relative rounded-xl bg-white p-3.5 transition cursor-pointer select-none"
                  :class="tecnicoId === tec.tecnico_id
                    ? 'border-2 border-blue-600 shadow-sm'
                    : 'border border-slate-200 hover:border-slate-300'"
                >
                  <div class="flex items-start justify-between gap-2.5">
                    <div class="flex items-center gap-2.5 min-w-0 flex-1">
                      <div class="w-10 h-10 rounded-xl bg-slate-900 text-white font-bold text-xs flex items-center justify-center shrink-0 shadow-xs">
                        {{ obtenerIniciales(tec.nombre) }}
                      </div>
                      <div class="min-w-0 flex-1">
                        <h4 class="text-xs font-bold text-slate-900 truncate m-0">{{ tec.nombre }}</h4>
                        <div class="flex items-center gap-1 text-[11px] text-slate-500 mt-0.5 truncate">
                          <span class="text-blue-600 font-medium truncate">
                            {{ especialidadTecnico(tec) }}
                          </span>
                          <span>•</span>
                          <span class="text-slate-400 font-mono shrink-0">{{ tec.tecnico_id }}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      @click.stop="seleccionarTecnico(tec.tecnico_id)"
                      class="h-8 px-2.5 rounded-lg text-xs font-semibold border transition flex items-center gap-1 shrink-0 cursor-pointer"
                      :class="tecnicoId === tec.tecnico_id
                        ? 'bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200'
                        : 'bg-slate-100 text-slate-700 hover:bg-blue-50 hover:text-blue-700 border-slate-200'"
                    >
                      <span>{{ tecnicoId === tec.tecnico_id ? '✓ Asignado' : 'Asignar' }}</span>
                    </button>
                  </div>

                  <div class="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] text-slate-500">
                    <span class="flex items-center gap-1.5 text-emerald-600 font-medium">
                      <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                      <span>Disponible para atención</span>
                    </span>
                    <span class="font-mono text-slate-500 truncate max-w-[130px]">
                      {{ tec.telefono || zonaTecnico(tec) || '5.0 ★' }}
                    </span>
                  </div>
                </div>
              </div>

              <div
                v-else
                class="p-3 text-center text-xs text-slate-400 italic bg-white rounded-xl border border-dashed border-slate-200"
              >
                No se encontraron técnicos sugeridos con "{{ busquedaTecnico }}".
              </div>
            </div>

            <!-- Sección colapsable: Ver otros técnicos disponibles (N) -->
            <div class="pt-1">
              <button
                type="button"
                @click="mostrarOtrosTecnicos = !mostrarOtrosTecnicos"
                class="w-full py-2 px-3 text-xs font-medium text-slate-600 hover:text-slate-900 bg-white hover:bg-slate-100 rounded-xl border border-slate-200 transition flex items-center justify-between cursor-pointer"
              >
                <span class="flex items-center gap-1.5">
                  <span class="material-symbols-outlined text-[16px] text-slate-400">group</span>
                  <span>Ver otros técnicos disponibles ({{ otrosTecnicosFiltrados.length }})</span>
                </span>
                <span class="material-symbols-outlined text-[16px] text-slate-400">
                  {{ otrosExpandido ? 'expand_less' : 'expand_more' }}
                </span>
              </button>

              <div
                v-if="otrosExpandido"
                class="mt-2 space-y-1.5 max-h-56 overflow-y-auto pr-0.5"
              >
                <div
                  v-if="otrosTecnicosFiltrados.length === 0"
                  class="p-3 text-center text-xs text-slate-400 italic bg-white rounded-xl border border-dashed border-slate-200"
                >
                  No hay otros técnicos disponibles.
                </div>

                <div
                  v-for="tec in otrosTecnicosFiltrados"
                  :key="tec.tecnico_id"
                  @click="seleccionarTecnico(tec.tecnico_id)"
                  class="flex items-center justify-between p-2.5 rounded-xl border transition cursor-pointer select-none text-xs"
                  :class="tecnicoId === tec.tecnico_id
                    ? 'border-blue-500 bg-blue-50/60 shadow-2xs'
                    : 'border-slate-200 bg-white hover:border-slate-300'"
                >
                  <div class="flex items-center gap-2.5 min-w-0 flex-1">
                    <div
                      class="w-8 h-8 rounded-lg font-semibold text-xs flex items-center justify-center shrink-0"
                      :class="tecnicoId === tec.tecnico_id ? 'bg-slate-900 text-white' : 'bg-slate-200 text-slate-700'"
                    >
                      {{ obtenerIniciales(tec.nombre) }}
                    </div>
                    <div class="min-w-0 flex-1">
                      <div class="font-bold text-slate-800 truncate">{{ tec.nombre }}</div>
                      <div class="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 min-w-0">
                        <span class="truncate max-w-[100px]">{{ especialidadTecnico(tec) }}</span>
                        <span class="text-slate-300 shrink-0">·</span>
                        <span
                          class="truncate"
                          :class="esTecnicoEnZona(tec) ? 'text-emerald-700 font-medium' : 'text-amber-700 font-medium'"
                        >
                          {{ zonaTecnico(tec) || 'General' }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    @click.stop="seleccionarTecnico(tec.tecnico_id)"
                    class="text-[11px] font-semibold px-2.5 py-1 rounded-lg border transition shrink-0 ml-2 whitespace-nowrap cursor-pointer"
                    :class="tecnicoId === tec.tecnico_id
                      ? 'bg-blue-600 text-white border-blue-600'
                      : 'bg-slate-50 text-slate-600 hover:text-blue-700 border-slate-200 hover:bg-sky-50 hover:border-sky-200'"
                  >
                    {{ tecnicoId === tec.tecnico_id ? '✓ Asignado' : 'Asignar' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- 3. FOOTER -->
        <footer class="px-4 sm:px-6 py-3 sm:py-3.5 bg-slate-50 border-t border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-2.5 sm:gap-3 shrink-0">
          <div class="flex items-center gap-2 text-xs text-slate-600 min-w-0 flex-1 w-full sm:w-auto overflow-hidden">
            <span
              class="w-2 h-2 rounded-full shrink-0"
              :class="tecnicoId ? 'bg-emerald-500' : 'bg-rose-500'"
            ></span>
            <span v-if="tecnicoId" class="truncate min-w-0">
              Programado para:
              <strong class="text-slate-900 font-semibold">{{ resumenFechaHora }}</strong>
              con
              <strong class="text-slate-900 font-semibold">{{ tecnicoSeleccionadoNombre }}</strong>
            </span>
            <span v-else class="text-amber-700 font-medium truncate">
              Seleccione un técnico para despachar la orden
            </span>
          </div>

          <div class="flex items-center gap-2 sm:gap-3 w-full sm:w-auto justify-end shrink-0">
            <button
              type="button"
              @click="$emit('close')"
              class="px-3.5 sm:px-4 py-2 sm:py-2.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-200/60 transition cursor-pointer whitespace-nowrap shrink-0"
            >
              Cancelar
            </button>
            <button
              type="button"
              :disabled="!puedeConfirmar"
              @click="confirmarAsignacion"
              class="px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 shadow-sm hover:shadow transition flex items-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed whitespace-nowrap shrink-0"
            >
              <span>{{ enviando ? 'Guardando Despacho...' : 'Confirmar y Notificar Cuadrilla' }}</span>
              <span class="text-[#FF5E14] font-bold">→</span>
            </button>
          </div>
        </footer>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'
import { normalizarPrioridad, obtenerBadgeEstado } from '@/utils/ticketDisplay'
import type { Ticket, Tecnico } from '@/types'

interface MaterialItem {
  nombre: string
  cantidad: number
  unidad: string
}

type FranjaId = '08:00' | '14:00' | 'inmediato'

const props = defineProps<{
  visible: boolean
  ticket: Ticket | null
}>()

const emit = defineEmits(['close', 'asignado'])

const tecnicos = ref<Tecnico[]>([])
const tecnicoId = ref('')
const fecha = ref('')
const franjaSeleccionada = ref<FranjaId>('08:00')
const indicaciones = ref('')
const busquedaTecnico = ref('')
const mostrarTodosMateriales = ref(false)
const mostrarOtrosTecnicos = ref(false)
const enviando = ref(false)
const indicacionesRef = ref<HTMLTextAreaElement | null>(null)

const sugerenciasRapidas = [
  'Llaves en portería',
  'Contactar rectora al llegar',
  'Requiere escalera 7m',
]

const franjasHorarias: Array<{
  id: FranjaId
  titulo: string
  subtitulo: string
  icon: string
  iconColor: string
}> = [
  { id: '08:00', titulo: 'Mañana', subtitulo: '8:00 AM', icon: 'light_mode', iconColor: 'text-amber-500' },
  { id: '14:00', titulo: 'Tarde', subtitulo: '2:00 PM', icon: 'wb_sunny', iconColor: 'text-amber-600' },
  { id: 'inmediato', titulo: 'Urgente', subtitulo: 'Inmediato', icon: 'bolt', iconColor: 'text-orange-600' },
]

// Fechas locales Colombia (GMT-5)
function fechaBogotaISO(offsetDias = 0): string {
  const base = new Date(Date.now() + offsetDias * 86400000)
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Bogota',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(base)
}

const hoyISO = computed(() => fechaBogotaISO(0))
const mananaISO = computed(() => fechaBogotaISO(1))

const mananaHumana = computed(() => {
  const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic']
  const [y, m, d] = mananaISO.value.split('-').map(Number)
  return `${d} ${meses[(m || 1) - 1] || ''} ${y ? '' : ''}`.trim()
})

// Normalización texto sin tildes para comparaciones de zona y búsqueda
function normTexto(val?: unknown): string {
  return String(val || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()
}

function obtenerIniciales(nombre?: string): string {
  const partes = String(nombre || '').trim().split(/\s+/).filter(Boolean)
  if (partes.length === 0) return 'TC'
  if (partes.length === 1) return partes[0].slice(0, 2).toUpperCase()
  return (partes[0][0] + partes[1][0]).toUpperCase()
}

function zonaTecnico(tec: Tecnico): string {
  const ext = tec as Tecnico & Record<string, unknown>
  return String(ext.zona_cobertura || ext.zona || tec.cuadrilla || '').trim()
}

function especialidadTecnico(tec: Tecnico): string {
  const ext = tec as Tecnico & Record<string, unknown>
  return String(ext.especialidad || tec.cuadrilla || 'Especialista en Campo').trim()
}

const zonaTicket = computed(() => String(props.ticket?.zona || 'Sin Zona').trim() || 'Sin Zona')

function esTecnicoEnZona(tec: Tecnico): boolean {
  const zTicket = normTexto(zonaTicket.value)
  if (!zTicket || zTicket === 'sin zona' || zTicket === 'general' || zTicket === 'interna') return true
  const candidatos = [
    (tec as Tecnico & Record<string, unknown>).zona_cobertura,
    (tec as Tecnico & Record<string, unknown>).zona,
    tec.cuadrilla,
  ]
    .map(normTexto)
    .filter(Boolean)
  return candidatos.some((zTec) => zTec.includes(zTicket) || zTicket.includes(zTec))
}

const tecnicosEnZonaBase = computed(() => tecnicos.value.filter((t) => esTecnicoEnZona(t)))

const hayCoincidenciaZona = computed(() => tecnicosEnZonaBase.value.length > 0)

const tecnicosSugeridosBase = computed(() => {
  if (tecnicosEnZonaBase.value.length > 0) return tecnicosEnZonaBase.value
  return tecnicos.value.length > 0 ? [tecnicos.value[0]] : []
})

const idsSugeridos = computed(() => new Set(tecnicosSugeridosBase.value.map((t) => t.tecnico_id)))

function coincideBusqueda(tec: Tecnico): boolean {
  const q = normTexto(busquedaTecnico.value)
  if (!q) return true
  const palabras = q.split(/\s+/).filter(Boolean)
  const hay = normTexto(
    `${tec.tecnico_id} ${tec.nombre} ${especialidadTecnico(tec)} ${tec.cuadrilla || ''} ${zonaTecnico(tec)}`
  )
  return palabras.every((p) => hay.includes(p))
}

const tecnicosSugeridosFiltrados = computed(() => tecnicosSugeridosBase.value.filter(coincideBusqueda))

const otrosTecnicosFiltrados = computed(() =>
  tecnicos.value.filter((t) => !idsSugeridos.value.has(t.tecnico_id) && coincideBusqueda(t))
)

const otrosExpandido = computed(() => mostrarOtrosTecnicos.value || busquedaTecnico.value.trim().length > 0)

const tecnicoSeleccionado = computed(
  () => tecnicos.value.find((t) => t.tecnico_id === tecnicoId.value) || null
)

const tecnicoSeleccionadoNombre = computed(() => tecnicoSeleccionado.value?.nombre || 'Cuadrilla')

// Badges Header
const estadoBadge = computed(() => obtenerBadgeEstado(props.ticket?.estado))

const slaInfo = computed(() => {
  const tk = props.ticket
  let dias = Number(tk?.sla_dias ?? 0)
  if ((!dias || Number.isNaN(dias)) && tk?.fecha_creacion) {
    const dt = new Date(tk.fecha_creacion)
    if (!Number.isNaN(dt.getTime())) {
      dias = Math.max(0, Math.floor((Date.now() - dt.getTime()) / 86400000))
    }
  }
  dias = Math.max(0, Math.floor(dias || 0))
  if (dias <= 2) {
    return {
      dias,
      clases: 'bg-emerald-50 text-emerald-800 border-emerald-300',
      punto: 'bg-emerald-500',
      titulo: `SLA Normal: ${dias} día(s) de espera`,
    }
  }
  if (dias <= 9) {
    return {
      dias,
      clases: 'bg-amber-50 text-amber-900 border-amber-300',
      punto: 'bg-amber-500',
      titulo: `SLA Alerta: ${dias} días de espera`,
    }
  }
  return {
    dias,
    clases: 'bg-rose-50 text-rose-900 border-rose-300 font-bold',
    punto: 'bg-rose-600',
    titulo: `SLA Crítico: ${dias} días de espera`,
  }
})

// Resumen del servicio
const prioridadInfo = computed(() => normalizarPrioridad(props.ticket?.prioridad))

const puntosTexto = computed(() => {
  const tk = props.ticket as (Ticket & Record<string, unknown>) | null
  if (!tk) return '0 Pts'
  const esInterno = String(tk.tipo_servicio || '').toUpperCase().trim() === 'INTERNO'
  const pts = esInterno ? 0 : Number(tk.puntos ?? tk.puntos_otorgados ?? 0)
  return pts > 0 ? `+${pts} Pts` : '0 Pts'
})

const actividadTitulo = computed(() => {
  const tk = props.ticket as (Ticket & Record<string, unknown>) | null
  return String(tk?.actividad || tk?.actividad_nombre || 'Actividad General').trim()
})

const personalRequerido = computed(() => {
  const tk = props.ticket as (Ticket & Record<string, unknown>) | null
  return Math.max(1, Number(tk?.personal_requerido || 1))
})

const causasFalla = computed<string[]>(() => {
  const tk = props.ticket as (Ticket & Record<string, unknown>) | null
  if (!tk) return []
  const rawFalla = tk.motivo_falla
  if (typeof rawFalla === 'string' && rawFalla.trim() && !rawFalla.trim().startsWith('[')) {
    return rawFalla
      .split(/[,;|]+/)
      .map((c) => c.trim())
      .filter(Boolean)
  }
  const desc = String(tk.descripcion || tk.diagnostico || '').trim()
  const matchCausa = desc.match(/CAUSA:\s*([\s\S]*?)(?=\r?\n(?:PROCEDIMIENTO|REPORTE|OBSERVACIONES|OBS|SOLUCION):|$)/i)
  if (matchCausa && matchCausa[1]?.trim()) {
    return matchCausa[1]
      .split(/[,;]+/)
      .map((c) => c.trim())
      .filter(Boolean)
  }
  return []
})

const observacionServicio = computed(() => {
  const tk = props.ticket as (Ticket & Record<string, unknown>) | null
  if (!tk) return ''
  const raw = String(tk.observacion || tk.diagnostico || tk.descripcion || '').trim()
  if (!raw) return ''
  const obsMatch = raw.match(/(?:REPORTE|OBSERVACIONES|OBS|SINTOMA):\s*([\s\S]*?)(?=\r?\n(?:PROCEDIMIENTO|SOLUCION):|$)/i)
  return obsMatch && obsMatch[1]?.trim() ? obsMatch[1].trim() : raw
})

// Parseo de materiales (JSON array o string)
function parsearMateriales(raw: unknown): { items: MaterialItem[]; textoPlano: string } {
  if (!raw) return { items: [], textoPlano: '' }
  if (Array.isArray(raw)) {
    const items = raw
      .map((el): MaterialItem | null => {
        if (!el) return null
        if (typeof el === 'string') {
          const m = el.match(/^(.*?)(?:\s*[x×]\s*(\d+))?$/i)
          const nom = (m ? m[1] : el).trim()
          if (!nom) return null
          return { nombre: nom, cantidad: m && m[2] ? Number(m[2]) : 1, unidad: 'UND' }
        }
        const obj = el as Record<string, unknown>
        const nombre = String(obj.variante || obj.nombre || obj.material || obj.item || obj.descripcion || '').trim()
        if (!nombre) return null
        return {
          nombre,
          cantidad: Math.max(1, Number(obj.cantidad || obj.cant || obj.qty || 1)),
          unidad: String(obj.unidad || 'UND').trim().toUpperCase(),
        }
      })
      .filter((x): x is MaterialItem => x !== null)
    return { items, textoPlano: '' }
  }
  if (typeof raw === 'string') {
    const str = raw.trim()
    if (!str || str === '[]' || str === 'null') return { items: [], textoPlano: '' }
    if (str.startsWith('[') || str.startsWith('{')) {
      try {
        const parsed = JSON.parse(str)
        return parsearMateriales(Array.isArray(parsed) ? parsed : [parsed])
      } catch {
        return { items: [], textoPlano: str }
      }
    }
    return { items: [], textoPlano: str }
  }
  return { items: [], textoPlano: '' }
}

const materialesParseados = computed(() => {
  const tk = props.ticket as (Ticket & Record<string, unknown>) | null
  return parsearMateriales(tk?.materiales)
})

const materialesLista = computed(() => materialesParseados.value.items)
const materialTextoPlano = computed(() => materialesParseados.value.textoPlano)
const materialesVisibles = computed(() => materialesLista.value.slice(0, 3))

// Resumen vivo Footer
const resumenFechaHora = computed(() => {
  const diaTexto =
    fecha.value === hoyISO.value
      ? 'Hoy'
      : fecha.value === mananaISO.value
        ? `Mañana`
        : fecha.value || 'Sin fecha'
  const franjaObj = franjasHorarias.find((f) => f.id === franjaSeleccionada.value)
  const horaTexto = franjaObj
    ? franjaObj.id === 'inmediato'
      ? 'Urgente Inmediato'
      : `${franjaObj.titulo} ${franjaObj.subtitulo}`
    : '8:00 AM'
  return `${diaTexto} · ${horaTexto}`
})

const horaEfectiva = computed(() => {
  if (franjaSeleccionada.value === 'inmediato') {
    const ahora = new Date()
    return `${String(ahora.getHours()).padStart(2, '0')}:${String(ahora.getMinutes()).padStart(2, '0')}`
  }
  return franjaSeleccionada.value
})

const puedeConfirmar = computed(() => {
  if (!props.ticket || !tecnicoId.value || !fecha.value || enviando.value) return false
  const est = String(props.ticket.estado || '').trim().toUpperCase()
  return est !== 'AUDITAR' && est !== 'CERRADO' && est !== 'CANCELADO'
})

function seleccionarTecnico(id: string) {
  tecnicoId.value = tecnicoId.value === id ? '' : id
}

function agregarSugerencia(texto: string) {
  const actual = indicaciones.value.trim()
  if (!actual) {
    indicaciones.value = texto
  } else if (!actual.includes(texto)) {
    indicaciones.value = `${actual} · ${texto}`.slice(0, 500)
  }
  indicacionesRef.value?.focus()
}

function inicializarFormulario() {
  if (!props.ticket) return
  busquedaTecnico.value = ''
  mostrarTodosMateriales.value = false
  mostrarOtrosTecnicos.value = false

  // Fecha por defecto (mañana si no tiene una futura)
  const prevFecha = String(props.ticket.fecha_programada || '').slice(0, 10)
  fecha.value = prevFecha && prevFecha >= hoyISO.value ? prevFecha : mananaISO.value

  // Franja por defecto
  const prevHora = String(props.ticket.hora_programada || '08:00').toLowerCase()
  if (prevHora.includes('urg') || prevHora === 'inmediato') {
    franjaSeleccionada.value = 'inmediato'
  } else if (prevHora.startsWith('14') || prevHora.includes('2:00')) {
    franjaSeleccionada.value = '14:00'
  } else {
    franjaSeleccionada.value = '08:00'
  }

  indicaciones.value = String(props.ticket.observacion || '').slice(0, 500)

  // Técnico preseleccionado: ticket actual -> sugerido en zona -> primero disponible
  const tkTec = String(props.ticket.tecnico_id || '').split(/[,;|]+/)[0]?.trim()
  if (tkTec && tecnicos.value.some((t) => t.tecnico_id === tkTec)) {
    tecnicoId.value = tkTec
  } else if (tecnicosSugeridosBase.value.length > 0) {
    tecnicoId.value = tecnicosSugeridosBase.value[0].tecnico_id
  } else {
    tecnicoId.value = tecnicos.value[0]?.tecnico_id || ''
  }
}

watch(
  () => props.visible,
  (v) => {
    if (v && props.ticket) {
      inicializarFormulario()
    }
  }
)

watch(
  () => props.ticket,
  (tk) => {
    if (props.visible && tk) {
      inicializarFormulario()
    }
  }
)

async function cargarTecnicos() {
  try {
    tecnicos.value = await api.getTecnicos()
    if (props.visible && props.ticket && !tecnicoId.value) {
      inicializarFormulario()
    }
  } catch (err) {
    console.error('Error al cargar técnicos:', err)
  }
}

async function confirmarAsignacion() {
  if (!puedeConfirmar.value || !props.ticket) return
  enviando.value = true
  try {
    const res = await api.programarTicket(props.ticket.ticket_id, tecnicoId.value, fecha.value)
    if (res.ok) {
      window.dispatchEvent(
        new CustomEvent('teleops:toast', {
          detail: {
            mensaje: `Orden ${props.ticket.numero_ticket || props.ticket.ticket_id} despachada a ${tecnicoSeleccionadoNombre.value}`,
          },
        })
      )
      emit('asignado', {
        ...props.ticket,
        estado: 'Programado',
        tecnico_id: tecnicoId.value,
        tecnico_nombre: tecnicoSeleccionadoNombre.value,
        fecha_programada: fecha.value,
        hora_programada: horaEfectiva.value,
        observacion: indicaciones.value.trim() || props.ticket.observacion,
      })
      emit('close')
    } else {
      window.dispatchEvent(
        new CustomEvent('teleops:toast', {
          detail: { mensaje: 'Error al programar: ' + (res.error || 'Respuesta no satisfactoria') },
        })
      )
    }
  } catch (err: any) {
    window.dispatchEvent(
      new CustomEvent('teleops:toast', {
        detail: { mensaje: 'Error al programar visita: ' + (err?.message || 'Error inesperado') },
      })
    )
  } finally {
    enviando.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!props.visible) return
  if (e.key === 'Escape') {
    e.preventDefault()
    emit('close')
    return
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    if (puedeConfirmar.value) {
      confirmarAsignacion()
    }
  }
}

onMounted(() => {
  cargarTecnicos()
  window.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  window.removeEventListener('keydown', handleKeydown)
})
</script>
