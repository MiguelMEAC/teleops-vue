<template>
  <Teleport to="body">
    <div
      v-if="visible"
      id="modalNuevoTicketFieldOps"
      class="fixed inset-0 z-[9600] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150"
      @click.self="cerrarModal"
    >
      <!-- MODAL CONTAINER (Max width 1140px, max-h 94vh) -->
      <div class="w-full max-w-[1140px] max-h-[94vh] bg-white rounded-2xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden text-slate-800 relative font-['Hanken_Grotesk',sans-serif]">

        <!-- HEADER CORPORATIVO OCA TICS (Limpio) -->
        <header class="px-5 py-3 bg-[#0B132B] text-white flex items-center justify-between border-b border-slate-700/60 shrink-0">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-8 h-8 rounded-xl bg-gradient-to-br from-[#FF5E14] to-amber-500 flex items-center justify-center shadow-md shadow-[#FF5E14]/20 shrink-0">
              <span class="material-symbols-outlined text-white text-lg">satellite_alt</span>
            </div>
            <div class="min-w-0">
              <h1 class="text-sm sm:text-base font-bold font-['Space_Grotesk',sans-serif] tracking-tight text-white truncate">
                Nueva Orden de Trabajo
              </h1>
              <p class="text-[11px] text-slate-300 truncate">
                Mesa de Despacho &middot; OCA TICS
              </p>
            </div>
          </div>

          <div class="flex items-center gap-2.5 shrink-0">
            <div class="max-sm:hidden flex items-center gap-1.5 px-3 py-1 bg-white/10 rounded-lg border border-white/15 text-xs font-data-mono">
              <span class="text-slate-300">BAREMO:</span>
              <span class="font-bold text-amber-300">{{ baremoCalculadoLabel }}</span>
            </div>
            <button
              type="button"
              @click="cerrarModal"
              class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              title="Cerrar modal (Esc)"
            >
              <span class="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
        </header>

        <!-- CUERPO PRINCIPAL -->
        <main class="flex-1 overflow-y-auto custom-scrollbar p-4 bg-[#F4F6F9]">
          <form @submit.prevent="emitirTicketOperativo" class="space-y-3.5">

            <!-- BARRA SUPERIOR DE SELECTORES PRIMARIOS -->
            <div class="bg-white rounded-xl border border-slate-200 shadow-xs px-3.5 py-2.5 flex flex-wrap items-center justify-between gap-2.5">
              <div class="flex flex-wrap items-center gap-3">
                <!-- SELECTOR 1: TIPO DE TICKET -->
                <div class="flex items-center gap-1.5">
                  <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Tipo:</span>
                  <div class="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 text-xs font-semibold">
                    <button
                      type="button"
                      @click="setTipoTicket('entidad')"
                      class="px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer"
                      :class="state.tipo === 'entidad' ? 'bg-white text-[#0B132B] shadow-2xs font-bold border border-slate-200/80' : 'text-slate-600 hover:text-slate-900'"
                    >
                      <span class="material-symbols-outlined text-sm">hub</span>
                      <span>Entidad</span>
                    </button>
                    <button
                      type="button"
                      @click="setTipoTicket('interno')"
                      class="px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer"
                      :class="state.tipo === 'interno' ? 'bg-white text-amber-800 shadow-2xs font-bold border border-amber-200' : 'text-slate-600 hover:text-slate-900'"
                    >
                      <span class="material-symbols-outlined text-sm">domain</span>
                      <span>Interno</span>
                    </button>
                  </div>
                </div>

                <!-- CONTENEDOR REACTIVO ENTIDAD: DOMINIO Y MODO -->
                <div v-if="state.tipo === 'entidad'" class="flex flex-wrap items-center gap-3 sm:border-l border-slate-200 sm:pl-3">
                  <!-- SELECTOR 2: DOMINIO -->
                  <div class="flex items-center gap-1.5">
                    <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Dominio:</span>
                    <div class="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 text-xs font-medium">
                      <button
                        v-for="dom in (['cliente', 'escuela', 'infraestructura'] as const)"
                        :key="dom"
                        type="button"
                        @click="cambiarDominio(dom)"
                        class="px-2.5 py-1 rounded-md transition-all cursor-pointer capitalize"
                        :class="state.dominio === dom ? 'bg-white text-[#0B132B] shadow-2xs font-bold border border-slate-200/80' : 'text-slate-600 hover:text-slate-900'"
                      >
                        {{ dom }}
                      </button>
                    </div>
                  </div>

                  <!-- SELECTOR 3: MODO -->
                  <div class="flex items-center gap-1.5">
                    <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Modo:</span>
                    <div class="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 text-xs font-medium">
                      <button
                        type="button"
                        @click="cambiarModo('operativo')"
                        class="px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer"
                        :class="state.modo === 'operativo' ? 'bg-white text-[#0B132B] shadow-2xs font-bold border border-slate-200/80' : 'text-slate-600 hover:text-slate-900'"
                      >
                        <span class="material-symbols-outlined text-sm">build</span>
                        <span>Operativo</span>
                      </button>
                      <button
                        type="button"
                        @click="cambiarModo('retiro')"
                        class="px-2.5 py-1 rounded-md transition-all flex items-center gap-1 cursor-pointer"
                        :class="state.modo === 'retiro' ? 'bg-white text-amber-700 shadow-2xs font-bold border border-amber-200' : 'text-slate-600 hover:text-slate-900'"
                      >
                        <span class="material-symbols-outlined text-sm">unarchive</span>
                        <span>Retiro / Desinst.</span>
                      </button>
                    </div>
                  </div>
                </div>
              </div>

              <!-- SELECTOR 4: PRIORIDAD COMPACTA -->
              <div class="flex items-center gap-1.5">
                <span class="text-[11px] font-bold uppercase tracking-wider text-slate-500">Prioridad:</span>
                <div class="inline-flex p-0.5 bg-slate-100 rounded-lg border border-slate-200 text-xs font-semibold flex-wrap">
                  <button
                    v-for="p in prioridadesOpciones"
                    :key="p.id"
                    type="button"
                    @click="setPrioridad(p.id)"
                    class="px-2.5 py-1 rounded-md transition-all cursor-pointer"
                    :class="state.prioridad === p.id ? p.activeCls : 'text-slate-600 hover:text-slate-900 font-medium'"
                  >
                    {{ p.label }}
                  </button>
                </div>
              </div>
            </div>

            <!-- BENTO GRID PRINCIPAL 12 COLUMNAS (7 IZQUIERDA / 5 DERECHA) -->
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-3.5">

              <!-- COLUMNA IZQUIERDA (7 COLS) -->
              <div class="lg:col-span-7 space-y-3.5">

                <!-- TARJETA 1: ENTIDAD -->
                <section v-if="state.tipo === 'entidad'" class="bg-white rounded-xl border border-slate-200 shadow-xs p-3.5 transition-all relative">
                  <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-[#FF5E14] text-lg">location_on</span>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">1. Entidad</h2>
                    </div>
                    <button
                      v-if="state.dominio === 'cliente'"
                      type="button"
                      @click="abrirModalNuevoCliente"
                      class="text-[11px] font-semibold text-[#FF5E14] hover:text-[#E04E0C] inline-flex items-center gap-1 cursor-pointer"
                    >
                      <span class="material-symbols-outlined text-sm">person_add</span>
                      <span>Nuevo cliente</span>
                    </button>
                  </div>

                  <!-- COMBOBOX DE BÚSQUEDA (Visible al hacer clic en Cambiar o si no hay entidad) -->
                  <div v-if="buscandoEntidad || !state.entidadSeleccionada" class="relative" ref="comboboxRef">
                    <div class="relative flex items-center gap-2">
                      <div class="relative flex-1 flex items-center">
                        <span class="material-symbols-outlined absolute left-3 text-slate-400 text-lg pointer-events-none">search</span>
                        <input
                          ref="searchInputRef"
                          type="text"
                          v-model="searchQuery"
                          @focus="dropdownAbierto = true"
                          @input="dropdownAbierto = true"
                          placeholder="Buscar sede por nombre o municipio..."
                          autocomplete="off"
                          class="w-full text-xs font-medium pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FF5E14] focus:border-[#FF5E14] shadow-2xs placeholder-slate-400 text-slate-800"
                        />
                        <button
                          v-if="searchQuery.trim().length > 0"
                          type="button"
                          @click="limpiarBuscador"
                          class="absolute right-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                        >
                          <span class="material-symbols-outlined text-base">cancel</span>
                        </button>
                      </div>
                      <button
                        v-if="state.entidadSeleccionada"
                        type="button"
                        @click="cancelarCambioEntidad"
                        class="text-xs font-semibold text-slate-500 hover:text-slate-800 px-2.5 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 transition-colors shrink-0 cursor-pointer"
                      >
                        Cancelar
                      </button>
                    </div>

                    <!-- DROPDOWN FLOTANTE DE RESULTADOS -->
                    <div
                      v-if="dropdownAbierto"
                      class="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-56 overflow-y-auto custom-scrollbar p-1 text-xs"
                    >
                      <div v-if="cargandoEntidades" class="p-3 text-slate-400 text-center">
                        Cargando entidades reales...
                      </div>
                      <div v-else-if="entidadesFiltradas.length === 0" class="p-3 text-slate-400 text-center">
                        Sin coincidencias.
                      </div>
                      <div
                        v-for="ent in entidadesFiltradas"
                        :key="ent.id + ent.nombre"
                        @click="seleccionarEntidad(ent)"
                        class="p-2 hover:bg-slate-100 rounded-lg cursor-pointer flex items-center gap-2 transition-colors"
                      >
                        <span class="material-symbols-outlined text-slate-400 text-base shrink-0">
                          {{ ent.dominio === 'escuela' ? 'school' : ent.dominio === 'cliente' ? 'apartment' : 'cell_tower' }}
                        </span>
                        <div class="min-w-0 flex-1">
                          <div class="font-bold text-slate-800 truncate">{{ ent.nombre }}</div>
                          <div class="text-[10px] text-slate-500 truncate">{{ ent.muni }}</div>
                        </div>
                      </div>
                    </div>
                  </div>

                  <!-- TARJETA LIMPIA DE ENTIDAD SELECCIONADA -->
                  <div v-else class="p-2.5 rounded-lg bg-slate-50/90 border border-slate-200/90 flex items-center justify-between gap-2">
                    <div class="flex items-center gap-3 min-w-0">
                      <div class="w-8 h-8 rounded-lg bg-[#FF5E14]/10 text-[#FF5E14] flex items-center justify-center shrink-0">
                        <span class="material-symbols-outlined text-lg">
                          {{ state.entidadSeleccionada.dominio === 'escuela' ? 'school' : state.entidadSeleccionada.dominio === 'cliente' ? 'apartment' : 'cell_tower' }}
                        </span>
                      </div>
                      <div class="min-w-0">
                        <div class="text-xs font-bold text-slate-800 truncate">{{ state.entidadSeleccionada.nombre }}</div>
                        <div class="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                          <span class="material-symbols-outlined text-xs text-slate-400">place</span>
                          <span class="truncate">{{ state.entidadSeleccionada.muni }}</span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      @click="activarCambioEntidad"
                      class="text-xs font-semibold text-[#FF5E14] hover:text-[#E04E0C] px-2.5 py-1.5 rounded-lg bg-[#FF5E14]/10 hover:bg-[#FF5E14]/15 transition-colors shrink-0 cursor-pointer"
                    >
                      Cambiar
                    </button>
                  </div>

                  <div
                    v-if="errorEntidades"
                    class="mt-2 px-3 py-2 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-[11px] flex items-center justify-between gap-2"
                  >
                    <span>{{ errorEntidades }}</span>
                    <button
                      type="button"
                      @click="cargarEntidadesReales"
                      class="px-2 py-1 rounded-md bg-white border border-rose-200 text-rose-700 font-semibold hover:bg-rose-100 cursor-pointer shrink-0"
                    >
                      Reintentar
                    </button>
                  </div>

                </section>

                <!-- TARJETA ALTERNATIVA: MODO INTERNO -->
                <section v-else class="bg-white rounded-xl border border-slate-200 shadow-xs p-3.5 transition-all">
                  <div class="flex items-center justify-between mb-2">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-amber-700 text-lg">corporate_fare</span>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">1. Tarea Interna</h2>
                    </div>
                    <span class="text-[10px] font-data-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200 font-bold">
                      0 pts (Regla #7)
                    </span>
                  </div>
                  <input
                    v-model="state.adminJustificacion"
                    type="text"
                    placeholder="Describa la tarea o justificación operativa..."
                    class="w-full text-xs py-2 px-3 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FF5E14] focus:border-[#FF5E14] placeholder-slate-400 text-slate-800"
                  />
                </section>

                <!-- TARJETA 2: ACTIVIDAD Y BAREMO (Botones Stitch sin paréntesis) -->
                <section class="bg-white rounded-xl border border-slate-200 shadow-xs p-3.5">
                  <div class="flex items-center justify-between gap-2 mb-2.5 flex-wrap">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-[#FF5E14] text-lg">assignment</span>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">2. Actividad y Baremo</h2>
                    </div>

                    <div class="flex items-center gap-2">
                      <div class="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 border border-slate-200 rounded-lg text-[11px] font-data-mono font-semibold text-slate-700">
                        <span class="material-symbols-outlined text-slate-400 text-sm">groups</span>
                        <button
                          type="button"
                          @click="ajustarTecnicos(-1)"
                          class="w-4 h-4 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center text-xs cursor-pointer"
                        >
                          -
                        </button>
                        <span class="px-1">{{ state.tecnicosCuadrilla }} Téc</span>
                        <button
                          type="button"
                          @click="ajustarTecnicos(1)"
                          class="w-4 h-4 rounded bg-slate-200 hover:bg-slate-300 text-slate-700 flex items-center justify-center text-xs cursor-pointer"
                        >
                          +
                        </button>
                      </div>

                      <span class="text-xs font-data-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                        {{ puntosActividadBase.toFixed(1) }} {{ puntosActividadBase === 1 ? 'pt' : 'pts' }}
                      </span>
                    </div>
                  </div>

                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="act in actividadesDisponibles"
                      :key="act.id"
                      type="button"
                      @click="seleccionarActividad(act.id)"
                      class="text-xs px-3 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                      :class="state.actividadId === act.id
                        ? 'bg-[#0B132B] text-white border-[#0B132B] font-semibold'
                        : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50 font-medium'"
                    >
                      <span>{{ act.nombre }}</span>
                      <span v-if="state.actividadId === act.id" class="material-symbols-outlined text-xs text-[#FF5E14]">check_circle</span>
                    </button>
                  </div>
                </section>

                <!-- TARJETA 3: DIAGNÓSTICO / CAUSAS ESPECÍFICAS + OBSERVACIONES -->
                <section v-if="state.tipo === 'entidad'" class="bg-white rounded-xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
                  <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-[#FF5E14] text-lg">troubleshoot</span>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">3. Diagnóstico / Causas y Observaciones</h2>
                    </div>
                    <span class="text-[10px] font-data-mono px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-bold">
                      {{ state.causasSeleccionadas.length }} {{ state.causasSeleccionadas.length === 1 ? 'causa' : 'causas' }}
                    </span>
                  </div>

                  <!-- CHIPS DE CAUSAS ESPECÍFICAS DE LA ENTIDAD -->
                  <div class="flex flex-wrap gap-1.5">
                    <button
                      v-for="causa in causasVisibles"
                      :key="causa.id"
                      type="button"
                      @click="toggleCausa(causa.id)"
                      :title="causa.hint"
                      class="text-xs px-2.5 py-1.5 rounded-lg border flex items-center gap-1.5 transition-all cursor-pointer shadow-2xs"
                      :class="state.causasSeleccionadas.includes(causa.id)
                        ? 'font-semibold bg-[#0B132B] text-white border-[#0B132B]'
                        : 'font-medium border-slate-200 bg-white text-slate-700 hover:bg-slate-50'"
                    >
                      <span
                        class="text-[9px] font-data-mono font-bold px-1 py-0.2 rounded border"
                        :class="state.causasSeleccionadas.includes(causa.id) ? 'bg-white/20 text-white border-transparent' : causa.tagColor"
                      >
                        {{ causa.tag }}
                      </span>
                      <span>{{ causa.label }}</span>
                      <span v-if="state.causasSeleccionadas.includes(causa.id)" class="material-symbols-outlined text-xs text-[#FF5E14]">check_circle</span>
                    </button>
                  </div>

                  <!-- CAMPO DE OBSERVACIONES PARA EL TÉCNICO -->
                  <div class="pt-2.5 border-t border-slate-100">
                    <label class="block text-[11px] font-semibold text-slate-600 mb-1">
                      Observaciones / Detalles para el técnico (opcional):
                    </label>
                    <textarea
                      v-model="state.observacionesCampo"
                      rows="2"
                      placeholder="Síntoma reportado, persona de contacto en sitio, horario o indicación..."
                      class="w-full text-xs p-2.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FF5E14] focus:border-[#FF5E14] placeholder-slate-400 resize-none"
                    ></textarea>
                  </div>
                </section>
              </div>

              <!-- COLUMNA DERECHA (5 COLS) -->
              <div class="lg:col-span-5 space-y-3.5">

                <!-- PANEL A: MATERIAL ESPECÍFICO A LLEVAR (Solo para Entidad en modo Operativo) -->
                <section v-if="state.tipo === 'entidad' && state.modo === 'operativo'" class="bg-white rounded-xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
                  <div class="flex items-center justify-between border-b border-slate-100 pb-2">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-[#FF5E14] text-lg">inventory_2</span>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">4. Material Específico a Llevar</h2>
                    </div>
                    <span class="text-[10px] font-data-mono px-2 py-0.5 rounded font-bold bg-slate-100 text-slate-700">
                      {{ state.carritoMateriales.length }} ítems
                    </span>
                  </div>

                  <!-- BUSCADOR EN VIVO EN BASE DE DATOS DE MATERIALES -->
                  <div class="relative" ref="matComboboxRef">
                    <div class="relative flex items-center">
                      <span class="material-symbols-outlined absolute left-2.5 text-slate-400 text-base pointer-events-none">search</span>
                      <input
                        type="text"
                        v-model="materialSearchQuery"
                        @focus="materialDropdownAbierto = true"
                        @input="materialDropdownAbierto = true"
                        :placeholder="materialesCatalogo.length ? `Buscar en base de datos (${materialesCatalogo.length} materiales)...` : 'Buscar material en base de datos...'"
                        autocomplete="off"
                        class="w-full text-xs font-medium pl-8 pr-8 py-1.5 bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-1 focus:ring-[#FF5E14] focus:border-[#FF5E14] placeholder-slate-400 text-slate-800"
                      />
                      <button
                        v-if="materialSearchQuery.trim().length > 0"
                        type="button"
                        @click="materialSearchQuery = ''; materialDropdownAbierto = true"
                        class="absolute right-2 text-slate-400 hover:text-slate-600 p-0.5 rounded cursor-pointer"
                      >
                        <span class="material-symbols-outlined text-sm">cancel</span>
                      </button>
                    </div>

                    <!-- DROPDOWN MATERIALES BD -->
                    <div
                      v-if="materialDropdownAbierto"
                      class="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-50 max-h-52 overflow-y-auto custom-scrollbar p-1 text-xs"
                    >
                      <div v-if="materialesFiltrados.length === 0" class="p-3 text-slate-400 text-center">
                        No se encontraron materiales en la BD.
                      </div>
                      <div
                        v-for="mat in materialesFiltrados"
                        :key="mat.id + mat.nombre"
                        @click="agregarMaterialDesdeBD(mat)"
                        class="p-2 hover:bg-[#FFF5EF] rounded-lg cursor-pointer flex items-center justify-between gap-2 transition-colors group"
                      >
                        <div class="min-w-0 flex-1">
                          <div class="font-semibold text-slate-800 group-hover:text-[#9F3600] truncate">{{ mat.nombre }}</div>
                          <div class="text-[10px] text-slate-500 truncate">
                            {{ [mat.marca, mat.referencia, mat.tipo].filter(Boolean).join(' · ') || 'BODEGA' }}
                          </div>
                        </div>
                        <span class="font-data-mono text-[10px] px-1.5 py-0.5 rounded bg-slate-100 group-hover:bg-[#FF5E14] text-slate-600 group-hover:text-white font-semibold shrink-0 transition-colors">
                          + {{ mat.unidad }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- KIT ESPECÍFICO SUGERIDO PARA LA ENTIDAD Y DIAGNÓSTICO -->
                  <div
                    v-if="sugerenciasActivas.length > 0 && !state.sinMateriales"
                    class="p-2.5 rounded-lg bg-[#FFF5EF] border border-[#FFD5C2] text-xs transition-all"
                    :class="highlightSugerencias ? 'ring-2 ring-[#FF5E14] ring-offset-1' : ''"
                  >
                    <div class="flex items-center justify-between mb-1.5 gap-2">
                      <span class="font-bold text-[#FF5E14] flex items-center gap-1 text-[11px]">
                        <span class="material-symbols-outlined text-xs">auto_fix_high</span>
                        <span>Kit sugerido ({{ state.dominio.toUpperCase() }}):</span>
                      </span>
                      <button
                        type="button"
                        @click="agregarTodasSugerencias"
                        class="text-[10px] font-bold text-[#FF5E14] hover:text-[#E04E0C] underline shrink-0 cursor-pointer"
                      >
                        + Cargar todo el kit
                      </button>
                    </div>
                    <div class="flex flex-wrap gap-1.5">
                      <button
                        v-for="item in sugerenciasActivas"
                        :key="item.familia + item.variante"
                        type="button"
                        @click="agregarItemBodega(item.familia, item.variante, item.cantidad, true, item.materialId)"
                        class="text-[11px] font-semibold px-2.5 py-1 rounded-md bg-white border border-[#FFD5C2] text-[#9F3600] hover:bg-[#FF5E14] hover:text-white transition-all flex items-center gap-1 shadow-2xs group cursor-pointer"
                        :title="`${item.materialId ? `[${item.materialId}] ` : ''}${item.variante}`"
                      >
                        <span>+ {{ item.shortLabel || item.familia }} ({{ item.cantidad }})</span>
                      </button>
                    </div>
                  </div>

                  <!-- SUGERENCIAS RÁPIDAS (+1) -->
                  <div>
                    <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
                      Sugerencias rápidas (+1):
                    </span>
                    <div class="flex flex-wrap gap-1">
                      <button
                        v-for="btn in accesoRapidoBotones"
                        :key="btn.label"
                        type="button"
                        @click="agregarItemBodegaRapido(btn.familia)"
                        class="text-[11px] px-2 py-1 border rounded-md transition-colors flex items-center gap-1 shadow-2xs cursor-pointer"
                        :class="btn.cls"
                      >
                        <span class="material-symbols-outlined text-xs">{{ btn.icon }}</span>
                        <span>{{ btn.label }}</span>
                      </button>
                    </div>
                  </div>

                  <!-- LISTA DE MATERIALES ASIGNADOS -->
                  <div class="space-y-1.5">
                    <div class="flex items-center justify-between text-[11px] text-slate-500 font-semibold">
                      <span>Ítems asignados:</span>
                      <span class="font-data-mono text-slate-700">{{ resumenCarritoTexto }}</span>
                    </div>

                    <div v-if="state.carritoMateriales.length > 0" class="space-y-1.5 max-h-48 overflow-y-auto custom-scrollbar pr-1">
                      <div
                        v-for="(item, index) in state.carritoMateriales"
                        :key="item.familia + item.variante + index"
                        class="p-2 bg-slate-50 border border-slate-200 rounded-lg flex items-center justify-between gap-2 text-xs transition-all"
                      >
                        <div class="flex-1 min-w-0">
                          <template v-if="item.fromDb">
                            <div class="font-bold text-slate-800 truncate" :title="item.variante">{{ item.variante }}</div>
                            <div class="text-[10px] font-data-mono text-slate-500">{{ item.familia }} &middot; {{ item.unidad }}</div>
                          </template>
                          <template v-else>
                            <div class="font-bold text-slate-800 flex items-center gap-1.5">
                              <span>{{ item.familia }}</span>
                              <span class="text-[10px] font-data-mono px-1 py-0.2 rounded bg-slate-200 text-slate-700">{{ item.unidad }}</span>
                            </div>
                            <select
                              v-model="item.variante"
                              @change="sincronizarMaterialCarrito(item)"
                              class="mt-0.5 w-full text-[11px] py-0.5 px-1.5 bg-white border border-slate-200 rounded text-slate-700 truncate"
                            >
                              <option v-for="v in variantesPorFamilia(item.familia, item.variante)" :key="v" :value="v">
                                {{ v }}
                              </option>
                            </select>
                          </template>
                        </div>

                        <div class="flex items-center gap-1 font-data-mono">
                          <button
                            type="button"
                            @click="modificarCantidadCarrito(index, -1)"
                            class="w-6 h-6 rounded bg-white hover:bg-slate-200 border border-slate-200 text-slate-700 flex items-center justify-center font-bold cursor-pointer"
                          >
                            -
                          </button>
                          <span class="w-7 text-center font-bold text-slate-800">{{ item.cantidad }}</span>
                          <button
                            type="button"
                            @click="modificarCantidadCarrito(index, 1)"
                            class="w-6 h-6 rounded bg-white hover:bg-slate-200 border border-slate-200 text-slate-700 flex items-center justify-center font-bold cursor-pointer"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          @click="eliminarItemCarrito(index)"
                          class="text-slate-400 hover:text-rose-600 p-1 rounded transition-colors cursor-pointer"
                          title="Eliminar ítem"
                        >
                          <span class="material-symbols-outlined text-base">delete</span>
                        </button>
                      </div>
                    </div>

                    <div v-else class="p-2.5 bg-slate-50 rounded-lg border border-dashed border-slate-200 text-center">
                      <label class="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          :checked="state.sinMateriales"
                          @change="toggleSinMateriales(($event.target as HTMLInputElement).checked)"
                          class="rounded text-[#FF5E14] focus:ring-[#FF5E14] border-slate-300"
                        />
                        <span>No se requirieron materiales</span>
                      </label>
                    </div>
                  </div>
                </section>

                <!-- PANEL B: MODO RETIRO / DESINSTALACIÓN (AVISO AUTOMÁTICO A BODEGA) -->
                <section v-else-if="state.tipo === 'entidad' && state.modo === 'retiro'" class="bg-white rounded-xl border border-amber-200 shadow-xs p-3.5 space-y-2.5">
                  <div class="flex items-center justify-between border-b border-amber-100 pb-2">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-amber-600 text-lg">assignment_return</span>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">4. Retiro de Materiales · Bodega</h2>
                    </div>
                    <span class="text-[10px] font-data-mono px-2 py-0.5 rounded font-bold bg-amber-50 text-amber-700 border border-amber-200 inline-flex items-center gap-1">
                      <span class="w-1.5 h-1.5 rounded-full bg-amber-500"></span>
                      Aviso a Bodega
                    </span>
                  </div>

                  <div class="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80 flex items-start gap-2.5">
                    <span class="material-symbols-outlined text-amber-600 text-xl shrink-0 mt-0.5">inventory_2</span>
                    <div class="space-y-1 text-xs">
                      <p class="font-bold text-amber-950">Orden marcada para Retiro / Desinstalación</p>
                      <p class="text-[11px] text-amber-800 leading-relaxed">
                        No necesitas listar equipos ni seriales ahora. <strong>Bodega</strong> quedará notificada automáticamente de que en este ticket se van a retirar materiales en sitio para su recepción y reingreso.
                      </p>
                    </div>
                  </div>
                </section>

                <!-- SECCIÓN 5: EVIDENCIAS COMPACTAS (1 línea horizontal) -->
                <section class="bg-white rounded-xl border border-slate-200 shadow-xs p-3.5 space-y-2.5">
                  <div class="flex items-center justify-between">
                    <div class="flex items-center gap-2">
                      <span class="material-symbols-outlined text-[#FF5E14] text-lg">photo_camera</span>
                      <h2 class="text-xs font-bold uppercase tracking-wider text-slate-700">
                        {{ state.tipo === 'interno' ? '3. Evidencias (Opcional)' : '5. Evidencias' }}
                      </h2>
                    </div>
                    <span class="text-[10px] font-data-mono text-slate-400">{{ state.fotos.length }}/3 fotos</span>
                  </div>

                  <input
                    id="evidenciasFileInputVue"
                    type="file"
                    multiple
                    accept="image/*"
                    class="hidden"
                    @change="handleFotosSeleccionadas"
                  />

                  <label
                    v-if="state.fotos.length < 3"
                    for="evidenciasFileInputVue"
                    class="flex items-center justify-between gap-2 px-3 py-2 rounded-lg border border-dashed border-slate-300 hover:border-[#FF5E14] bg-slate-50/70 hover:bg-white cursor-pointer transition-colors group"
                  >
                    <span class="flex items-center gap-2 text-xs font-medium text-slate-600 group-hover:text-slate-900">
                      <span class="material-symbols-outlined text-slate-400 group-hover:text-[#FF5E14] text-base transition-colors">cloud_upload</span>
                      <span>Adjuntar fotos de soporte (opcional, máx. 3)</span>
                    </span>
                    <span class="text-[11px] font-semibold text-[#FF5E14]">Seleccionar</span>
                  </label>

                  <div v-if="state.fotos.length > 0" class="grid grid-cols-3 gap-2">
                    <div
                      v-for="(foto, idx) in state.fotos"
                      :key="foto.name + idx"
                      class="relative group bg-slate-100 rounded-lg border border-slate-200 overflow-hidden shadow-2xs transition-all hover:border-[#FF5E14]/60"
                    >
                      <div class="h-20 w-full bg-slate-900/10 cursor-pointer overflow-hidden flex items-center justify-center" @click="lightboxFoto = foto">
                        <img :src="foto.dataUrl" :alt="foto.name" class="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200" />
                      </div>
                      <div class="px-1.5 py-1 bg-white flex items-center justify-between text-[10px]">
                        <span class="truncate max-w-[75px] font-data-mono text-slate-700 font-medium" :title="foto.name">{{ foto.name }}</span>
                        <span class="text-slate-400 font-data-mono text-[9px]">{{ foto.size }}</span>
                      </div>
                      <button
                        type="button"
                        @click="eliminarFoto(idx)"
                        class="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/60 hover:bg-rose-600 text-white flex items-center justify-center transition-colors shadow-xs cursor-pointer"
                        title="Eliminar foto"
                      >
                        <span class="material-symbols-outlined text-xs">close</span>
                      </button>
                    </div>
                  </div>
                </section>

              </div>
            </div>
          </form>
        </main>

        <!-- FOOTER OPERATIVO DEL MODAL -->
        <footer class="px-5 py-2.5 bg-white border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <button
            type="button"
            @click="guardarBorrador"
            class="px-3 py-1.5 rounded-lg border border-slate-200 text-slate-600 hover:text-slate-900 hover:bg-slate-50 text-xs font-medium transition-colors flex items-center gap-1 cursor-pointer"
          >
            <span class="material-symbols-outlined text-sm">save</span>
            <span>Guardar Borrador</span>
          </button>

          <div
            v-if="validationWarning"
            class="text-xs text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1 rounded-lg font-medium flex items-center gap-1.5"
          >
            <span class="material-symbols-outlined text-sm text-amber-600">warning</span>
            <span>{{ validationWarning }}</span>
          </div>

          <div class="flex items-center gap-2">
            <button
              type="button"
              @click="cerrarModal"
              class="px-4 py-1.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              :disabled="emitiendo"
              @click="emitirTicketOperativo"
              class="px-5 py-1.5 rounded-lg text-xs font-bold bg-[#0B132B] hover:bg-[#1B284F] disabled:opacity-50 text-white shadow-md shadow-[#0B132B]/20 flex items-center gap-2 transition-all active:scale-95 cursor-pointer"
            >
              <span class="material-symbols-outlined text-sm text-[#FF5E14]">send</span>
              <span>{{ emitiendo ? 'Emitiendo...' : 'Emitir Ticket Operativo' }}</span>
            </button>
          </div>
        </footer>

        <!-- TOAST NOTIFICATION FLOTANTE -->
        <div
          v-if="toastMessage"
          class="fixed bottom-5 right-5 z-[9900] bg-[#0B132B] text-white text-xs px-4 py-2.5 rounded-xl shadow-xl border border-slate-700 flex items-center gap-2 animate-in fade-in slide-in-from-bottom-2 duration-150"
        >
          <span class="material-symbols-outlined text-emerald-400 text-base">check_circle</span>
          <span class="font-medium">{{ toastMessage }}</span>
        </div>
      </div>

      <!-- MODAL LIGHTBOX PARA VISUALIZAR FOTO -->
      <div
        v-if="lightboxFoto"
        class="fixed inset-0 z-[9920] bg-black/80 backdrop-blur-xs flex items-center justify-center p-4"
        @click="lightboxFoto = null"
      >
        <div class="relative max-w-3xl max-h-[90vh] bg-slate-900 rounded-2xl overflow-hidden shadow-2xl border border-slate-700 p-2" @click.stop>
          <div class="flex items-center justify-between px-3 py-2 text-white border-b border-slate-800">
            <span class="text-xs font-data-mono font-bold truncate max-w-[400px]">{{ lightboxFoto.name }} ({{ lightboxFoto.size }})</span>
            <button type="button" @click="lightboxFoto = null" class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-slate-800 cursor-pointer">
              <span class="material-symbols-outlined text-lg">close</span>
            </button>
          </div>
          <div class="p-2 flex items-center justify-center bg-black/40">
            <img :src="lightboxFoto.dataUrl" :alt="lightboxFoto.name" class="max-w-full max-h-[75vh] rounded-lg object-contain" />
          </div>
        </div>
      </div>
      <!-- MODAL CRUD UNIFICADO DE CLIENTES (ESTILO PRINCIPAL BENTO 8:4) -->
      <ModalClienteCrud
        :visible="altaClienteVisible"
        :nodos-infraestructura="nodosInfraCatalogo"
        @close="cerrarModalNuevoCliente"
        @saved="onClienteCreadoEnTicket"
      />
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'
import ModalClienteCrud from '@/components/modals/ModalClienteCrud.vue'
import {
  ACTIVIDADES_CATALOGO,
  ACTIVIDADES_INTERNO,
  CAUSAS_LIST,
  FAMILIAS_EQUIPOS,
  SUGERENCIAS_MAP,
  EQUIPOS_RETIRO_TEMPLATE,
  sintetizarNombreActividadDB,
  type TipoTicket,
  type DominioEntidad,
  type ModoOperacion,
  type PrioridadNivel,
  type EntidadItem,
  type ActividadCatalogo,
  type MaterialRef,
  type EquipoRetiro
} from '@/data/fieldOpsCatalogs'

interface CarritoItem {
  material_id?: string
  familia: string
  variante: string
  cantidad: number
  unidad: string
  fromDb?: boolean
}

interface MaterialDbItem {
  id: string
  codigo: string
  nombre: string
  marca: string
  referencia: string
  tipo: string
  unidad: string
}

interface FotoItem {
  name: string
  size: string
  dataUrl: string
}

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits(['close', 'creado'])

const comboboxRef = ref<HTMLElement | null>(null)
const searchInputRef = ref<HTMLInputElement | null>(null)
const searchQuery = ref('')
const dropdownAbierto = ref(false)
const buscandoEntidad = ref(false)
const cargandoEntidades = ref(false)
const errorEntidades = ref('')
const entidadesCatalogo = ref<EntidadItem[]>([])

const matComboboxRef = ref<HTMLElement | null>(null)
const materialSearchQuery = ref('')
const materialDropdownAbierto = ref(false)
const materialesCatalogo = ref<MaterialDbItem[]>([])

const actividadesCatalogo = ref(
  JSON.parse(JSON.stringify(ACTIVIDADES_CATALOGO)) as typeof ACTIVIDADES_CATALOGO
)
const actividadesInternoCatalogo = ref<ActividadCatalogo[]>([...ACTIVIDADES_INTERNO])

const catalogosCargados = ref(false)

const altaClienteVisible = ref(false)

const nodosInfraCatalogo = computed(() =>
  entidadesCatalogo.value
    .filter(e => e.dominio === 'infraestructura')
    .map(n => ({
      id: n.id,
      nombre: n.nombre,
      municipio: n.muni,
      zona: n.muni,
      tipo: 'Nodo'
    }))
)

const validationWarning = ref('')
const highlightSugerencias = ref(false)
const toastMessage = ref('')
const lightboxFoto = ref<FotoItem | null>(null)
const emitiendo = ref(false)
let toastTimer: any = null

const prioridadesOpciones: Array<{ id: PrioridadNivel; label: string; activeCls: string }> = [
  { id: 'baja', label: 'Baja', activeCls: 'bg-slate-700 text-white shadow-2xs font-bold' },
  { id: 'media', label: 'Media', activeCls: 'bg-[#FF5E14] text-white shadow-2xs font-bold' },
  { id: 'alta', label: 'Alta', activeCls: 'bg-amber-500 text-white shadow-2xs font-bold' },
  { id: 'critica', label: 'Crítica', activeCls: 'bg-rose-600 text-white shadow-2xs font-bold' }
]

const state = reactive({
  tipo: 'entidad' as TipoTicket,
  dominio: 'escuela' as DominioEntidad,
  modo: 'operativo' as ModoOperacion,
  prioridad: 'media' as PrioridadNivel,
  entidadSeleccionada: null as EntidadItem | null,
  adminTask: 'ACT-0027',
  adminJustificacion: '',
  actividadId: 'ACT-0004',
  tecnicosCuadrilla: 1,
  causasSeleccionadas: ['esc_falla_electrica'] as string[],
  observacionesCampo: '',
  carritoMateriales: [] as CarritoItem[],
  sinMateriales: false,
  equiposRetiro: JSON.parse(JSON.stringify(EQUIPOS_RETIRO_TEMPLATE.escuela)) as EquipoRetiro[],
  fotos: [] as FotoItem[]
})

function showToast(msg: string) {
  toastMessage.value = msg
  clearTimeout(toastTimer)
  toastTimer = setTimeout(() => {
    toastMessage.value = ''
  }, 2600)
}

function sincronizarActividadesDesdeBD(dbActividades: any[]) {
  if (!Array.isArray(dbActividades) || dbActividades.length === 0) return

  const dbById = new Map<string, any>()
  dbActividades.forEach(a => {
    const id = String(a.id || a.codigo || '').trim().toUpperCase()
    if (id) dbById.set(id, a)
  })

  const syncedIds = new Set<string>()

  const syncLista = (lista: ActividadCatalogo[]): ActividadCatalogo[] => {
    const out: ActividadCatalogo[] = []
    lista.forEach(item => {
      const dbRow = dbById.get(item.id.toUpperCase())
      if (!dbRow) {
        out.push(item)
        return
      }
      syncedIds.add(item.id.toUpperCase())
      if (dbRow.activo === false) return

      const rawNombre = String(dbRow.nombre || item.nombreOficial || item.nombre).trim()
      const ptsBd = dbRow.puntos !== undefined ? Number(dbRow.puntos) : item.pts
      const prevOficial = String(item.nombreOficial || '').trim().toUpperCase()
      const nombreCorto = rawNombre.toUpperCase() === prevOficial
        ? item.nombre
        : sintetizarNombreActividadDB(rawNombre)

      out.push({
        ...item,
        nombre: nombreCorto,
        nombreOficial: rawNombre,
        pts: isNaN(ptsBd) ? item.pts : ptsBd
      })
    })
    return out
  }

  const nextCat = JSON.parse(JSON.stringify(ACTIVIDADES_CATALOGO)) as typeof ACTIVIDADES_CATALOGO
  ;(['escuela', 'cliente', 'infraestructura'] as DominioEntidad[]).forEach(dom => {
    nextCat[dom].operativo = syncLista(nextCat[dom].operativo)
    nextCat[dom].retiro = syncLista(nextCat[dom].retiro)
  })
  const nextInt = syncLista([...ACTIVIDADES_INTERNO])

  // Incorporar actividades nuevas creadas en la BD que no existían en la base fija
  dbActividades.forEach(dbRow => {
    const activoVal = dbRow.activo
    if (activoVal === false || ['NO', 'FALSE', '0', 'INACTIVO'].includes(String(activoVal ?? 'SI').trim().toUpperCase())) return
    const id = String(dbRow.id || dbRow.codigo || '').trim().toUpperCase()
    if (!id || syncedIds.has(id)) return

    const nombreOficial = String(dbRow.nombre || dbRow.nombre_actividad || '').trim()
    const entRaw = String(dbRow.tipo_entidad || dbRow.municipio || dbRow.zona || 'ESCUELA').trim().toUpperCase()
    const ptsRaw = dbRow.puntos !== undefined ? dbRow.puntos : dbRow.valor
    const ptsBd = Number(ptsRaw ?? 0)
    const nuevoItem: ActividadCatalogo = {
      id,
      nombre: sintetizarNombreActividadDB(nombreOficial),
      nombreOficial,
      pts: isNaN(ptsBd) ? 0 : ptsBd,
      tipo: entRaw.startsWith('INTERN') ? 'Interno' : 'Operativo'
    }

    if (entRaw.startsWith('INTERN')) {
      nextInt.push(nuevoItem)
    } else if (entRaw === 'TODAS' || entRaw === 'TODOS' || entRaw === 'ALL') {
      const modoKey: ModoOperacion = /DESINSTAL|RETIR|DESMONTE/i.test(nombreOficial) ? 'retiro' : 'operativo'
      ;(['escuela', 'cliente', 'infraestructura'] as DominioEntidad[]).forEach(domKey => {
        nextCat[domKey][modoKey].push({ ...nuevoItem })
      })
    } else {
      const domKey: DominioEntidad = entRaw.includes('INFRA')
        ? 'infraestructura'
        : entRaw.includes('CLI')
          ? 'cliente'
          : 'escuela'
      const modoKey: ModoOperacion = /DESINSTAL|RETIR|DESMONTE/i.test(nombreOficial) ? 'retiro' : 'operativo'
      nextCat[domKey][modoKey].push(nuevoItem)
    }
  })

  actividadesCatalogo.value = nextCat
  actividadesInternoCatalogo.value = nextInt

  const listaActual = actividadesDisponibles.value
  if (listaActual.length && !listaActual.some(a => a.id === state.actividadId)) {
    seleccionarActividad(listaActual[0].id)
  }
}

async function cargarEntidadesReales() {
  cargandoEntidades.value = true
  errorEntidades.value = ''
  try {
    const res = await api.getCatalogos()
    if (!res?.ok || !res.catalogos) {
      errorEntidades.value = 'No se pudieron cargar las entidades del servidor.'
      return
    }
    const extra: EntidadItem[] = []
    const seen = new Set<string>()

    const extraerNombreSede = (row: any, dominio: DominioEntidad) => {
      if (dominio === 'escuela') {
        const sede = String(row.sede || '').trim()
        if (sede) return sede
        const rawNom = String(row.nombre || '').trim()
        return rawNom.includes(' - ') ? rawNom.split(' - ').slice(1).join(' - ').trim() : rawNom
      }
      return String(row.nombre || '').trim()
    }

    const pushRow = (row: any, dominio: DominioEntidad) => {
      if (row.activo === false) return
      const id = String(row.id || row.codigo || '').trim()
      if (!id || seen.has(`${dominio}:${id}`)) return
      seen.add(`${dominio}:${id}`)
      extra.push({
        id,
        dominio,
        nombre: extraerNombreSede(row, dominio),
        muni: String(row.municipio || row.zona || 'Santander').trim(),
        coords: String(row.coords || ''),
        tel: String(row.telefono || ''),
        contacto: String(row.contacto || ''),
        estado: 'online'
      })
    }

    ;(res.catalogos.Escuelas || []).forEach(r => pushRow(r, 'escuela'))
    ;(res.catalogos.Clientes || []).forEach(r => pushRow(r, 'cliente'))
    ;(res.catalogos.Infraestructura || []).forEach(r => pushRow(r, 'infraestructura'))

    materialesCatalogo.value = (res.catalogos.Materiales || [])
      .filter((m: any) => m.activo !== false && String(m.nombre || '').trim())
      .map((m: any) => ({
        id: String(m.id || m.codigo || '').trim(),
        codigo: String(m.codigo || m.id || '').trim(),
        nombre: String(m.nombre || '').trim(),
        marca: String(m.marca || m.municipio || '').trim(),
        referencia: String(m.referencia || m.telefono || '').trim(),
        tipo: String(m.tipo || m.zona || 'EQUIPO').trim(),
        unidad: String(m.unidad || (String(m.atributo || '').includes('·') ? String(m.atributo).split('·')[1] : 'UND') || 'UND').trim()
      }))

    if (res.catalogos.Actividades) {
      sincronizarActividadesDesdeBD(res.catalogos.Actividades)
    }

    entidadesCatalogo.value = extra
    if (!state.entidadSeleccionada || !extra.some(e => e.dominio === state.dominio && e.id === state.entidadSeleccionada?.id)) {
      state.entidadSeleccionada = extra.find(e => e.dominio === state.dominio) || null
    }
    catalogosCargados.value = true
  } catch (err: any) {
    errorEntidades.value = err?.message || 'Error al cargar entidades reales desde el servidor.'
  } finally {
    cargandoEntidades.value = false
  }
}

watch(
  () => props.visible,
  (val) => {
    if (val) {
      validationWarning.value = ''
      buscandoEntidad.value = false
      dropdownAbierto.value = false
      materialDropdownAbierto.value = false
      cargarEntidadesReales()
    }
  }
)

const entidadesFiltradas = computed(() => {
  const q = searchQuery.value.toLowerCase().trim()
  const base = entidadesCatalogo.value.filter(e => e.dominio === state.dominio)
  if (!q) return base.slice(0, 40)
  return base
    .filter(e =>
      e.nombre.toLowerCase().includes(q) ||
      e.muni.toLowerCase().includes(q) ||
      e.id.toLowerCase().includes(q)
    )
    .slice(0, 50)
})

const materialesFiltrados = computed(() => {
  const tokens = materialSearchQuery.value.toLowerCase().trim().split(/\s+/).filter(Boolean)
  if (!tokens.length) return materialesCatalogo.value.slice(0, 40)
  return materialesCatalogo.value
    .filter(m => {
      const hay = `${m.nombre} ${m.marca} ${m.referencia} ${m.codigo} ${m.tipo}`.toLowerCase()
      return tokens.every(tok => hay.includes(tok))
    })
    .slice(0, 40)
})

const actividadesDisponibles = computed(() => {
  if (state.tipo === 'interno') return actividadesInternoCatalogo.value
  const dom = actividadesCatalogo.value[state.dominio] || actividadesCatalogo.value.escuela
  return dom[state.modo] || dom.operativo
})

const actividadActual = computed(() => {
  return actividadesDisponibles.value.find(a => a.id === state.actividadId) || actividadesDisponibles.value[0]
})

const puntosActividadBase = computed(() => {
  if (state.tipo === 'interno') return 0
  return Number(actividadActual.value?.pts ?? 0)
})

const baremoCalculadoLabel = computed(() => {
  const total = puntosActividadBase.value * state.tecnicosCuadrilla
  return `${total.toFixed(1)} ${total === 1 ? 'pt' : 'pts'}`
})

const causasVisibles = computed(() => {
  return CAUSAS_LIST.filter(c => c.dominio === state.dominio && c.modo === state.modo)
})

const sugerenciasActivas = computed<MaterialRef[]>(() => {
  if (state.sinMateriales || state.tipo !== 'entidad') return []
  const itemsMap = new Map<string, MaterialRef>()

  state.causasSeleccionadas.forEach(cId => {
    const matList = SUGERENCIAS_MAP[cId] || []
    matList.forEach(m => {
      const key = `${m.familia}|${m.variante}`
      if (!itemsMap.has(key)) {
        itemsMap.set(key, { ...m })
      } else {
        itemsMap.get(key)!.cantidad = Math.max(itemsMap.get(key)!.cantidad, m.cantidad)
      }
    })
  })

  return Array.from(itemsMap.values())
})

const accesoRapidoBotones = computed(() => {
  if (state.dominio === 'escuela' && state.tipo === 'entidad') {
    return [
      { familia: 'MikroTik', label: '+ MikroTik', icon: 'router', cls: 'bg-orange-50 hover:bg-orange-100 text-orange-800 border-orange-200 font-semibold' },
      { familia: 'WiFi Institucional', label: '+ Cambium E510', icon: 'wifi', cls: 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200 font-semibold' },
      { familia: 'PoE & Energía', label: '+ PoE / Estab.', icon: 'bolt', cls: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200' },
      { familia: 'Antena CPE / WISP', label: '+ PowerBeam 5AC', icon: 'settings_input_antenna', cls: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' },
      { familia: 'Starlink', label: '+ Starlink', icon: 'satellite_alt', cls: 'bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border-cyan-300 font-bold' },
      { familia: 'Cableado & Red', label: '+ UTP / RJ45', icon: 'cable', cls: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' }
    ]
  }
  if (state.dominio === 'cliente' && state.tipo === 'entidad') {
    return [
      { familia: 'Routers Residenciales', label: '+ Router Navigator', icon: 'router', cls: 'bg-blue-50 hover:bg-blue-100 text-blue-800 border-blue-200 font-bold' },
      { familia: 'Antena CPE / WISP', label: '+ LiteBeam / CPE', icon: 'settings_input_antenna', cls: 'bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200 font-semibold' },
      { familia: 'Fibra Óptica', label: '+ Fibra Drop / ONT', icon: 'linear_scale', cls: 'bg-rose-50 hover:bg-rose-100 text-rose-800 border-rose-200' },
      { familia: 'PoE & Energía', label: '+ PoE 24V', icon: 'power', cls: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200' },
      { familia: 'Cableado & Red', label: '+ UTP / RJ45', icon: 'cable', cls: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' }
    ]
  }
  return [
    { familia: 'Sistema Solar SFV', label: '+ Batería / EPEVER', icon: 'solar_power', cls: 'bg-yellow-50 hover:bg-yellow-100 text-yellow-800 border-yellow-200 font-bold' },
    { familia: 'Radio Troncal', label: '+ Mimosa / Plato', icon: 'settings_input_antenna', cls: 'bg-cyan-50 hover:bg-cyan-100 text-cyan-800 border-cyan-200 font-semibold' },
    { familia: 'MikroTik', label: '+ MikroTik Torre', icon: 'router', cls: 'bg-orange-50 hover:bg-orange-100 text-orange-800 border-orange-200' },
    { familia: 'PoE & Energía', label: '+ PoE Pasivo Giga', icon: 'bolt', cls: 'bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200' },
    { familia: 'Cableado & Red', label: '+ UTP Blindado', icon: 'cable', cls: 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200' }
  ]
})

const resumenCarrito = computed(() => {
  let und = 0
  let mts = 0
  state.carritoMateriales.forEach((m: any) => {
    const cant = Number(m.cantidad || 0)
    const u = String(m.unidad || 'UND').toUpperCase().trim()
    if (u === 'MTS' || u === 'METROS' || u === 'M' || /cable|fibra/i.test(m.variante || '')) {
      mts += cant
    } else {
      und += cant
    }
  })
  return { und, mts }
})
const totalUnidadesCarrito = computed(() => resumenCarrito.value.und)
const resumenCarritoTexto = computed(() => {
  const { und, mts } = resumenCarrito.value
  if (und > 0 && mts > 0) return `${und} UND · ${mts} MTS`
  if (mts > 0) return `${mts} MTS`
  return `${und} UND`
})

function setPrioridad(p: PrioridadNivel) {
  state.prioridad = p
}

function setTipoTicket(tipo: TipoTicket) {
  if (tipo === state.tipo) return
  state.tipo = tipo
  validationWarning.value = ''
  buscandoEntidad.value = false
  dropdownAbierto.value = false
  materialDropdownAbierto.value = false
  if (tipo === 'interno') {
    state.carritoMateriales = []
    state.sinMateriales = true
  } else {
    state.sinMateriales = false
  }
  const primera = actividadesDisponibles.value[0]
  if (primera) {
    state.actividadId = primera.id
    if (tipo === 'entidad' && primera.causaDefault) {
      state.causasSeleccionadas = [primera.causaDefault]
    }
  }
}

function cambiarDominio(nuevoDominio: DominioEntidad) {
  if (nuevoDominio === state.dominio) return
  state.dominio = nuevoDominio
  altaClienteVisible.value = false
  buscandoEntidad.value = false
  dropdownAbierto.value = false
  searchQuery.value = ''
  validationWarning.value = ''

  const primeraEnt = entidadesCatalogo.value.find(e => e.dominio === nuevoDominio) || null
  state.entidadSeleccionada = primeraEnt

  const primeraAct = actividadesDisponibles.value[0]
  if (primeraAct) {
    state.actividadId = primeraAct.id
    state.causasSeleccionadas = primeraAct.causaDefault ? [primeraAct.causaDefault] : []
  } else {
    state.causasSeleccionadas = []
  }

  state.equiposRetiro = JSON.parse(JSON.stringify(EQUIPOS_RETIRO_TEMPLATE[nuevoDominio] || EQUIPOS_RETIRO_TEMPLATE.escuela))
}

function cambiarModo(nuevoModo: ModoOperacion) {
  if (nuevoModo === state.modo) return
  if (nuevoModo === 'retiro') {
    state.carritoMateriales = []
    state.equiposRetiro = JSON.parse(JSON.stringify(EQUIPOS_RETIRO_TEMPLATE[state.dominio] || EQUIPOS_RETIRO_TEMPLATE.escuela))
  }
  state.modo = nuevoModo
  const primeraAct = actividadesDisponibles.value[0]
  if (primeraAct) {
    state.actividadId = primeraAct.id
    state.causasSeleccionadas = primeraAct.causaDefault ? [primeraAct.causaDefault] : []
  } else {
    state.causasSeleccionadas = []
  }
  validationWarning.value = ''
}

function seleccionarActividad(actId: string) {
  state.actividadId = actId
  const actObj = actividadesDisponibles.value.find(a => a.id === actId)
  if (state.tipo === 'entidad' && actObj?.causaDefault) {
    state.causasSeleccionadas = [actObj.causaDefault]
  }
  validationWarning.value = ''
  highlightSugerencias.value = true
  setTimeout(() => { highlightSugerencias.value = false }, 500)
}

function seleccionarEntidad(ent: EntidadItem) {
  state.entidadSeleccionada = ent
  dropdownAbierto.value = false
  buscandoEntidad.value = false
  searchQuery.value = ''
  validationWarning.value = ''
}

function limpiarBuscador() {
  searchQuery.value = ''
  dropdownAbierto.value = true
  searchInputRef.value?.focus()
}

async function activarCambioEntidad() {
  searchQuery.value = ''
  buscandoEntidad.value = true
  dropdownAbierto.value = true
  await nextTick()
  searchInputRef.value?.focus()
}

function cancelarCambioEntidad() {
  buscandoEntidad.value = false
  dropdownAbierto.value = false
  searchQuery.value = ''
}

function abrirModalNuevoCliente() {
  dropdownAbierto.value = false
  materialDropdownAbierto.value = false
  altaClienteVisible.value = true
}

function cerrarModalNuevoCliente() {
  altaClienteVisible.value = false
}

function onClienteCreadoEnTicket(c: any) {
  const nuevoCliente: EntidadItem = {
    id: String(c.id || c.cliente_id),
    dominio: 'cliente',
    nombre: String(c.nombre_completo || c.nombre || '').trim().toUpperCase(),
    muni: String(c.municipio || c.zona || '').trim().toUpperCase(),
    coords: String(
      c.coords ||
      (c.latitud && c.longitud ? `${c.latitud}, ${c.longitud}` : '')
    ),
    tel: String(c.telefono || '').trim(),
    contacto: String(c.contacto_respaldo_nombre || c.contacto || c.telefono || 'Por verificar en sitio').trim(),
    estado: 'online'
  }

  const idx = entidadesCatalogo.value.findIndex(e => e.dominio === 'cliente' && e.id === nuevoCliente.id)
  if (idx >= 0) entidadesCatalogo.value.splice(idx, 1, nuevoCliente)
  else entidadesCatalogo.value.unshift(nuevoCliente)

  seleccionarEntidad(nuevoCliente)
  altaClienteVisible.value = false
  showToast(`Cliente registrado en BD: #${nuevoCliente.id}`)
}

function toggleCausa(causaId: string) {
  const idx = state.causasSeleccionadas.indexOf(causaId)

  if (idx > -1) {
    state.causasSeleccionadas.splice(idx, 1)
  } else {
    state.causasSeleccionadas.push(causaId)
  }

  validationWarning.value = ''
  highlightSugerencias.value = true
  setTimeout(() => { highlightSugerencias.value = false }, 600)
}

function variantesPorFamilia(familia: string, actual: string) {
  const famObj = FAMILIAS_EQUIPOS.find(f => f.familia === familia)
  const list = famObj ? [...famObj.variantes] : [actual]
  if (actual && !list.includes(actual)) list.unshift(actual)
  return list
}

function resolverMaterialBD(variante: string, materialId?: string) {
  if (materialId) {
    const byId = materialesCatalogo.value.find(m => m.id === materialId)
    if (byId) return byId
  }
  const vNorm = String(variante || '').trim().toUpperCase()
  return materialesCatalogo.value.find(m => m.nombre.trim().toUpperCase() === vNorm) || null
}

function sincronizarMaterialCarrito(item: CarritoItem) {
  const matBd = resolverMaterialBD(item.variante)
  if (matBd) {
    item.material_id = matBd.id
    item.unidad = matBd.unidad || item.unidad
  }
}

function agregarItemBodegaRapido(familia: string) {
  const famObj = FAMILIAS_EQUIPOS.find(f => f.familia === familia)
  if (!famObj) return
  let defaultVariante = famObj.variantes[0]
  if (state.dominio === 'cliente' && familia === 'Antena CPE / WISP') {
    defaultVariante = famObj.variantes.find(v => v.includes('LITEBEAM 5AC')) || famObj.variantes[0]
  } else if (state.dominio === 'infraestructura' && familia === 'MikroTik') {
    defaultVariante = famObj.variantes.find(v => v.includes('960 PGS')) || famObj.variantes[0]
  } else if (state.dominio === 'infraestructura' && familia === 'PoE & Energía') {
    defaultVariante = famObj.variantes.find(v => v.includes('PASIVO 1 GBPS')) || famObj.variantes[0]
  }
  const defaultCant = familia === 'Cableado & Red' && defaultVariante.includes('UTP') ? 20 : 1
  agregarItemBodega(familia, defaultVariante, defaultCant)
}

function agregarItemBodega(familia: string, variante: string, cantidad: number, conToast = true, materialId?: string) {
  state.sinMateriales = false
  validationWarning.value = ''
  const matBd = resolverMaterialBD(variante, materialId)
  const nombreReal = matBd ? matBd.nombre : variante
  const matIdReal = matBd ? matBd.id : materialId
  const famObj = FAMILIAS_EQUIPOS.find(f => f.familia === familia)
  const unidad = (matBd?.unidad || famObj?.unidad || 'UND').trim()
  const exist = state.carritoMateriales.find(m => !m.fromDb && m.familia === familia && m.variante === nombreReal)
  if (exist) {
    exist.cantidad += cantidad
    if (matIdReal) exist.material_id = matIdReal
  } else {
    state.carritoMateriales.push({ material_id: matIdReal, familia, variante: nombreReal, cantidad, unidad })
  }
  if (conToast) showToast(`+${cantidad} ${nombreReal}`)
}

function agregarMaterialDesdeBD(mat: MaterialDbItem) {
  state.sinMateriales = false
  validationWarning.value = ''
  const nombreMat = mat.nombre.trim()
  const unidad = (mat.unidad || 'UND').trim()
  const familiaLabel = [mat.marca, mat.tipo].filter(Boolean).join(' · ') || 'BODEGA'
  const exist = state.carritoMateriales.find(m => m.fromDb && (m.material_id === mat.id || m.variante === nombreMat))
  if (exist) {
    exist.cantidad += 1
  } else {
    state.carritoMateriales.push({
      material_id: mat.id,
      familia: familiaLabel,
      variante: nombreMat,
      cantidad: 1,
      unidad,
      fromDb: true
    })
  }
  materialSearchQuery.value = ''
  materialDropdownAbierto.value = false
  showToast(`+1 ${nombreMat}`)
}

function agregarTodasSugerencias() {
  const items = sugerenciasActivas.value
  if (!items.length) return
  items.forEach(item => agregarItemBodega(item.familia, item.variante, item.cantidad, false, item.materialId))
  showToast(`${items.length} materiales agregados`)
}

function modificarCantidadCarrito(index: number, delta: number) {
  if (!state.carritoMateriales[index]) return
  state.carritoMateriales[index].cantidad += delta
  if (state.carritoMateriales[index].cantidad <= 0) {
    state.carritoMateriales.splice(index, 1)
  }
}

function eliminarItemCarrito(index: number) {
  state.carritoMateriales.splice(index, 1)
}

function toggleSinMateriales(checked: boolean) {
  state.sinMateriales = checked
  if (checked) {
    state.carritoMateriales = []
    validationWarning.value = ''
  }
}

function ajustarTecnicos(delta: number) {
  state.tecnicosCuadrilla = Math.max(1, Math.min(4, state.tecnicosCuadrilla + delta))
}

function handleFotosSeleccionadas(event: Event) {
  const input = event.target as HTMLInputElement
  const files = Array.from(input.files || [])
  if (!files.length) return

  const remaining = 3 - state.fotos.length
  if (remaining <= 0) {
    showToast('Máximo 3 fotos permitidas')
    return
  }

  files.slice(0, remaining).forEach(file => {
    const reader = new FileReader()
    reader.onload = (e) => {
      state.fotos.push({
        name: file.name,
        size: `${Math.round(file.size / 1024)} KB`,
        dataUrl: String(e.target?.result || '')
      })
    }
    reader.readAsDataURL(file)
  })
  input.value = ''
}

function eliminarFoto(idx: number) {
  state.fotos.splice(idx, 1)
}

function construirPayload() {
  return {
    ticket: {
      timestamp: new Date().toISOString(),
      tipo: state.tipo,
      dominio: state.tipo === 'entidad' ? state.dominio : null,
      modo: state.tipo === 'entidad' ? state.modo : 'interno',
      prioridad: state.prioridad,
      cuadrilla_tecnicos: state.tecnicosCuadrilla
    },
    entidad: state.tipo === 'entidad' && state.entidadSeleccionada
      ? {
          id: state.entidadSeleccionada.id,
          nombre: state.entidadSeleccionada.nombre,
          municipio: state.entidadSeleccionada.muni,
          coordenadas: state.entidadSeleccionada.coords,
          contacto: state.entidadSeleccionada.contacto,
          telefono: state.entidadSeleccionada.tel
        }
      : null,
    interno: state.tipo === 'interno'
      ? {
          tarea_codigo: actividadActual.value?.id || state.adminTask,
          justificacion: state.adminJustificacion
        }
      : null,
    actividad_baremo: {
      id: actividadActual.value?.id || 'ACT-0004',
      nombre: actividadActual.value?.nombreOficial || actividadActual.value?.nombre || 'Correctivo',
      tipo: actividadActual.value?.tipo || 'Correctivo',
      puntos_base: puntosActividadBase.value,
      puntos_calculados: Number((puntosActividadBase.value * state.tecnicosCuadrilla).toFixed(1))
    },
    diagnostico: state.tipo === 'entidad'
      ? {
          causas_identificadas: state.causasSeleccionadas.map(id => CAUSAS_LIST.find(c => c.id === id)?.label || id),
          soluciones_propuestas: [],
          observaciones_campo: state.observacionesCampo.trim()
        }
      : null,
    materiales: state.tipo === 'entidad' && state.modo === 'operativo'
      ? {
          sin_materiales: state.sinMateriales,
          items: state.carritoMateriales
        }
      : null,
    retiro_bodega: state.tipo === 'entidad' && state.modo === 'retiro'
      ? {
          notificar_bodega: true,
          tipo_operacion: 'RETIRO_MATERIALES',
          destino: 'Bodega Principal',
          mensaje: 'Se retirarán materiales/equipos en sitio para reingreso a Bodega'
        }
      : null,
    evidencias_adjuntas: state.fotos
  }
}

function guardarBorrador() {
  try {
    localStorage.setItem('teleops_fieldops_draft', JSON.stringify(construirPayload()))
  } catch (_) {}
  showToast('Borrador guardado en caché local')
}

async function emitirTicketOperativo() {
  if (state.tipo === 'entidad') {
    if (!state.entidadSeleccionada) {
      validationWarning.value = 'Debe seleccionar una entidad válida.'
      return
    }
    if (state.causasSeleccionadas.length === 0) {
      validationWarning.value = 'Seleccione al menos un diagnóstico / causa.'
      return
    }
    if (state.modo === 'operativo' && state.carritoMateriales.length === 0 && !state.sinMateriales) {
      validationWarning.value = "Agregue el material a llevar o marque 'No se requirieron materiales'."
      return
    }
  } else if (!state.adminJustificacion.trim()) {
    validationWarning.value = 'Ingrese la justificación operativa de la tarea interna.'
    return
  }

  validationWarning.value = ''
  emitiendo.value = true
  try {
    const payload = construirPayload()
    const res = await api.crearTicket(payload)
    if (res?.ok && res.ticket) {
      emit('creado', res.ticket)
      showToast(`¡Ticket ${res.ticket.numero_ticket} emitido con éxito!`)
      setTimeout(() => {
        emit('close')
      }, 350)
    } else {
      validationWarning.value = res?.error || 'No se pudo emitir la orden de trabajo.'
    }
  } catch (err: any) {
    validationWarning.value = err?.message || 'Error al guardar ticket en servidor local'
  } finally {
    emitiendo.value = false
  }
}

function cerrarModal() {
  emit('close')
}

function handleDocClick(e: MouseEvent) {
  if (comboboxRef.value && !comboboxRef.value.contains(e.target as Node)) {
    dropdownAbierto.value = false
  }
  if (matComboboxRef.value && !matComboboxRef.value.contains(e.target as Node)) {
    materialDropdownAbierto.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!props.visible || altaClienteVisible.value) return
  if (e.key === 'Escape') {
    if (lightboxFoto.value) lightboxFoto.value = null
    else if (materialDropdownAbierto.value) materialDropdownAbierto.value = false
    else if (dropdownAbierto.value) dropdownAbierto.value = false
    else cerrarModal()
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    emitirTicketOperativo()
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocClick)
  document.addEventListener('keydown', handleKeydown)
})

onUnmounted(() => {
  document.removeEventListener('click', handleDocClick)
  document.removeEventListener('keydown', handleKeydown)
})
</script>

<style scoped>
.custom-scrollbar::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.custom-scrollbar::-webkit-scrollbar-track {
  background: #f1f5f9;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb {
  background: #cbd5e1;
  border-radius: 4px;
}
.custom-scrollbar::-webkit-scrollbar-thumb:hover {
  background: #94a3b8;
}
</style>
