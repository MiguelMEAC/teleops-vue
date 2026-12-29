<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-[9650] bg-slate-900/55 backdrop-blur-xs flex justify-end animate-fadeIn"
      role="dialog"
      aria-modal="true"
      aria-labelledby="role-permissions-title"
      @click.self="$emit('close')"
    >
      <aside class="w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden">
        <!-- Encabezado -->
        <div class="px-5 py-4 bg-[#0B132B] text-white flex items-center justify-between shrink-0 border-b border-slate-800">
          <div class="flex items-center gap-3 min-w-0">
            <div class="w-9 h-9 rounded-xl bg-[#FF5E14]/20 border border-[#FF5E14]/40 flex items-center justify-center text-[#FF5E14] shrink-0">
              <span class="material-symbols-outlined text-[20px]">verified_user</span>
            </div>
            <div class="min-w-0">
              <h2 id="role-permissions-title" class="text-sm font-bold tracking-tight truncate">
                Facultades y Permisos del Rol
              </h2>
              <p class="font-data-mono text-[11px] text-slate-300 truncate">
                {{ authStore.usuario.nombre || authStore.usuario.email }}
              </p>
            </div>
          </div>

          <button
            type="button"
            class="w-8 h-8 rounded-lg bg-white/10 hover:bg-white/20 text-slate-200 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
            title="Cerrar panel (Esc)"
            aria-label="Cerrar panel"
            @click="$emit('close')"
          >
            <span class="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>

        <!-- Contenido scrollable -->
        <div class="flex-1 overflow-y-auto p-5 space-y-4">
          <!-- Banner de simulación (solo si ADMIN real está simulando otro rol) -->
          <div
            v-if="enSimulacion"
            class="p-3.5 rounded-xl bg-amber-50 border border-amber-300 text-amber-950 space-y-2.5 shadow-2xs"
          >
            <div class="flex items-start gap-2.5">
              <span class="material-symbols-outlined text-[20px] text-amber-600 shrink-0 mt-0.5">warning</span>
              <div class="text-xs leading-relaxed">
                <p class="font-bold text-amber-900">
                  Modo Simulación Activo
                </p>
                <p class="text-amber-800 mt-0.5">
                  Tu rol real es <strong class="font-data-mono">{{ authStore.rolReal }}</strong>, pero estás operando como
                  <strong class="font-data-mono text-[#FF5E14]">{{ authStore.rolSim }}</strong>.
                </p>
              </div>
            </div>
            <button
              type="button"
              :disabled="saliendoSimulacion"
              class="w-full py-2 px-3 rounded-lg bg-amber-600 hover:bg-amber-700 disabled:opacity-60 text-white text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
              @click="salirDeSimulacion"
            >
              <span class="material-symbols-outlined text-[16px]">undo</span>
              <span>{{ saliendoSimulacion ? 'Restaurando rol ADMIN...' : 'Salir de simulación (volver a ADMIN)' }}</span>
            </button>
          </div>

          <!-- Resumen de Rol Activo -->
          <div class="p-3.5 rounded-xl bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div>
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Rol Activo
              </span>
              <span class="font-data-mono text-base font-bold text-[#0B132B]">
                {{ authStore.usuario.rol }}
              </span>
            </div>
            <div class="text-right">
              <span class="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                Permisos activos
              </span>
              <span class="font-data-mono text-sm font-bold text-[#FF5E14]">
                {{ totalHabilitados }} / {{ listaPermisos.length }}
              </span>
            </div>
          </div>

          <!-- Módulos habilitados -->
          <div>
            <h3 class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Módulos de Navegación Permitidos
            </h3>
            <div class="flex flex-wrap gap-1.5">
              <span
                v-for="mod in modulosPermitidos"
                :key="mod"
                class="px-2.5 py-1 rounded-lg bg-[#f0f3ff] border border-[#dee8ff] text-[#0B132B] font-data-mono text-[11px] font-semibold uppercase"
              >
                {{ mod }}
              </span>
            </div>
          </div>

          <!-- Matriz de permisos reales -->
          <div>
            <h3 class="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-2">
              Matriz de Facultades Operativas
            </h3>
            <div class="divide-y divide-slate-100 rounded-xl border border-slate-200 overflow-hidden bg-white">
              <div
                v-for="item in listaPermisos"
                :key="item.clave"
                class="px-3.5 py-2.5 flex items-center justify-between gap-3"
                :class="item.permitido ? 'bg-white' : 'bg-slate-50/70'"
              >
                <div class="flex items-center gap-2.5 min-w-0">
                  <span
                    class="material-symbols-outlined text-[18px] shrink-0"
                    :class="item.permitido ? 'text-emerald-600' : 'text-slate-300'"
                  >
                    {{ item.icono }}
                  </span>
                  <div class="min-w-0">
                    <p
                      class="text-xs font-semibold truncate"
                      :class="item.permitido ? 'text-slate-900' : 'text-slate-400'"
                    >
                      {{ item.etiqueta }}
                    </p>
                    <p class="text-[10px] text-slate-400 truncate">
                      {{ item.descripcion }}
                    </p>
                  </div>
                </div>

                <span
                  class="shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-data-mono text-[10px] font-bold border"
                  :class="
                    item.permitido
                      ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                      : 'bg-slate-100 text-slate-400 border-slate-200'
                  "
                >
                  <span class="material-symbols-outlined text-[13px]">
                    {{ item.permitido ? 'check_circle' : 'block' }}
                  </span>
                  {{ item.permitido ? 'Permitido' : 'Restringido' }}
                </span>
              </div>
            </div>
          </div>
        </div>

        <!-- Pie -->
        <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between shrink-0">
          <span class="font-data-mono text-[10px] text-slate-400">
            Rol real: {{ authStore.rolReal }}
          </span>
          <button
            type="button"
            class="px-4 py-1.5 rounded-lg bg-[#0B132B] hover:bg-[#131a33] text-white text-xs font-semibold transition-colors cursor-pointer"
            @click="$emit('close')"
          >
            Entendido
          </button>
        </div>
      </aside>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import {
  MODULOS_POR_ROL,
  permisosDeRolCliente,
  puedeAccederModulo,
  useAuthStore,
  vistaDefaultPorRol,
  type PermisoClave,
} from '@/stores/auth'
import { useNavigationStore } from '@/stores/navigation'

const props = defineProps<{
  visible: boolean
}>()

const emit = defineEmits<{
  (e: 'close'): void
}>()

const authStore = useAuthStore()
const navStore = useNavigationStore()
const saliendoSimulacion = ref(false)

interface PermisoCatalogoItem {
  clave: PermisoClave
  etiqueta: string
  descripcion: string
  icono: string
}

const CATALOGO_PERMISOS: PermisoCatalogoItem[] = [
  { clave: 'crear', etiqueta: 'Crear ticket', descripcion: 'Registrar nuevas órdenes de servicio', icono: 'add_circle' },
  { clave: 'editar', etiqueta: 'Editar ticket / visita', descripcion: 'Modificar estado, prioridad y confirmar visita', icono: 'edit_note' },
  { clave: 'programar', etiqueta: 'Programar cuadrilla', descripcion: 'Asignar técnico y fecha de agenda', icono: 'calendar_month' },
  { clave: 'auditar', etiqueta: 'Revisar auditoría', descripcion: 'Inspeccionar órdenes listas para cierre', icono: 'fact_check' },
  { clave: 'aprobarAuditoria', etiqueta: 'Aprobar auditoría', descripcion: 'Cerrar órdenes y otorgar puntos', icono: 'verified' },
  { clave: 'rechazarAuditoria', etiqueta: 'Rechazar auditoría', descripcion: 'Devolver a subsanación o reprogramación', icono: 'gpp_bad' },
  { clave: 'subsanar', etiqueta: 'Subsanar evidencias', descripcion: 'Corregir soportes tras rechazo documental', icono: 'build_circle' },
  { clave: 'cancelar', etiqueta: 'Cancelar ticket', descripcion: 'Anular orden con 0 pts de liquidación', icono: 'cancel' },
  { clave: 'admin', etiqueta: 'Administrar catálogos / mantenimiento', descripcion: 'CRUD maestro, salud BD y archivado', icono: 'admin_panel_settings' },
  { clave: 'flota', etiqueta: 'Flota y combustible', descripcion: 'Control de vehículos, km y tanqueadas', icono: 'local_shipping' },
  { clave: 'frecuencias', etiqueta: 'Espectro RF', descripcion: 'Gestión de torres, APs y frecuencias', icono: 'cell_tower' },
  { clave: 'bodega', etiqueta: 'Bodega y materiales', descripcion: 'Despacho y alertas de inventario', icono: 'inventory_2' },
  { clave: 'reportes', etiqueta: 'Reportes y bonificaciones', descripcion: 'Liquidación de puntos y tableros', icono: 'insights' },
  { clave: 'smarthub', etiqueta: 'SmartHub operativo', descripcion: 'Ejecución técnica y trazabilidad en campo', icono: 'engineering' },
]

const enSimulacion = computed(() => authStore.rolReal === 'ADMIN' && Boolean(authStore.rolSim))

const matrizPermisos = computed(() => permisosDeRolCliente(authStore.usuario.rol))

const listaPermisos = computed(() =>
  CATALOGO_PERMISOS.map((item) => ({
    ...item,
    permitido: authStore.can(item.clave) && Boolean(matrizPermisos.value[item.clave]),
  }))
)

const totalHabilitados = computed(() => listaPermisos.value.filter((p) => p.permitido).length)

const modulosPermitidos = computed(() => MODULOS_POR_ROL[authStore.usuario.rol] || [])

async function salirDeSimulacion() {
  if (saliendoSimulacion.value) return
  saliendoSimulacion.value = true
  try {
    await authStore.simularRol(null)
    if (!puedeAccederModulo(authStore.usuario.rol, navStore.moduloActivo)) {
      navStore.navegarA(vistaDefaultPorRol(authStore.usuario.rol))
    }
    window.dispatchEvent(new CustomEvent('teleops:refrescar'))
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Simulación finalizada. Rol ADMIN restaurado.' } }))
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al salir de simulación' } }))
  } finally {
    saliendoSimulacion.value = false
  }
}

function handleKeydown(ev: KeyboardEvent) {
  if (ev.key === 'Escape' && props.visible) {
    emit('close')
  }
}

onMounted(() => {
  if (typeof document !== 'undefined') {
    document.addEventListener('keydown', handleKeydown)
  }
})

onUnmounted(() => {
  if (typeof document !== 'undefined') {
    document.removeEventListener('keydown', handleKeydown)
  }
})
</script>
