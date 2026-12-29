<template>
  <div v-if="!authStore.can('admin')" class="bg-rose-50 border border-rose-200 rounded-2xl p-6 text-center text-xs text-rose-800 space-y-2">
    <ShieldAlert class="w-8 h-8 text-rose-600 mx-auto" />
    <p class="font-bold text-sm">Acceso restringido a ADMIN</p>
    <p>Solo los usuarios con rol ADMIN pueden consultar la salud y ejecutar mantenimiento de base de datos.</p>
  </div>

  <div v-else class="space-y-4 text-slate-800">
    <!-- HEADER Y BOTÓN REFRESCAR -->
    <div class="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs flex flex-wrap items-center justify-between gap-3">
      <div class="flex items-center gap-3">
        <div class="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center shadow-2xs">
          <Database class="w-5 h-5" />
        </div>
        <div>
          <div class="flex items-center gap-2">
            <h2 class="text-base font-bold text-slate-900 tracking-tight">Mantenimiento y Salud de Base de Datos</h2>
            <span
              v-if="salud"
              class="px-2 py-0.5 rounded-full text-[10px] font-mono font-bold border"
              :class="quickCheckOk ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'"
            >
              {{ quickCheckOk ? 'SQLite OK' : salud.quickCheck }}
            </span>
          </div>
          <p class="text-xs text-slate-500 mt-0.5 font-mono truncate max-w-2xl" :title="salud?.dbPath || ''">
            {{ salud ? `${salud.fecha} · ${salud.dbPath}` : 'Diagnóstico integral SQLite, archivos adjuntos y tareas programadas' }}
          </p>
        </div>
      </div>

      <button
        type="button"
        :disabled="cargandoSalud"
        @click="cargarSalud"
        class="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold transition-colors cursor-pointer disabled:opacity-50"
      >
        <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': cargandoSalud }" />
        <span>{{ cargandoSalud ? 'Actualizando...' : 'Refrescar Salud' }}</span>
      </button>
    </div>

    <!-- ERROR GLOBAL SALUD -->
    <div v-if="errorSalud" class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700 flex items-center gap-2">
      <AlertTriangle class="w-4 h-4 shrink-0" />
      <span>{{ errorSalud }}</span>
    </div>

    <!-- TARJETAS RESUMEN DE SALUD BD -->
    <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
      <!-- Tamaño Total BD -->
      <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1.5">
        <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Tamaño Total BD</span>
          <HardDrive class="w-4 h-4 text-sky-700" />
        </div>
        <div class="text-xl font-bold font-mono text-slate-900">
          {{ salud ? formatBytes(salud.totalDbBytes) : '—' }}
        </div>
        <p class="text-[11px] font-mono text-slate-500">
          {{ salud ? `DB ${formatBytes(salud.dbBytes)} · WAL ${formatBytes(salud.walBytes)} · SHM ${formatBytes(salud.shmBytes)}` : 'Cargando métricas...' }}
        </p>
      </div>

      <!-- Quick Check -->
      <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1.5">
        <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Integridad (quick_check)</span>
          <CheckCircle2 v-if="quickCheckOk" class="w-4 h-4 text-emerald-600" />
          <AlertTriangle v-else class="w-4 h-4 text-amber-600" />
        </div>
        <div>
          <span
            class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-mono text-sm font-bold border"
            :class="quickCheckOk
              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
              : salud
                ? 'bg-rose-50 text-rose-700 border-rose-200'
                : 'bg-slate-50 text-slate-500 border-slate-200'"
          >
            <span class="w-2 h-2 rounded-full" :class="quickCheckOk ? 'bg-emerald-500' : 'bg-rose-500'"></span>
            {{ salud ? salud.quickCheck.toUpperCase() : '—' }}
          </span>
        </div>
        <p class="text-[11px] text-slate-500">
          {{ salud ? `${salud.tablas.length} tablas inspeccionadas` : 'Esperando diagnóstico...' }}
        </p>
      </div>

      <!-- Uploads -->
      <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1.5">
        <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Evidencias (uploads/)</span>
          <FolderArchive class="w-4 h-4 text-indigo-600" />
        </div>
        <div class="text-xl font-bold font-mono text-slate-900">
          {{ salud ? formatBytes(salud.uploadsBytes) : '—' }}
        </div>
        <p class="text-[11px] font-mono text-slate-500">
          {{ salud ? `${salud.uploadsCount.toLocaleString('es-CO')} archivos almacenados` : '—' }}
        </p>
      </div>

      <!-- Elegibles Archivado & Purga -->
      <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-1.5">
        <div class="flex items-center justify-between text-[11px] font-bold uppercase tracking-wider text-slate-500">
          <span>Elegibles Archivado / Purga</span>
          <Archive class="w-4 h-4 text-amber-600" />
        </div>
        <div class="text-xl font-bold font-mono text-slate-900">
          {{ salud ? `${salud.elegiblesArchivado.tickets} tk · ${salud.elegiblesArchivado.notificacionesPurgar} notif` : '—' }}
        </div>
        <p class="text-[11px] font-mono text-slate-500">
          {{ salud ? `>90d: ${salud.elegiblesArchivado.asignaciones} asig / ${salud.elegiblesArchivado.cambios} cambios · >60d notif` : '—' }}
        </p>
      </div>
    </div>

    <!-- TABLA COMPACTA DE CONTEOS + 3 BLOQUES OPERATIVOS -->
    <div class="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
      <!-- CONTEO POR TABLAS (VIVAS E HISTÓRICAS) -->
      <div class="lg:col-span-5 bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
        <div class="px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
          <div>
            <h3 class="text-xs font-bold uppercase tracking-wider text-slate-700">Conteo de Tablas</h3>
            <p class="text-[11px] text-slate-500">Tablas operativas vivas y particiones históricas</p>
          </div>
          <span v-if="salud" class="text-[11px] font-mono font-bold text-slate-600">
            {{ totalFilasTablas.toLocaleString('es-CO') }} filas
          </span>
        </div>

        <div class="overflow-x-auto max-h-[460px] overflow-y-auto">
          <table class="w-full text-left text-xs">
            <thead class="bg-slate-50/90 sticky top-0 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
              <tr>
                <th class="px-3.5 py-2 font-bold">Tabla</th>
                <th class="px-3.5 py-2 font-bold text-center">Tipo</th>
                <th class="px-3.5 py-2 font-bold text-right">Filas</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-if="cargandoSalud && !salud">
                <td colspan="3" class="px-4 py-8 text-center text-slate-400">Cargando tablas...</td>
              </tr>
              <tr v-else-if="!salud || salud.tablas.length === 0">
                <td colspan="3" class="px-4 py-8 text-center text-slate-400">Sin información disponible.</td>
              </tr>
              <tr v-for="t in salud?.tablas || []" :key="t.tabla" class="hover:bg-slate-50/70">
                <td class="px-3.5 py-2 font-mono font-semibold text-slate-800">{{ t.tabla }}</td>
                <td class="px-3.5 py-2 text-center">
                  <span
                    class="px-2 py-0.5 rounded-full text-[10px] font-mono font-semibold border"
                    :class="t.historica ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-sky-50 text-sky-800 border-sky-200'"
                  >
                    {{ t.historica ? 'Histórica' : 'Viva' }}
                  </span>
                </td>
                <td class="px-3.5 py-2 text-right font-mono font-bold text-slate-900">
                  {{ Number(t.filas || 0).toLocaleString('es-CO') }}
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <!-- 3 BLOQUES OPERATIVOS SEGUROS -->
      <div class="lg:col-span-7 space-y-4">
        <!-- BLOQUE 1: CIERRE DE JORNADA 7 PM -->
        <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="flex items-start gap-2.5">
              <div class="w-8 h-8 rounded-xl bg-amber-50 border border-amber-200 text-amber-700 flex items-center justify-center shrink-0">
                <Clock class="w-4 h-4" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-900">Cierre de Jornada 7 PM</h3>
                <p class="text-[11px] text-slate-500">
                  Pasa a pendiente/reprogramación tickets del día sin cierre operativo. Requiere vista previa previa.
                </p>
              </div>
            </div>
            <div class="flex items-center gap-2">
              <button
                type="button"
                :disabled="cargandoPreviewCierre || ejecutandoModal"
                @click="previsualizarCierre7PM"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
              >
                <Eye class="w-3.5 h-3.5" />
                <span>{{ cargandoPreviewCierre ? 'Simulando...' : 'Vista previa (dryRun)' }}</span>
              </button>
              <button
                type="button"
                :disabled="!previewCierre || previewCierre.elegibles === 0 || ejecutandoModal"
                @click="abrirConfirmacion('cierre7pm')"
                class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
              >
                <Play class="w-3.5 h-3.5" />
                <span>Ejecutar</span>
              </button>
            </div>
          </div>

          <div v-if="errorCierre" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
            {{ errorCierre }}
          </div>

          <div v-if="previewCierre" class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 space-y-2 text-xs">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="font-mono text-slate-600">
                Corte Bogotá: <strong class="text-slate-900">{{ previewCierre.hoyBogota }}</strong>
              </span>
              <span
                class="px-2 py-0.5 rounded-full font-mono text-[11px] font-bold border"
                :class="previewCierre.elegibles > 0 ? 'bg-amber-50 text-amber-800 border-amber-200' : 'bg-emerald-50 text-emerald-700 border-emerald-200'"
              >
                {{ previewCierre.elegibles }} elegibles
              </span>
            </div>
            <div v-if="previewCierre.tickets.length > 0" class="max-h-40 overflow-y-auto border border-slate-200 rounded-lg bg-white">
              <table class="w-full text-left text-[11px]">
                <thead class="bg-slate-50 border-b border-slate-200 text-slate-500 font-mono uppercase">
                  <tr>
                    <th class="px-2.5 py-1.5">Ticket</th>
                    <th class="px-2.5 py-1.5">Prog.</th>
                    <th class="px-2.5 py-1.5">Cliente</th>
                    <th class="px-2.5 py-1.5">Técnico</th>
                  </tr>
                </thead>
                <tbody class="divide-y divide-slate-100">
                  <tr v-for="tk in previewCierre.tickets" :key="tk.ticket_id">
                    <td class="px-2.5 py-1 font-mono font-bold text-blue-700">{{ tk.ticket_id }}</td>
                    <td class="px-2.5 py-1 font-mono text-slate-600">{{ tk.fecha_programada }}</td>
                    <td class="px-2.5 py-1 truncate max-w-[160px]">{{ tk.cliente_nombre || '—' }}</td>
                    <td class="px-2.5 py-1 truncate max-w-[140px]">{{ tk.tecnico_nombre || '—' }}</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p v-else class="text-[11px] text-emerald-700 font-medium">No hay tickets elegibles para cierre en este corte.</p>
          </div>

          <div v-if="resultadoCierre" class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-mono">
            Cierre ejecutado ({{ resultadoCierre.hoyBogota }}): <strong>{{ resultadoCierre.procesados }}</strong> de {{ resultadoCierre.elegibles }} tickets procesados.
          </div>
        </div>

        <!-- BLOQUE 2: ARCHIVADO TRIMESTRAL -->
        <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3">
          <div class="flex flex-wrap items-start justify-between gap-2">
            <div class="flex items-start gap-2.5">
              <div class="w-8 h-8 rounded-xl bg-sky-50 border border-sky-200 text-sky-700 flex items-center justify-center shrink-0">
                <Archive class="w-4 h-4" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-900">Archivado Trimestral y Purga de Notificaciones</h3>
                <p class="text-[11px] text-slate-500">
                  Mueve tickets cerrados antiguos a tablas históricas y depura notificaciones leídas/antiguas.
                </p>
              </div>
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Días límite archivado</label>
              <input
                v-model.number="diasLimite"
                type="number"
                min="1"
                max="3650"
                @input="previewArchivado = null"
                class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none text-xs font-mono"
              />
            </div>
            <div>
              <label class="block text-[10px] font-bold uppercase tracking-wider text-slate-500 mb-1">Días purga notificaciones</label>
              <input
                v-model.number="diasNotif"
                type="number"
                min="1"
                max="3650"
                @input="previewArchivado = null"
                class="w-full h-9 px-3 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none text-xs font-mono"
              />
            </div>
          </div>

          <div class="flex flex-wrap items-center justify-end gap-2">
            <button
              type="button"
              :disabled="cargandoPreviewArchivado || ejecutandoModal"
              @click="previsualizarArchivado"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Eye class="w-3.5 h-3.5" />
              <span>{{ cargandoPreviewArchivado ? 'Calculando...' : 'Vista previa (dryRun)' }}</span>
            </button>
            <button
              type="button"
              :disabled="!previewArchivado || totalElegiblesPreviewArchivado === 0 || ejecutandoModal"
              @click="abrirConfirmacion('archivar')"
              class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
            >
              <Play class="w-3.5 h-3.5" />
              <span>Ejecutar Archivado</span>
            </button>
          </div>

          <div v-if="errorArchivado" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
            {{ errorArchivado }}
          </div>

          <div v-if="previewArchivado" class="bg-slate-50 border border-slate-200/80 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-5 gap-2 text-center font-mono text-xs">
            <div class="bg-white border border-slate-200 rounded-lg p-2">
              <div class="text-[10px] text-slate-400 uppercase">Tickets</div>
              <div class="font-bold text-slate-900">{{ previewArchivado.tickets }}</div>
            </div>
            <div class="bg-white border border-slate-200 rounded-lg p-2">
              <div class="text-[10px] text-slate-400 uppercase">Asignaciones</div>
              <div class="font-bold text-slate-900">{{ previewArchivado.asignaciones }}</div>
            </div>
            <div class="bg-white border border-slate-200 rounded-lg p-2">
              <div class="text-[10px] text-slate-400 uppercase">Cambios</div>
              <div class="font-bold text-slate-900">{{ previewArchivado.cambios }}</div>
            </div>
            <div class="bg-white border border-slate-200 rounded-lg p-2">
              <div class="text-[10px] text-slate-400 uppercase">Cambios Flota</div>
              <div class="font-bold text-slate-900">{{ previewArchivado.cambiosFlota }}</div>
            </div>
            <div class="bg-white border border-slate-200 rounded-lg p-2 col-span-2 sm:col-span-1">
              <div class="text-[10px] text-slate-400 uppercase">Notif. Purgar</div>
              <div class="font-bold text-slate-900">{{ previewArchivado.notificacionesPurgadas }}</div>
            </div>
          </div>

          <div v-if="resultadoArchivado" class="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 font-mono">
            Archivado completado (&gt;{{ resultadoArchivado.diasLimite }}d / notif &gt;{{ resultadoArchivado.diasNotif }}d):
            {{ resultadoArchivado.tickets }} tickets, {{ resultadoArchivado.asignaciones }} asignaciones,
            {{ resultadoArchivado.cambios }} cambios, {{ resultadoArchivado.cambiosFlota }} flota,
            {{ resultadoArchivado.notificacionesPurgadas }} notificaciones purgadas.
          </div>
        </div>

        <!-- BLOQUE 3: COMPACTAR BD (VACUUM) -->
        <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3">
          <div class="flex flex-wrap items-center justify-between gap-2">
            <div class="flex items-start gap-2.5">
              <div class="w-8 h-8 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 flex items-center justify-center shrink-0">
                <Sparkles class="w-4 h-4" />
              </div>
              <div>
                <h3 class="text-sm font-bold text-slate-900">Compactar BD (VACUUM)</h3>
                <p class="text-[11px] text-slate-500">
                  Reconstruye el archivo SQLite para liberar páginas huérfanas y optimizar el espacio en disco.
                </p>
              </div>
            </div>
            <button
              type="button"
              :disabled="ejecutandoModal"
              @click="abrirConfirmacion('compactar')"
              class="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              <Sparkles class="w-3.5 h-3.5" />
              <span>Compactar BD</span>
            </button>
          </div>

          <div v-if="errorCompactar" class="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 font-semibold">
            {{ errorCompactar }}
          </div>

          <div v-if="resultadoCompactar" class="bg-emerald-50 border border-emerald-200 rounded-xl p-3 grid grid-cols-2 sm:grid-cols-4 gap-2 text-center font-mono text-xs">
            <div>
              <div class="text-[10px] text-emerald-700 uppercase">Antes</div>
              <div class="font-bold text-emerald-950">{{ formatBytes(resultadoCompactar.bytesAntes) }}</div>
            </div>
            <div>
              <div class="text-[10px] text-emerald-700 uppercase">Después</div>
              <div class="font-bold text-emerald-950">{{ formatBytes(resultadoCompactar.bytesDespues) }}</div>
            </div>
            <div>
              <div class="text-[10px] text-emerald-700 uppercase">Liberados</div>
              <div class="font-bold text-emerald-950">{{ formatBytes(resultadoCompactar.bytesLiberados) }}</div>
            </div>
            <div>
              <div class="text-[10px] text-emerald-700 uppercase">Duración</div>
              <div class="font-bold text-emerald-950">{{ resultadoCompactar.duracionMs }} ms</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- MODAL DE CONFIRMACIÓN VUE (z-[9650], ANTI-DOBLE-CLIC) -->
    <Teleport to="body">
      <div
        v-if="modalConfirmacion"
        class="fixed inset-0 z-[9650] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3"
        @click.self="cerrarConfirmacion"
      >
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden font-mono text-xs">
          <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-900">{{ modalConfig.titulo }}</h3>
            <button
              type="button"
              :disabled="ejecutandoModal"
              @click="cerrarConfirmacion"
              class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer disabled:opacity-50"
            >
              <X class="w-4 h-4" />
            </button>
          </div>
          <div class="p-5 space-y-2.5 text-slate-700 leading-relaxed">
            <p>{{ modalConfig.descripcion }}</p>
            <p class="text-[11px] text-slate-500 bg-slate-50 border border-slate-200 rounded-xl p-2.5">
              {{ modalConfig.resumen }}
            </p>
          </div>
          <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              :disabled="ejecutandoModal"
              @click="cerrarConfirmacion"
              class="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold cursor-pointer disabled:opacity-50"
            >
              Cancelar
            </button>
            <button
              type="button"
              :disabled="ejecutandoModal"
              @click="confirmarEjecucion"
              class="px-4 py-2 rounded-xl text-white font-bold cursor-pointer disabled:opacity-50"
              :class="modalConfig.btnClass"
            >
              {{ ejecutandoModal ? 'Ejecutando...' : modalConfig.btnLabel }}
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { api } from '@/services/api'
import { useAuthStore } from '@/stores/auth'
import {
  Database,
  HardDrive,
  CheckCircle2,
  AlertTriangle,
  FolderArchive,
  Archive,
  Clock,
  Sparkles,
  RotateCw,
  Eye,
  Play,
  X,
  ShieldAlert,
} from 'lucide-vue-next'

type SaludBDData = Awaited<ReturnType<typeof api.getSaludBD>>
type Cierre7PMData = Awaited<ReturnType<typeof api.ejecutarCierre7PM>>
type ArchivadoData = Awaited<ReturnType<typeof api.ejecutarArchivado>>
type CompactarData = Awaited<ReturnType<typeof api.compactarBD>>
type AccionModal = 'cierre7pm' | 'archivar' | 'compactar'

const authStore = useAuthStore()

const salud = ref<SaludBDData | null>(null)
const cargandoSalud = ref(false)
const errorSalud = ref('')

// Cierre 7 PM
const cargandoPreviewCierre = ref(false)
const previewCierre = ref<Cierre7PMData | null>(null)
const resultadoCierre = ref<Cierre7PMData | null>(null)
const errorCierre = ref('')

// Archivado trimestral
const diasLimite = ref(90)
const diasNotif = ref(60)
const cargandoPreviewArchivado = ref(false)
const previewArchivado = ref<ArchivadoData | null>(null)
const resultadoArchivado = ref<ArchivadoData | null>(null)
const errorArchivado = ref('')

// Compactar BD
const resultadoCompactar = ref<CompactarData | null>(null)
const errorCompactar = ref('')

// Modal confirmación unificado (anti-doble-clic)
const modalConfirmacion = ref<AccionModal | null>(null)
const ejecutandoModal = ref(false)

const quickCheckOk = computed(() =>
  Boolean(salud.value && String(salud.value.quickCheck || '').trim().toLowerCase() === 'ok')
)

const totalFilasTablas = computed(() =>
  (salud.value?.tablas || []).reduce((acc, t) => acc + Number(t.filas || 0), 0)
)

const totalElegiblesPreviewArchivado = computed(() => {
  const p = previewArchivado.value
  if (!p) return 0
  return p.tickets + p.asignaciones + p.cambios + p.cambiosFlota + p.notificacionesPurgadas
})

const modalConfig = computed(() => {
  if (modalConfirmacion.value === 'cierre7pm') {
    return {
      titulo: 'Confirmar Cierre de Jornada 7 PM',
      descripcion: 'Se aplicará el cierre de jornada sobre los tickets elegibles del corte actual.',
      resumen: `Corte ${previewCierre.value?.hoyBogota || 'hoy'} · ${previewCierre.value?.elegibles || 0} ticket(s) elegible(s).`,
      btnLabel: 'Confirmar Cierre 7 PM',
      btnClass: 'bg-amber-600 hover:bg-amber-700',
    }
  }
  if (modalConfirmacion.value === 'archivar') {
    return {
      titulo: 'Confirmar Archivado Trimestral',
      descripcion: 'Los registros elegibles se trasladarán a tablas históricas y se purgarán las notificaciones antiguas.',
      resumen: `Umbral tickets >${diasLimite.value}d (${previewArchivado.value?.tickets || 0} tk) · Notif >${diasNotif.value}d (${previewArchivado.value?.notificacionesPurgadas || 0}).`,
      btnLabel: 'Confirmar Archivado',
      btnClass: 'bg-sky-700 hover:bg-sky-800',
    }
  }
  return {
    titulo: 'Confirmar Compactación de BD (VACUUM)',
    descripcion: 'Se ejecutará VACUUM sobre SQLite para recuperar espacio libre en disco. Puede tomar unos segundos.',
    resumen: `Tamaño actual total: ${salud.value ? formatBytes(salud.value.totalDbBytes) : '—'}.`,
    btnLabel: 'Ejecutar VACUUM',
    btnClass: 'bg-[#0B132B] hover:bg-[#1B284F]',
  }
})

function formatBytes(bytes: number): string {
  const val = Number(bytes || 0)
  if (val < 1024) return `${val} B`
  const kb = val / 1024
  if (kb < 1024) return `${kb.toFixed(1)} KB`
  const mb = kb / 1024
  if (mb < 1024) return `${mb.toFixed(2)} MB`
  return `${(mb / 1024).toFixed(2)} GB`
}

function emitToast(mensaje: string) {
  window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje } }))
}

async function cargarSalud() {
  if (!authStore.can('admin') || cargandoSalud.value) return
  cargandoSalud.value = true
  errorSalud.value = ''
  try {
    salud.value = await api.getSaludBD()
  } catch (err: any) {
    errorSalud.value = err?.message || 'No se pudo obtener el diagnóstico de salud de BD.'
  } finally {
    cargandoSalud.value = false
  }
}

async function previsualizarCierre7PM() {
  if (cargandoPreviewCierre.value || ejecutandoModal.value) return
  cargandoPreviewCierre.value = true
  errorCierre.value = ''
  resultadoCierre.value = null
  try {
    previewCierre.value = await api.ejecutarCierre7PM(true)
  } catch (err: any) {
    errorCierre.value = err?.message || 'Error al simular Cierre 7 PM.'
  } finally {
    cargandoPreviewCierre.value = false
  }
}

async function previsualizarArchivado() {
  if (cargandoPreviewArchivado.value || ejecutandoModal.value) return
  cargandoPreviewArchivado.value = true
  errorArchivado.value = ''
  resultadoArchivado.value = null
  try {
    const limite = Math.max(1, Number(diasLimite.value || 90))
    const notif = Math.max(1, Number(diasNotif.value || 60))
    diasLimite.value = limite
    diasNotif.value = notif
    previewArchivado.value = await api.ejecutarArchivado({ dryRun: true, diasLimite: limite, diasNotif: notif })
  } catch (err: any) {
    errorArchivado.value = err?.message || 'Error al calcular vista previa de archivado.'
  } finally {
    cargandoPreviewArchivado.value = false
  }
}

function abrirConfirmacion(accion: AccionModal) {
  if (ejecutandoModal.value) return
  modalConfirmacion.value = accion
}

function cerrarConfirmacion() {
  if (ejecutandoModal.value) return
  modalConfirmacion.value = null
}

async function confirmarEjecucion() {
  const accion = modalConfirmacion.value
  if (!accion || ejecutandoModal.value) return
  ejecutandoModal.value = true
  try {
    if (accion === 'cierre7pm') {
      errorCierre.value = ''
      const res = await api.ejecutarCierre7PM(false)
      resultadoCierre.value = res
      previewCierre.value = null
      emitToast(`Cierre 7 PM ejecutado: ${res.procesados} ticket(s) procesados.`)
    } else if (accion === 'archivar') {
      errorArchivado.value = ''
      const res = await api.ejecutarArchivado({
        dryRun: false,
        diasLimite: Math.max(1, Number(diasLimite.value || 90)),
        diasNotif: Math.max(1, Number(diasNotif.value || 60)),
      })
      resultadoArchivado.value = res
      previewArchivado.value = null
      emitToast(`Archivado completado: ${res.tickets} tickets y ${res.notificacionesPurgadas} notificaciones purgadas.`)
    } else if (accion === 'compactar') {
      errorCompactar.value = ''
      const res = await api.compactarBD()
      resultadoCompactar.value = res
      emitToast(`VACUUM completado: ${formatBytes(res.bytesLiberados)} liberados.`)
    }
    modalConfirmacion.value = null
    await cargarSalud()
  } catch (err: any) {
    const msg = err?.message || 'Error ejecutando operación de mantenimiento.'
    if (accion === 'cierre7pm') errorCierre.value = msg
    else if (accion === 'archivar') errorArchivado.value = msg
    else errorCompactar.value = msg
    emitToast(msg)
    modalConfirmacion.value = null
  } finally {
    ejecutandoModal.value = false
  }
}

onMounted(() => {
  if (authStore.can('admin')) {
    cargarSalud()
  }
})
</script>
