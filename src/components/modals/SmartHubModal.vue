<template>
  <Teleport to="body">
    <div
      v-if="visible && ticket"
      class="fixed inset-0 z-[9500] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-fadeIn"
      @click.self="$emit('close')"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-3xl w-full overflow-hidden border-t-4 border-t-[#FF5E14] flex flex-col max-h-[94vh]">
        <!-- 1. Header Canónico SmartHub -->
        <div class="px-5 py-4 bg-white border-b border-slate-100 flex items-center justify-between shrink-0">
          <div class="flex items-center gap-3">
            <div class="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-[#FF5E14] shrink-0">
              <Layers class="w-5 h-5" />
            </div>
            <div>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="font-mono text-base font-bold text-slate-900">{{ ticket.numero_ticket }}</span>
                <span
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] border"
                  :class="prioInfo.clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="prioInfo.punto"></span>
                  {{ prioInfo.etiqueta }}
                </span>
                <span class="px-2 py-0.5 rounded font-mono text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                  {{ ticket.tipo_servicio }}
                </span>
                <span
                  class="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full font-mono text-[10px] font-bold border"
                  :class="estadoBadge.clases"
                >
                  <span class="w-1.5 h-1.5 rounded-full" :class="estadoBadge.punto"></span>
                  {{ estadoBadge.etiqueta }}
                </span>
              </div>
              <h3 class="text-xs font-semibold text-slate-600 truncate max-w-md mt-0.5">
                {{ ticket.cliente_nombre }}
              </h3>
            </div>
          </div>
          <button
            type="button"
            @click="$emit('close')"
            class="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-400 hover:text-slate-600 flex items-center justify-center cursor-pointer transition-colors"
          >
            ✕
          </button>
        </div>

        <!-- 2. Stepper de Ciclo de Vida -->
        <div class="px-5 py-3 bg-slate-50 border-b border-slate-100 shrink-0">
          <div class="flex items-center justify-between max-w-xl mx-auto font-mono text-[10px]">
            <div
              v-for="(st, sIdx) in pasosCiclo"
              :key="st.key"
              class="flex items-center gap-1.5"
              :class="pasoActualIdx >= sIdx ? 'text-slate-900 font-bold' : 'text-slate-400 font-normal'"
            >
              <div
                class="w-5 h-5 rounded-full flex items-center justify-center text-[10px]"
                :class="pasoActualIdx >= sIdx ? 'bg-[#FF5E14] text-white shadow-2xs' : 'bg-slate-200 text-slate-500'"
              >
                {{ sIdx + 1 }}
              </div>
              <span class="max-sm:hidden inline">{{ st.label }}</span>
              <span v-if="sIdx < pasosCiclo.length - 1" class="text-slate-300 font-normal ml-1">→</span>
            </div>
          </div>
        </div>

        <!-- 3. Pestañas de Navegación del Modal -->
        <div class="px-5 pt-2 border-b border-slate-100 flex items-center gap-4 text-xs font-mono shrink-0">
          <button
            type="button"
            @click="tabActiva = 'ficha'"
            :class="tabActiva === 'ficha' ? 'border-b-2 border-[#FF5E14] text-[#FF5E14] font-bold pb-2' : 'text-slate-500 hover:text-slate-800 pb-2'"
            class="cursor-pointer transition-all"
          >
            Ficha del Servicio
          </button>
          <button
            type="button"
            @click="tabActiva = 'diagnostico'"
            :class="tabActiva === 'diagnostico' ? 'border-b-2 border-[#FF5E14] text-[#FF5E14] font-bold pb-2' : 'text-slate-500 hover:text-slate-800 pb-2'"
            class="cursor-pointer transition-all"
          >
            Diagnóstico &amp; Evidencias
          </button>
          <button
            type="button"
            @click="abrirTabTrazabilidad"
            :class="tabActiva === 'bitacora' ? 'border-b-2 border-[#FF5E14] text-[#FF5E14] font-bold pb-2' : 'text-slate-500 hover:text-slate-800 pb-2'"
            class="cursor-pointer transition-all flex items-center gap-1.5"
          >
            <span>Trazabilidad</span>
            <span
              v-if="detalleAsignaciones.length > 0"
              class="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px]"
            >
              {{ detalleAsignaciones.length }}
            </span>
          </button>
        </div>

        <!-- 4. Contenido Principal Scrollable -->
        <div class="p-5 space-y-4 overflow-y-auto flex-1 font-mono text-xs">
          <!-- TAB 1: FICHA TÉCNICA -->
          <div v-if="tabActiva === 'ficha'" class="space-y-3.5">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Entidad / Abonado</span>
                <span class="text-sm font-bold text-slate-900 block leading-tight">{{ ticket.cliente_nombre }}</span>
                <span class="text-[11px] text-slate-500 mt-1 block">{{ ticket.actividad }}</span>
              </div>

              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Ubicación &amp; Coordenadas</span>
                <span class="text-xs font-bold text-slate-800 block">{{ ticket.zona || 'Santander' }}</span>
                <div v-if="ticket.coordenadas" class="mt-1 flex items-center gap-2">
                  <span class="text-[10px] text-sky-700 bg-sky-50 px-2 py-0.5 rounded border border-sky-200">
                    📍 {{ ticket.coordenadas.lat }}, {{ ticket.coordenadas.lng }}
                  </span>
                  <a
                    :href="`https://maps.google.com/?q=${ticket.coordenadas.lat},${ticket.coordenadas.lng}`"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="text-[10px] text-sky-700 hover:underline flex items-center gap-0.5"
                  >
                    <span>Ver en mapa</span> ↗
                  </a>
                </div>
              </div>
            </div>

            <!-- Fila Cuadrilla y Contacto -->
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Cuadrilla Asignada</span>
                <div v-if="ticket.tecnico_nombre" class="flex items-center gap-2">
                  <Wrench class="w-4 h-4 text-slate-500" />
                  <span class="font-bold text-slate-900">{{ ticket.tecnico_nombre }}</span>
                </div>
                <div v-else class="text-slate-400 italic">
                  Sin cuadrilla asignada
                </div>
                <div v-if="ticket.fecha_programada" class="text-[10px] text-sky-700 mt-1">
                  📅 Visita: {{ ticket.fecha_programada }} {{ ticket.hora_programada || '08:00' }}
                </div>
              </div>

              <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
                <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Contacto Telefónico</span>
                <div class="flex items-center justify-between">
                  <span class="font-bold text-slate-800">{{ ticket.telefono || 'Sin teléfono' }}</span>
                  <button
                    v-if="ticket.telefono"
                    type="button"
                    @click="copiarTelefono(ticket.telefono)"
                    class="px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 text-[10px] cursor-pointer"
                  >
                    Copiar
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- TAB 2: DIAGNÓSTICO & EVIDENCIAS -->
          <div v-if="tabActiva === 'diagnostico'" class="space-y-3.5">
            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Motivo de Falla / Diagnóstico</span>
              <p class="text-xs text-slate-700 leading-relaxed">
                {{ detalleTicket?.descripcion || ticket.motivo_falla || 'Diagnóstico operativo en proceso por cuadrilla técnica asignada.' }}
              </p>
            </div>

            <div class="p-3 bg-slate-50 rounded-xl border border-slate-200">
              <span class="text-[9px] uppercase font-bold text-slate-400 block mb-1">Puntos de Liquidación</span>
              <div class="flex items-center gap-2 flex-wrap">
                <span class="text-sm font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                  ⭐ {{ ticket.puntos ?? 0 }} Puntos
                </span>
                <span class="text-[10px] text-slate-500">
                  {{ ticket.tipo_servicio === 'INTERNO' ? '(Regla #7: 0 pts para labores internas)' : 'Válido para bonificación mensual' }}
                </span>
              </div>
            </div>

            <!-- Sección de Evidencias (Galería + Subida Real) -->
            <div class="p-3.5 bg-slate-50 rounded-xl border border-slate-200 space-y-3">
              <div class="flex items-center justify-between gap-2 flex-wrap">
                <div>
                  <span class="text-[10px] uppercase font-bold text-slate-700 block">Evidencias de Campo (Imagen / PDF)</span>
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

          <!-- TAB 3: TRAZABILIDAD (ASIGNACIONES + REGISTRO_CAMBIOS) -->
          <div v-if="tabActiva === 'bitacora'" class="space-y-4">
            <div class="flex items-center justify-between">
              <span class="text-[10px] uppercase font-bold text-slate-500">Historial Real del Ticket</span>
              <button
                type="button"
                @click="cargarDetalleTicket(true)"
                :disabled="cargandoDetalle"
                class="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-[10px] font-bold cursor-pointer disabled:opacity-50"
              >
                {{ cargandoDetalle ? 'Actualizando...' : 'Refrescar' }}
              </button>
            </div>

            <div
              v-if="cargandoDetalle && detalleAsignaciones.length === 0 && detalleCambios.length === 0"
              class="py-6 text-center rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-500"
            >
              Consultando trazabilidad...
            </div>

            <div
              v-else-if="errorDetalle"
              class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 flex items-center justify-between gap-3"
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
              <!-- Eventos de Despacho / Asignaciones -->
              <div class="space-y-2">
                <h4 class="text-[10px] uppercase font-bold text-slate-500">
                  Eventos de Despacho y Terreno ({{ detalleAsignaciones.length }})
                </h4>
                <div
                  v-if="detalleAsignaciones.length === 0"
                  class="p-3 rounded-xl border border-dashed border-slate-200 bg-slate-50 text-slate-400 text-[11px]"
                >
                  Sin asignaciones ni eventos operativos registrados todavía.
                </div>
                <div
                  v-for="(asig, idx) in detalleAsignaciones"
                  :key="asig.asignacion_id || idx"
                  class="p-3 rounded-xl border border-slate-200 bg-white space-y-1.5"
                >
                  <div class="flex items-center justify-between gap-2 flex-wrap">
                    <span
                      class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold border"
                      :class="obtenerBadgeEvento(asig.evento).clases"
                    >
                      <span class="w-1.5 h-1.5 rounded-full" :class="obtenerBadgeEvento(asig.evento).punto"></span>
                      {{ obtenerBadgeEvento(asig.evento).etiqueta }}
                    </span>
                    <span class="text-[10px] text-slate-400">
                      {{ formatearFechaCorta(asig.fecha_registro) }}
                    </span>
                  </div>
                  <div class="text-[11px] text-slate-700 flex items-center gap-3 flex-wrap">
                    <span v-if="asig.tecnico_nombre">👷 {{ asig.tecnico_nombre }}</span>
                    <span v-if="asig.fecha_programada">📅 {{ asig.fecha_programada }} {{ asig.hora_programada || '' }}</span>
                    <span v-if="asig.creado_por" class="text-slate-400">por {{ asig.creado_por }}</span>
                  </div>
                  <p v-if="asig.observacion" class="text-[11px] text-slate-600 bg-slate-50 px-2.5 py-1.5 rounded-lg">
                    {{ asig.observacion }}
                  </p>
                </div>
              </div>

              <!-- Acordeón Registro de Cambios -->
              <details class="rounded-xl border border-slate-200 bg-slate-50/70 overflow-hidden">
                <summary class="px-3.5 py-2.5 cursor-pointer font-bold text-[11px] text-slate-700 flex items-center justify-between select-none">
                  <span>Auditoría de Cambios del Sistema ({{ detalleCambios.length }})</span>
                  <span class="text-[10px] text-slate-400">Ver / ocultar</span>
                </summary>
                <div class="px-3.5 pb-3 pt-1 space-y-2 border-t border-slate-200 bg-white">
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
                      <span class="text-[10px] text-slate-400">{{ formatearFechaCorta(chg.fecha) }} · {{ chg.usuario_email || 'Sistema' }}</span>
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
        </div>

        <!-- 5. Footer con Botones de Acción Operativa -->
        <div class="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2 shrink-0 flex-wrap">
          <button
            type="button"
            @click="$emit('close')"
            class="px-4 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-semibold text-xs cursor-pointer transition-all"
          >
            Cerrar Ficha
          </button>

          <div class="flex items-center gap-2 flex-wrap justify-end">
            <button
              v-if="ticket.coordenadas"
              type="button"
              @click="miniMapaAbierto = true"
              class="px-3 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 border border-sky-200 text-sky-800 font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              🗺️ Ver Mapa GPS
            </button>

            <!-- Programar / Reprogramar -->
            <button
              v-if="authStore.can('programar') && ['Creado', 'Pendiente', 'POSPONER', 'EN_ESPERA', 'PENDIENTE_REPROGRAMACION'].includes(ticket.estado)"
              type="button"
              @click="$emit('programar', ticket)"
              class="px-3.5 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <Calendar class="w-3.5 h-3.5" />
              <span>{{ ticket.estado === 'Creado' ? 'Programar Visita' : 'Reprogramar' }}</span>
            </button>

            <!-- Confirmar Visita, Novedad y Posponer (Programado) -->
            <button
              v-if="ticket.estado === 'Programado' && authStore.can('editar')"
              type="button"
              :disabled="enviandoAccion"
              @click="ejecutarConfirmarVisita"
              class="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Confirmar Visita
            </button>
            <button
              v-if="ticket.estado === 'Programado'"
              type="button"
              @click="abrirAccion('novedad')"
              class="px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Novedad
            </button>
            <button
              v-if="ticket.estado === 'Programado' && authStore.can('editar')"
              type="button"
              @click="abrirAccion('posponer')"
              class="px-3 py-2 rounded-xl bg-slate-700 hover:bg-slate-800 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Posponer
            </button>

            <!-- Enviar a Auditoría -->
            <button
              v-if="['Programado', 'Pendiente', 'En Ruta'].includes(ticket.estado)"
              type="button"
              :disabled="enviandoAccion"
              @click="cambiarEstado('Auditar')"
              class="px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>Enviar a Auditoría</span>
            </button>

            <!-- Subsanar Evidencias (oculto para TECNICO) -->
            <button
              v-if="['REVISOR_SOPORTE', 'DEBUILT_PENDIENTE'].includes(ticket.estado) && authStore.can('subsanar')"
              type="button"
              @click="abrirAccion('subsanar')"
              class="px-3.5 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Subsanar Evidencias
            </button>

            <!-- Aprobar Auditoría -->
            <button
              v-if="(ticket.estado === 'Auditar' || ticket.estado === 'Auditoría') && authStore.can('aprobarAuditoria')"
              type="button"
              :disabled="enviandoAccion"
              @click="cambiarEstado('Cerrado')"
              class="px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 text-white font-bold text-xs cursor-pointer transition-all shadow-xs flex items-center gap-1.5 whitespace-nowrap"
            >
              <CheckCircle2 class="w-3.5 h-3.5" />
              <span>{{ Number(ticket.puntos || 0) > 0 ? 'Aprobar & Liquidar' : 'Aprobar Cierre' }}</span>
            </button>

            <!-- Cancelar (solo ADMIN) -->
            <button
              v-if="ticket.estado !== 'Cancelado' && authStore.can('cancelar')"
              type="button"
              @click="abrirAccion('cancelar')"
              class="px-3 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs cursor-pointer transition-all whitespace-nowrap"
            >
              Cancelar
            </button>
          </div>
        </div>
      </div>
    </div>

    <!-- SUB-MODAL ESTRUCTURADO PARA ACCIONES (POSPONER / NOVEDAD / SUBSANAR / CANCELAR) -->
    <div
      v-if="accionActiva && ticket"
      class="fixed inset-0 z-[9650] bg-slate-900/70 backdrop-blur-xs flex items-center justify-center p-3"
      @click.self="cerrarAccion"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden font-mono text-xs">
        <div class="px-5 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50">
          <div>
            <h4 class="font-bold text-sm text-slate-900">{{ tituloAccionActiva }}</h4>
            <p class="text-[10px] text-slate-500">{{ ticket.numero_ticket }} · {{ ticket.cliente_nombre }}</p>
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
              <label class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer" :class="!formAccion.seAsistio ? 'border-orange-400 bg-orange-50/50' : 'border-slate-200'">
                <input type="radio" :value="false" v-model="formAccion.seAsistio" class="mt-0.5" />
                <div>
                  <span class="font-bold text-slate-900 block">Posponer (sin desplazamiento)</span>
                  <span class="text-[10px] text-slate-500">Estado destino: POSPONER</span>
                </div>
              </label>
              <label class="flex items-start gap-2.5 p-2.5 rounded-xl border cursor-pointer" :class="formAccion.seAsistio ? 'border-amber-400 bg-amber-50/50' : 'border-slate-200'">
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
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Adjuntar evidencia (JPG, PNG, WEBP, PDF ≤ 5 MB)</label>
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
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">URL adicional (opcional, https://)</label>
              <input
                v-model="formAccion.evidenciasUrl"
                type="url"
                placeholder="https://..."
                class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-500 outline-none"
              />
            </div>
          </template>

          <!-- CANCELAR (SOLO ADMIN) -->
          <template v-else-if="accionActiva === 'cancelar'">
            <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-[11px]">
              <strong>Atención:</strong> Cancelar esta orden cambia su estado a <strong>Cancelado</strong> y revierte sus puntos de liquidación a <strong>0</strong>.
            </div>

            <div>
              <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Motivo de cancelación administrativa *</label>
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
      :coordenadas="ticket?.coordenadas"
      :titulo="ticket?.cliente_nombre"
      :subtitulo="ticket?.numero_ticket"
      @close="miniMapaAbierto = false"
    />
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'
import { api } from '@/services/api'
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import {
  encolarAccionOffline,
  esErrorDeRed,
  useOfflineQueue,
  type OfflineActionType,
} from '@/services/offlineQueue'
import { formatearEstadoLegible, obtenerBadgeEstado, normalizarPrioridad, obtenerPasoStepper } from '@/utils/ticketDisplay'
import { obtenerBadgeEvento, extraerListaEvidencias, sanitizarUrlEvidencia } from '@/utils/eventDisplay'
import MiniMapaModal from '@/components/modals/MiniMapaModal.vue'
import EvidenceGallery from '@/components/modals/EvidenceGallery.vue'
import type { Ticket } from '@/types'
import {
  Layers,
  Wrench,
  Calendar,
  CheckCircle2,
  Upload
} from 'lucide-vue-next'

type TipoAccionModal = 'posponer' | 'novedad' | 'subsanar' | 'cancelar' | null

const MAX_FILE_BYTES = 5 * 1024 * 1024
const ALLOWED_MIMES = new Set(['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])

const props = defineProps<{
  visible: boolean
  ticket: Ticket | null
}>()

const emit = defineEmits(['close', 'actualizar', 'actualizado', 'programar'])
const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()
const { refreshForUser } = useOfflineQueue()

const tabActiva = ref<'ficha' | 'diagnostico' | 'bitacora'>('ficha')
const miniMapaAbierto = ref(false)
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

// Estado sub-modal estructurado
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

const pasosCiclo = [
  { key: 'creado', label: 'Creado' },
  { key: 'programado', label: 'Programado' },
  { key: 'ruta', label: 'En Ruta' },
  { key: 'auditar', label: 'Auditoría' },
  { key: 'cerrado', label: 'Cerrado' }
]

const pasoActualIdx = computed(() => {
  const info = obtenerPasoStepper(props.ticket?.estado)
  return Math.max(0, Math.min(4, info.paso))
})

const prioInfo = computed(() => normalizarPrioridad(props.ticket?.prioridad))
const estadoBadge = computed(() => obtenerBadgeEstado(props.ticket?.estado))

const puedeSubirEvidencia = computed(() => {
  const rol = authStore.rolActivo
  return rol !== 'BODEGA'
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

watch(
  () => [props.visible, props.ticket?.ticket_id] as const,
  ([vis, id]) => {
    if (vis && id) {
      tabActiva.value = 'ficha'
      accionActiva.value = null
      errorEvidencia.value = ''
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

function formatearFechaCorta(iso?: string | null): string {
  if (!iso) return '—'
  return String(iso).replace('T', ' ').slice(0, 16)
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
      notificarYRefrescar(`Novedad registrada en ${props.ticket.numero_ticket || props.ticket.ticket_id}.`)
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
      notificarYRefrescar(`Orden ${props.ticket.numero_ticket || props.ticket.ticket_id} cancelada.`)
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
    notificarYRefrescar(`Visita confirmada en orden ${props.ticket.numero_ticket || props.ticket.ticket_id}.`)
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
    notificarYRefrescar(`Orden ${props.ticket.numero_ticket || props.ticket.ticket_id} actualizada a ${formatearEstadoLegible(nuevoEstado)}.`)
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
