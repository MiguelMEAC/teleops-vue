<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-[9800] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2.5 sm:p-4"
      @click.self="cerrarModal"
    >
      <div
        class="w-full max-w-[960px] bg-white rounded-2xl shadow-2xl border border-slate-200 flex flex-col max-h-[90vh] overflow-hidden"
        @click.stop="nodoDropdownAbierto = false"
      >
        <!-- TOPBAR BENTO ESTILO PRINCIPAL -->
        <div class="fk-bento-topbar flex items-center justify-between p-3 px-4 sm:p-4 sm:px-6 bg-white border-b border-slate-200 shrink-0">
          <div class="flex items-center gap-3">
            <span class="w-8 h-8 rounded-lg bg-[#0B132B] text-white flex items-center justify-center font-bold shadow-2xs">
              <span class="material-symbols-outlined text-[20px]">receipt_long</span>
            </span>
            <div class="flex flex-col text-left">
              <div class="flex items-center gap-2">
                <h3 class="text-sm sm:text-base text-slate-900 font-bold m-0 leading-tight">
                  {{ esEdicion ? 'Editar Cliente' : 'Crear Cliente' }}
                </h3>
                <span
                  v-if="esEdicion && form.cliente_id"
                  class="px-2 py-0.5 rounded bg-slate-100 text-[#0B132B] font-data-mono text-xs font-bold border border-slate-200"
                >
                  {{ form.cliente_id }}
                </span>
              </div>
              <div class="flex items-center gap-2">
                <span class="text-[11px] text-slate-500">
                  OCA TICS Suite · LockService::MutexEnabled (V8) ·
                  <span class="font-data-mono text-slate-700 font-bold">Ctrl+Enter ↵</span>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            class="p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
            @click="cerrarModal"
            title="Cerrar"
          >
            <span class="material-symbols-outlined text-[20px]">close</span>
          </button>
        </div>

        <!-- BODY SCROLLABLE BENTO 8:4 -->
        <div class="p-3.5 sm:p-6 overflow-y-auto flex-1 min-h-0 bg-[#F4F6F9]">
          <form class="w-full" @submit.prevent="guardarCliente">
            <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start text-left">
              <!-- COLUMNA IZQUIERDA (8 COLS) -->
              <div class="lg:col-span-8 flex flex-col gap-5">
                <!-- TARJETA 1: IDENTIFICACIÓN DEL CLIENTE -->
                <div class="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3.5">
                  <div class="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <h4 class="text-sm font-semibold text-slate-900 flex items-center gap-2 m-0">
                      <span class="material-symbols-outlined text-[18px] text-[#0B132B]">person</span>
                      <span>Identificación del Cliente</span>
                    </h4>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Nombre Completo</span>
                      <span class="text-rose-500 font-data-mono font-bold ml-0.5">*</span>
                    </label>
                    <input
                      ref="nombreInputRef"
                      v-model="form.nombre_completo"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>N° Abonado</span>
                    </label>
                    <input
                      v-model="form.numero_abonado"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Documento / NIT</span>
                    </label>
                    <input
                      v-model="form.documento"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Dirección de Servicio</span>
                    </label>
                    <input
                      v-model="form.direccion"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Municipio</span>
                    </label>
                    <input
                      v-model="form.municipio"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>
                </div>

                <!-- TARJETA 2: PARÁMETROS DE CONECTIVIDAD -->
                <div class="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3.5">
                  <div class="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <h4 class="text-sm font-semibold text-slate-900 flex items-center gap-2 m-0">
                      <span class="material-symbols-outlined text-[18px] text-[#0B132B]">router</span>
                      <span>Parámetros de Conectividad</span>
                    </h4>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Tecnología</span>
                    </label>
                    <select
                      v-model="form.tecnologia"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    >
                      <option value="">Seleccione...</option>
                      <option v-for="tec in TECNOLOGIAS_OFICIALES" :key="tec" :value="tec">{{ tec }}</option>
                    </select>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Ancho de Banda</span>
                    </label>
                    <input
                      v-model="form.ancho_banda"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <!-- WIDGET SMART SEARCH NODO / REBOTE DE CONEXIÓN -->
                  <div class="flex flex-col gap-1" ref="nodoComboboxRef" @click.stop>
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Nodo / Rebote de Conexión</span>
                    </label>

                    <div class="relative">
                      <div class="relative flex items-center">
                        <span class="material-symbols-outlined absolute left-3 text-[18px] text-[#0B132B] pointer-events-none z-10">hub</span>
                        <input
                          v-model="form.nodo"
                          type="text"
                          @focus="abrirNodoDropdown"
                          @input="nodoDropdownAbierto = true"
                          placeholder="Buscar OLT, POP, Torre o Splitter..."
                          autocomplete="off"
                          class="w-full pl-9 pr-16 py-2 font-semibold text-xs text-slate-900 bg-slate-50 border border-slate-300 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                        />
                        <div class="absolute right-2 flex items-center gap-1 z-10">
                          <button
                            v-if="form.nodo"
                            type="button"
                            @click.stop="form.nodo = ''; nodoDropdownAbierto = true"
                            class="p-1 text-slate-400 hover:text-slate-700 rounded text-xs cursor-pointer"
                            title="Limpiar"
                          >
                            <span class="material-symbols-outlined text-[14px]">close</span>
                          </button>
                          <button
                            type="button"
                            @click.stop="toggleNodoDropdown"
                            class="p-1 px-1.5 bg-slate-200/80 text-slate-600 hover:text-slate-900 rounded text-[11px] cursor-pointer"
                            title="Desplegar catálogo"
                          >
                            <span class="material-symbols-outlined text-[14px]">
                              {{ nodoDropdownAbierto ? 'expand_less' : 'expand_more' }}
                            </span>
                          </button>
                        </div>
                      </div>

                      <!-- Dropdown Catálogo Infraestructura & Nodos -->
                      <div
                        v-if="nodoDropdownAbierto"
                        class="absolute top-full left-0 right-0 mt-1 z-50 bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden"
                      >
                        <div class="p-2 px-3 bg-slate-50 border-b border-slate-200 flex justify-between items-center text-[11px] font-bold text-slate-500 uppercase">
                          <span class="inline-flex items-center gap-1.5">
                            <span class="material-symbols-outlined text-[15px]">cell_tower</span>
                            Catálogo de Infraestructura &amp; Nodos
                          </span>
                          <span class="px-1.5 py-0.5 rounded-full bg-slate-200/70 text-[#0B132B] font-data-mono">
                            {{ nodosFiltrados.length }} disp.
                          </span>
                        </div>
                        <div class="max-h-56 overflow-y-auto py-1 divide-y divide-slate-100">
                          <div
                            v-for="n in nodosFiltrados.slice(0, 60)"
                            :key="n.id + n.nombre"
                            @click.stop="seleccionarNodo(n)"
                            class="flex items-center justify-between p-2 px-3 cursor-pointer transition-colors"
                            :class="esNodoSeleccionado(n) ? 'bg-sky-50 border-l-4 border-l-sky-700' : 'hover:bg-slate-50'"
                          >
                            <div class="flex flex-col min-w-0">
                              <div class="flex items-center gap-1.5">
                                <span class="font-semibold text-xs text-slate-900 truncate inline-flex items-center gap-1">
                                  <span class="material-symbols-outlined text-[14px] text-sky-700">cell_tower</span>
                                  {{ n.nombre }}
                                </span>
                                <span v-if="n.id" class="font-data-mono text-[10px] text-slate-500">#{{ n.id }}</span>
                              </div>
                              <span class="text-[11px] text-slate-500 truncate inline-flex items-center gap-1">
                                {{ n.municipio || '' }} ·
                                <span class="material-symbols-outlined text-[12px]">location_on</span>
                                {{ n.zona || 'Sin Zona' }}
                              </span>
                            </div>
                            <span class="px-2 py-0.5 rounded bg-slate-100 text-[#0B132B] font-data-mono text-[10px] font-bold uppercase shrink-0">
                              {{ n.tipo || 'Nodo' }}
                            </span>
                          </div>
                          <div v-if="nodosFiltrados.length === 0" class="p-3 text-center text-slate-500 text-xs">
                            Sin coincidencias para "<strong>{{ form.nodo }}</strong>"
                          </div>
                        </div>
                      </div>

                      <!-- Preview Verificado / Nodo especificado -->
                      <div v-if="form.nodo.trim()" class="mt-2">
                        <div
                          v-if="nodoCoincidente"
                          class="flex items-center gap-2.5 p-2 px-3 bg-emerald-50 border border-emerald-200 rounded-lg text-xs text-emerald-900"
                        >
                          <span class="material-symbols-outlined text-[18px] text-emerald-600">verified</span>
                          <div class="flex-1 leading-tight min-w-0">
                            <strong class="text-emerald-950 font-semibold">{{ nodoCoincidente.nombre }}</strong>
                            <small v-if="nodoCoincidente.id" class="text-emerald-700 font-data-mono ml-1">(#{{ nodoCoincidente.id }})</small>
                            <br />
                            <span class="text-emerald-800 text-[11px] flex items-center gap-1 flex-wrap mt-0.5">
                              <span v-if="nodoCoincidente.municipio" class="inline-flex items-center gap-0.5">
                                <span class="material-symbols-outlined text-[13px]">apartment</span>
                                {{ nodoCoincidente.municipio }}
                              </span>
                              <span v-if="nodoCoincidente.municipio && nodoCoincidente.zona">·</span>
                              <span v-if="nodoCoincidente.zona" class="inline-flex items-center gap-0.5">
                                <span class="material-symbols-outlined text-[13px]">location_on</span>
                                {{ nodoCoincidente.zona }}
                              </span>
                            </span>
                          </div>
                          <span class="px-2 py-0.5 rounded bg-emerald-600 text-white text-[10px] uppercase font-bold shrink-0">
                            Verificado
                          </span>
                        </div>
                        <div
                          v-else
                          class="flex items-center gap-2 p-2 px-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700"
                        >
                          <span class="material-symbols-outlined text-[16px] text-slate-500">info</span>
                          <div class="flex-1 leading-tight">
                            <strong>Nodo / Torre especificada:</strong> {{ form.nodo.trim() }}
                          </div>
                        </div>
                      </div>
                    </div>

                    <small class="text-slate-500 text-[11px] mt-0.5">
                      Seleccione o busque la torre, nodo o rebote de infraestructura al cual se conecta el cliente.
                    </small>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>IP WAN</span>
                    </label>
                    <input
                      v-model="form.ip_wan"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>
                </div>

                <!-- TARJETA 3: UBICACIÓN CARTOGRÁFICA -->
                <div class="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3.5">
                  <div class="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <h4 class="text-sm font-semibold text-slate-900 flex items-center gap-2 m-0">
                      <span class="material-symbols-outlined text-[18px] text-[#0B132B]">pin_drop</span>
                      <span>Ubicación Cartográfica</span>
                    </h4>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Latitud</span>
                    </label>
                    <input
                      v-model="form.latitud"
                      type="text"
                      placeholder="Ej: 7.125390"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Longitud</span>
                    </label>
                    <input
                      v-model="form.longitud"
                      type="text"
                      placeholder="Ej: -73.119800"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                    <div class="mt-0.5">
                      <button
                        type="button"
                        @click="verificarCoordenadasMapa"
                        class="mt-1.5 inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-blue-50 hover:bg-blue-100 active:scale-95 text-blue-700 text-xs font-semibold border border-blue-200 transition-all cursor-pointer shadow-2xs"
                      >
                        <span class="material-symbols-outlined text-[15px]">pin_drop</span>
                        <span>📍 Verificar Coordenadas en Mapa Leaflet</span>
                      </button>
                    </div>

                    <!-- Mini-mapa inline de verificación -->
                    <div
                      v-if="mapaCoordsVisible && coordsValidas"
                      class="mt-2 rounded-xl border border-blue-200 overflow-hidden bg-slate-50 shadow-2xs"
                    >
                      <div class="px-3 py-1.5 bg-blue-50 border-b border-blue-200 flex items-center justify-between text-[11px] text-blue-900 font-semibold">
                        <span class="font-data-mono">{{ coordsValidas.lat.toFixed(6) }}, {{ coordsValidas.lng.toFixed(6) }}</span>
                        <div class="flex items-center gap-2">
                          <a
                            :href="`https://www.google.com/maps?q=${coordsValidas.lat},${coordsValidas.lng}`"
                            target="_blank"
                            rel="noopener noreferrer"
                            class="text-blue-700 hover:underline"
                          >
                            Abrir Mapa ↗
                          </a>
                          <button type="button" @click="mapaCoordsVisible = false" class="text-slate-500 hover:text-slate-800 cursor-pointer">
                            ✕
                          </button>
                        </div>
                      </div>
                      <iframe
                        :src="osmEmbedUrl"
                        class="w-full h-44 border-0"
                        loading="lazy"
                        title="Verificación de coordenadas"
                      ></iframe>
                    </div>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Zona</span>
                    </label>
                    <select
                      v-model="form.zona"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    >
                      <option value="">Seleccione...</option>
                      <option v-for="z in ZONAS_OFICIALES" :key="z" :value="z">{{ z }}</option>
                    </select>
                  </div>
                </div>
              </div>

              <!-- COLUMNA DERECHA (4 COLS) -->
              <div class="lg:col-span-4 flex flex-col gap-5">
                <!-- TARJETA 4: CANALES DE CONTACTO -->
                <div class="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3.5">
                  <div class="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <h4 class="text-sm font-semibold text-slate-900 flex items-center gap-2 m-0">
                      <span class="material-symbols-outlined text-[18px] text-[#0B132B]">contact_phone</span>
                      <span>Canales de Contacto</span>
                    </h4>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Teléfono</label>
                    <input
                      v-model="form.telefono"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Teléfono Respaldo</label>
                    <input
                      v-model="form.telefono_respaldo"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Nombre Contacto Respaldo</label>
                    <input
                      v-model="form.contacto_respaldo_nombre"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Cargo Contacto Respaldo</label>
                    <input
                      v-model="form.contacto_respaldo_cargo"
                      type="text"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>
                </div>

                <!-- TARJETA 5: ESTADO Y DIAGNÓSTICO -->
                <div class="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3.5">
                  <div class="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <h4 class="text-sm font-semibold text-slate-900 flex items-center gap-2 m-0">
                      <span class="material-symbols-outlined text-[18px] text-[#0B132B]">health_and_safety</span>
                      <span>Estado y Diagnóstico</span>
                    </h4>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Fallas Reportadas</label>
                    <input
                      v-model="form.fallas"
                      type="number"
                      step="0.01"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs font-data-mono text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider">Activo</label>
                    <select
                      v-model="form.activo"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    >
                      <option value="SI">SI</option>
                      <option value="NO">NO</option>
                    </select>
                  </div>
                </div>

                <!-- TARJETA 6: AUDITORÍA -->
                <div class="bg-white rounded-xl border border-slate-200 shadow-xs p-4 space-y-3.5">
                  <div class="flex items-center justify-between pb-2.5 border-b border-slate-100">
                    <h4 class="text-sm font-semibold text-slate-900 flex items-center gap-2 m-0">
                      <span class="material-symbols-outlined text-[18px] text-[#0B132B]">history_edu</span>
                      <span>Auditoría</span>
                    </h4>
                  </div>

                  <div class="flex flex-col gap-1">
                    <label class="text-[11px] font-bold text-slate-600 uppercase tracking-wider flex items-center justify-between">
                      <span>Motivo / justificación</span>
                      <span v-if="esEdicion" class="text-rose-500 font-data-mono font-bold ml-0.5">*</span>
                    </label>
                    <input
                      v-model="form.motivo"
                      type="text"
                      :placeholder="esEdicion ? 'Obligatorio para justificar cambios' : 'Opcional en creación, obligatorio en edición'"
                      class="w-full px-3 py-2 bg-white border border-slate-300 rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:ring-sky-500/30 focus:border-sky-700"
                    />
                  </div>
                </div>
              </div>
            </div>
          </form>
        </div>

        <!-- MENSAJE DE VALIDACIÓN ESTILO FORMKIT -->
        <div
          v-if="errorMsg"
          class="px-4 py-2 bg-rose-50 border-t border-rose-200 text-rose-800 text-xs font-medium flex items-center gap-2 shrink-0"
        >
          <span class="material-symbols-outlined text-[16px] text-rose-600">error</span>
          <span>{{ errorMsg }}</span>
        </div>

        <!-- FOOTER BENTO -->
        <div class="fk-bento-footer flex items-center justify-between p-3 px-4 sm:p-4 sm:px-6 bg-white border-t border-slate-200 shrink-0">
          <div class="flex items-center gap-2">
            <button
              type="button"
              :disabled="guardando"
              @click="cerrarModal"
              class="px-3 sm:px-4 py-2 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-semibold transition-colors cursor-pointer"
            >
              Cancelar
            </button>
          </div>

          <div class="flex items-center gap-4">
            <div class="max-sm:hidden flex flex-col text-right">
              <span class="text-[11px] text-emerald-600 font-semibold">Validación FormKit: Completa</span>
              <span class="font-data-mono text-[10px] text-slate-400">LockService(30000ms)</span>
            </div>
            <button
              type="button"
              :disabled="guardando"
              @click="guardarCliente"
              class="px-4 sm:px-5 py-2.5 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-60 text-white text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer"
            >
              <span class="material-symbols-outlined text-[18px]" :class="{ 'animate-spin': guardando }">
                {{ guardando ? 'refresh' : 'check_circle' }}
              </span>
              <span>
                {{ guardando ? 'Guardando (LockService)...' : (esEdicion ? 'Guardar Cambios' : 'Crear Registro') }}
              </span>
            </button>
          </div>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, reactive, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { api } from '@/services/api'

export interface NodoInfraOption {
  id: string
  nombre: string
  municipio?: string
  zona?: string
  tipo?: string
}

const props = withDefaults(
  defineProps<{
    visible: boolean
    clienteEditar?: any | null
    nodosInfraestructura?: NodoInfraOption[]
  }>(),
  {
    clienteEditar: null,
    nodosInfraestructura: () => []
  }
)

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'saved', cliente: any, accion: 'creado' | 'actualizado'): void
}>()

const TECNOLOGIAS_OFICIALES = ['FIBRAOPTICA', 'FTTH', 'RADIOENLACE'] as const
const ZONAS_OFICIALES = [
  'BARBOSA',
  'BUCARAMANGA',
  'CIMITARRA',
  'EL CARMEN DE CHUCURI',
  'FLORIDABLANCA',
  'MALAGA',
  'PIEDECUESTA',
  'SABANA DE TORRES',
  'SAN GIL'
] as const

const nombreInputRef = ref<HTMLInputElement | null>(null)
const nodoComboboxRef = ref<HTMLElement | null>(null)
const nodoDropdownAbierto = ref(false)
const mapaCoordsVisible = ref(false)
const guardando = ref(false)
const errorMsg = ref('')
const nodosLocales = ref<NodoInfraOption[]>([])

const form = reactive({
  cliente_id: '',
  nombre_completo: '',
  numero_abonado: '',
  documento: '',
  direccion: '',
  municipio: '',
  tecnologia: '',
  ancho_banda: '',
  nodo: '',
  ip_wan: '',
  latitud: '',
  longitud: '',
  zona: '',
  telefono: '',
  telefono_respaldo: '',
  contacto_respaldo_nombre: '',
  contacto_respaldo_cargo: '',
  fallas: '',
  activo: 'SI',
  motivo: ''
})

const esEdicion = computed(() => Boolean(props.clienteEditar && (props.clienteEditar.cliente_id || props.clienteEditar.id)))

const listaNodos = computed<NodoInfraOption[]>(() => {
  if (props.nodosInfraestructura && props.nodosInfraestructura.length > 0) {
    return props.nodosInfraestructura
  }
  return nodosLocales.value
})

const nodosFiltrados = computed(() => {
  const q = form.nodo.trim().toLowerCase()
  if (!q) return listaNodos.value
  return listaNodos.value.filter(n => {
    const cad = `${n.id || ''} ${n.nombre || ''} ${n.municipio || ''} ${n.zona || ''}`.toLowerCase()
    return cad.includes(q)
  })
})

const nodoCoincidente = computed(() => {
  const val = form.nodo.trim().toUpperCase()
  if (!val) return null
  return listaNodos.value.find(n => String(n.nombre || '').trim().toUpperCase() === val) || null
})

const coordsValidas = computed(() => {
  const lat = parseFloat(String(form.latitud || '').trim())
  const lng = parseFloat(String(form.longitud || '').trim())
  if (isNaN(lat) || isNaN(lng) || (lat === 0 && lng === 0)) return null
  return { lat, lng }
})

const osmEmbedUrl = computed(() => {
  if (!coordsValidas.value) return ''
  const { lat, lng } = coordsValidas.value
  const d = 0.008
  return `https://www.openstreetmap.org/export/embed.html?bbox=${lng - d},${lat - d},${lng + d},${lat + d}&layer=mapnik&marker=${lat},${lng}`
})

function resetFormDesdeProps() {
  errorMsg.value = ''
  mapaCoordsVisible.value = false
  nodoDropdownAbierto.value = false
  const c = props.clienteEditar
  if (c) {
    let lat = String(c.latitud ?? '').trim()
    let lng = String(c.longitud ?? '').trim()
    if ((!lat || !lng) && typeof c.coords === 'string' && c.coords.includes(',')) {
      const partes = c.coords.split(',').map((s: string) => s.trim())
      lat = lat || partes[0] || ''
      lng = lng || partes[1] || ''
    }
    const activoNorm =
      c.activo === false || String(c.activo || 'SI').trim().toUpperCase() === 'NO' ? 'NO' : 'SI'

    Object.assign(form, {
      cliente_id: String(c.cliente_id || c.id || ''),
      nombre_completo: String(c.nombre_completo || c.nombre || ''),
      numero_abonado: String(c.numero_abonado || ''),
      documento: String(c.documento || ''),
      direccion: String(c.direccion || ''),
      municipio: String(c.municipio || ''),
      tecnologia: String(c.tecnologia || '').trim().toUpperCase(),
      ancho_banda: String(c.ancho_banda || ''),
      nodo: String(c.nodo || ''),
      ip_wan: String(c.ip_wan || ''),
      latitud: lat,
      longitud: lng,
      zona: String(c.zona || '').trim().toUpperCase(),
      telefono: String(c.telefono || ''),
      telefono_respaldo: String(c.telefono_respaldo || ''),
      contacto_respaldo_nombre: String(c.contacto_respaldo_nombre || ''),
      contacto_respaldo_cargo: String(c.contacto_respaldo_cargo || ''),
      fallas: String(c.fallas ?? ''),
      activo: activoNorm,
      motivo: ''
    })
  } else {
    Object.assign(form, {
      cliente_id: '',
      nombre_completo: '',
      numero_abonado: '',
      documento: '',
      direccion: '',
      municipio: '',
      tecnologia: '',
      ancho_banda: '',
      nodo: '',
      ip_wan: '',
      latitud: '',
      longitud: '',
      zona: '',
      telefono: '',
      telefono_respaldo: '',
      contacto_respaldo_nombre: '',
      contacto_respaldo_cargo: '',
      fallas: '',
      activo: 'SI',
      motivo: ''
    })
  }
}

async function asegurarNodosDisponibles() {
  if (props.nodosInfraestructura && props.nodosInfraestructura.length > 0) return
  if (nodosLocales.value.length > 0) return
  try {
    const res = await api.getCatalogos()
    if (res?.ok && Array.isArray(res.catalogos?.Infraestructura)) {
      nodosLocales.value = res.catalogos.Infraestructura.map((n: any) => ({
        id: String(n.id || ''),
        nombre: String(n.nombre || ''),
        municipio: String(n.municipio || ''),
        zona: String(n.zona || n.municipio || ''),
        tipo: String(n.atributo || 'Nodo')
      }))
    }
  } catch {
    // Respaldo silencioso
  }
}

watch(
  () => props.visible,
  async (abierto) => {
    if (!abierto) return
    resetFormDesdeProps()
    await asegurarNodosDisponibles()
    nextTick(() => nombreInputRef.value?.focus())
  },
  { immediate: true }
)

async function abrirNodoDropdown() {
  await asegurarNodosDisponibles()
  nodoDropdownAbierto.value = true
}

function toggleNodoDropdown() {
  if (nodoDropdownAbierto.value) nodoDropdownAbierto.value = false
  else abrirNodoDropdown()
}

function seleccionarNodo(n: NodoInfraOption) {
  form.nodo = n.nombre
  nodoDropdownAbierto.value = false
}

function esNodoSeleccionado(n: NodoInfraOption) {
  return String(n.nombre || '').trim().toUpperCase() === form.nodo.trim().toUpperCase()
}

function verificarCoordenadasMapa() {
  if (!coordsValidas.value) {
    mapaCoordsVisible.value = false
    errorMsg.value = 'Ingrese latitud y longitud válidas para verificar en el mapa.'
    return
  }
  errorMsg.value = ''
  mapaCoordsVisible.value = !mapaCoordsVisible.value
}

function cerrarModal() {
  if (guardando.value) return
  nodoDropdownAbierto.value = false
  emit('close')
}

async function guardarCliente() {
  const nombre = form.nombre_completo.trim().toUpperCase()
  if (!nombre) {
    errorMsg.value = 'Complete el campo "Nombre Completo".'
    return
  }
  if (esEdicion.value && !form.motivo.trim()) {
    errorMsg.value = 'Indique el motivo del cambio por políticas de auditoría.'
    return
  }

  errorMsg.value = ''
  guardando.value = true

  try {
    const payload: Record<string, any> = {
      nombre_completo: nombre,
      numero_abonado: form.numero_abonado.trim(),
      documento: form.documento.trim(),
      direccion: form.direccion.trim(),
      municipio: form.municipio.trim().toUpperCase(),
      tecnologia: form.tecnologia.trim().toUpperCase(),
      ancho_banda: form.ancho_banda.trim(),
      nodo: form.nodo.trim().toUpperCase(),
      ip_wan: form.ip_wan.trim(),
      latitud: form.latitud.trim(),
      longitud: form.longitud.trim(),
      zona: form.zona.trim().toUpperCase(),
      telefono: form.telefono.trim(),
      telefono_respaldo: form.telefono_respaldo.trim(),
      contacto_respaldo_nombre: form.contacto_respaldo_nombre.trim(),
      contacto_respaldo_cargo: form.contacto_respaldo_cargo.trim(),
      fallas: form.fallas === '' ? '' : String(form.fallas).trim(),
      activo: form.activo === 'NO' ? 'NO' : 'SI',
      motivo: form.motivo.trim()
    }

    if (esEdicion.value && form.cliente_id) {
      payload.cliente_id = form.cliente_id
    }

    const res: any = await api.crearCliente(payload)
    if (!res?.ok || !res.cliente) {
      throw new Error(res?.error || 'No se pudo guardar el registro del cliente.')
    }

    const accion: 'creado' | 'actualizado' = res.accion === 'actualizado' ? 'actualizado' : 'creado'
    emit('saved', res.cliente, accion)
    emit('close')
  } catch (err: any) {
    errorMsg.value = err?.message || 'No se pudo guardar. Intente nuevamente.'
  } finally {
    guardando.value = false
  }
}

function handleDocClick(e: MouseEvent) {
  if (!props.visible) return
  if (nodoComboboxRef.value && !nodoComboboxRef.value.contains(e.target as Node)) {
    nodoDropdownAbierto.value = false
  }
}

function handleKeydown(e: KeyboardEvent) {
  if (!props.visible) return
  if (e.key === 'Escape') {
    e.stopPropagation()
    if (nodoDropdownAbierto.value) nodoDropdownAbierto.value = false
    else cerrarModal()
  }
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault()
    e.stopPropagation()
    guardarCliente()
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocClick)
  document.addEventListener('keydown', handleKeydown, true)
})

onUnmounted(() => {
  document.removeEventListener('click', handleDocClick)
  document.removeEventListener('keydown', handleKeydown, true)
})
</script>

