<template>
  <div class="flex flex-col w-full pb-8 text-slate-800">
    <!-- 1. PESTAÑAS CANÓNICAS CON ESTILO BOUTIQUE PRO -->
    <div class="flex items-center gap-1.5 overflow-x-auto pb-1 text-xs select-none mb-4">
      <button 
        v-for="t in tabsVisibles" 
        :key="t.id"
        type="button" 
        class="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg font-semibold transition-all cursor-pointer whitespace-nowrap"
        :class="tabActiva === t.id ? 'bg-slate-900 text-white shadow-sm' : 'bg-white text-slate-600 hover:bg-slate-50 border border-slate-200/80'"
        @click="cambiarTab(t.id)"
      >
        <component :is="t.icono" class="w-4 h-4" />
        <span>{{ t.label }}</span>
      </button>
    </div>

    <SystemAuditTab v-if="tabActiva === 'Auditoria' && authStore.can('admin')" />

    <template v-else>
    <!-- 2. TARJETA HEADER HERO & CONTROLES -->
    <div class="bg-white border border-slate-200/80 rounded-2xl p-4 sm:p-5 shadow-xs space-y-4 mb-4">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200/80 flex items-center justify-center text-sky-700 shadow-2xs">
            <component :is="tabConfigActual.icono" class="w-5 h-5" />
          </div>
          <div>
            <div class="flex items-center gap-2.5">
              <h1 class="text-lg font-bold text-slate-900 tracking-tight">
                Gestión de {{ tabConfigActual.label }}
              </h1>
              <span class="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-mono font-medium bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span class="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                {{ itemsFiltrados.length }} registros
              </span>
            </div>
            <p class="text-xs text-slate-400 mt-0.5">Catálogo maestro corporativo y administración de infraestructura</p>
          </div>
        </div>

        <div class="flex items-center gap-2 flex-wrap">
          <button 
            type="button" 
            class="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-xl bg-white text-slate-700 border border-slate-200 hover:bg-slate-50 transition-colors shadow-2xs cursor-pointer"
            @click="cargarDatos"
            title="Refrescar catálogo"
          >
            <RotateCw class="w-3.5 h-3.5" :class="{ 'animate-spin': cargando }" />
            <span>Refrescar</span>
          </button>

          <button 
            type="button" 
            class="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold rounded-xl bg-[#0B132B] hover:bg-[#1B284F] text-white shadow-xs transition-all cursor-pointer whitespace-nowrap"
            @click="abrirModalCrear"
          >
            <Plus class="w-4 h-4" />
            <span>Crear {{ tabConfigActual.singular }}</span>
          </button>
        </div>
      </div>

      <!-- Protocolo de Bajas Lógicas V3.6 Banner Canónico -->
      <div class="flex items-center gap-2.5 px-3.5 py-2 rounded-xl bg-blue-50/70 border border-blue-200/70 text-blue-900 text-xs">
        <ShieldCheck class="w-4 h-4 text-sky-700 shrink-0" />
        <span><strong>Protocolo de Bajas Lógicas V3.6:</strong> Las entidades maestras no se eliminan físicamente para garantizar la trazabilidad inmutable y liquidación histórica de tickets.</span>
      </div>

      <!-- Barra de Filtros y Búsqueda -->
      <div class="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3 pt-2 border-t border-slate-100">
        <div class="relative flex-1">
          <Search class="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
          <input 
            v-model="busqueda"
            type="text" 
            :placeholder="'Buscar ' + tabConfigActual.label.toLowerCase() + ' por ID, nombre, municipio...'"
            class="w-full h-10 pl-9 pr-3 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-800 placeholder:text-slate-400 outline-none focus:bg-white focus:border-sky-700"
          />
        </div>

        <div class="flex items-center gap-2">
          <!-- Filtro Activos/Inactivos -->
          <button 
            type="button"
            class="h-10 px-3 rounded-xl border text-xs font-medium transition-all cursor-pointer"
            :class="mostrarSoloActivos ? 'bg-slate-100 border-slate-300 text-slate-800 font-bold' : 'bg-white border-slate-200 text-slate-600'"
            @click="mostrarSoloActivos = !mostrarSoloActivos"
          >
            {{ mostrarSoloActivos ? 'Solo Activos' : 'Todos (incluye bajas)' }}
          </button>
        </div>
      </div>
    </div>

    <!-- 3. TABLA DENSA OPERATIVA DE REGISTROS -->
    <div class="bg-white border border-slate-200/80 rounded-2xl shadow-xs overflow-hidden">
      <div class="overflow-x-auto">
        <table class="w-full text-left text-xs text-slate-700">
          <thead class="bg-slate-50 border-b border-slate-200/80 text-[11px] font-mono uppercase tracking-wider text-slate-500">
            <tr>
              <th class="px-4 py-3 font-bold">Identificador</th>
              <th class="px-4 py-3 font-bold">Nombre / Descripción</th>
              <th class="px-4 py-3 font-bold">Municipio / Zona</th>
              <th class="px-4 py-3 font-bold">Atributo Clave</th>
              <th class="px-4 py-3 font-bold text-center">Estado</th>
              <th class="px-4 py-3 font-bold text-right">Acciones</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-if="cargando">
              <td colspan="6" class="px-4 py-12 text-center text-slate-400">
                <div class="w-6 h-6 border-2 border-sky-700 border-t-transparent rounded-full animate-spin mx-auto mb-2"></div>
                <span>Cargando catálogo maestro...</span>
              </td>
            </tr>
            <tr v-else-if="itemsFiltrados.length === 0">
              <td colspan="6" class="px-4 py-12 text-center text-slate-400">
                <Inbox class="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <span class="font-medium text-slate-600">No se encontraron registros</span>
              </td>
            </tr>
            <tr 
              v-else 
              v-for="item in itemsVisibles" 
              :key="item.id"
              class="hover:bg-slate-50/70 transition-colors"
            >
              <!-- Identificador -->
              <td class="px-4 py-3 font-mono font-bold text-blue-700">
                {{ item.codigo || item.id }}
              </td>

              <!-- Nombre / Descripción -->
              <td class="px-4 py-3 font-medium text-slate-900 max-w-xs truncate" :title="item.nombre">
                {{ item.nombre }}
              </td>

              <!-- Municipio / Zona -->
              <td class="px-4 py-3 text-slate-600">
                {{ item.zona || item.municipio || '—' }}
              </td>

              <!-- Atributo Clave (Tecnología, Rol, Stock, etc.) -->
              <td class="px-4 py-3 font-mono text-[11px] text-slate-500">
                {{ item.atributo || item.tipo || item.especialidad || '—' }}
              </td>

              <!-- Estado Activo / Inactivo -->
              <td class="px-4 py-3 text-center">
                <span 
                  class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-mono text-[10px] font-semibold border"
                  :class="item.activo !== false ? 'bg-emerald-50 text-emerald-700 border-emerald-200' : 'bg-rose-50 text-rose-700 border-rose-200'"
                >
                  <span class="w-1 h-1 rounded-full" :class="item.activo !== false ? 'bg-emerald-500' : 'bg-rose-500'"></span>
                  {{ item.activo !== false ? 'ACTIVO' : 'INACTIVO' }}
                </span>
              </td>

              <!-- Acciones Bento -->
              <td class="px-4 py-3 text-right">
                <div class="inline-flex items-center gap-1.5">
                  <button 
                    type="button" 
                    class="p-1 text-slate-400 hover:text-sky-700 hover:bg-sky-50 rounded-lg transition-colors cursor-pointer"
                    title="Ver Ficha Detallada"
                    @click="verDetalle(item)"
                  >
                    <Eye class="w-4 h-4" />
                  </button>
                  <button 
                    type="button" 
                    class="p-1 text-slate-400 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors cursor-pointer"
                    title="Editar Registro"
                    @click="editarItem(item)"
                  >
                    <Edit3 class="w-4 h-4" />
                  </button>
                  <button 
                    type="button" 
                    class="p-1 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    :title="item.activo !== false ? 'Dar de Baja Lógica' : 'Reactivar Registro'"
                    @click="toggleBajaLogica(item)"
                  >
                    <Power class="w-4 h-4" />
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
      <div v-if="itemsFiltrados.length > limiteVisual" class="px-4 py-2.5 bg-slate-50 border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500">
        <span>Mostrando {{ itemsVisibles.length }} de {{ itemsFiltrados.length }} registros (usa el buscador para filtrar)</span>
        <button
          type="button"
          class="px-3 py-1 rounded-lg bg-white border border-slate-200 text-slate-700 font-semibold hover:bg-slate-100 cursor-pointer"
          @click="limiteVisual += 100"
        >
          Ver 100 más
        </button>
      </div>
    </div>

    <!-- MODAL BENTO DE DETALLE DE ENTIDAD (Clon Canónico de verModalAdmin) -->
    <div 
      v-if="modalDetalleVisible && itemSeleccionado" 
      class="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4"
      @click.self="modalDetalleVisible = false"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden animate-in fade-in zoom-in-95 duration-150">
        <!-- Topbar Bento -->
        <div class="p-4 px-5 bg-white border-b border-slate-100 flex items-center justify-between">
          <div class="flex items-center gap-2.5">
            <div class="w-8 h-8 rounded-xl bg-sky-50 text-sky-700 border border-sky-200 flex items-center justify-center">
              <Key class="w-4 h-4" />
            </div>
            <div>
              <h3 class="text-sm font-bold text-slate-900">Detalle de {{ tabConfigActual.singular }}</h3>
              <p class="text-[11px] font-mono text-slate-500">Catálogo Administrativo · Registro Inmutable</p>
            </div>
          </div>
          <button type="button" class="w-8 h-8 rounded-lg flex items-center justify-center text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer" @click="modalDetalleVisible = false">
            <X class="w-4 h-4" />
          </button>
        </div>

        <!-- Body Bento -->
        <div class="p-5 bg-slate-50/50 space-y-3 max-h-[70vh] overflow-y-auto">
          <!-- Identificador Clave -->
          <div class="bg-blue-50/70 border border-blue-200 p-3 rounded-xl flex items-center justify-between">
            <div>
              <span class="text-slate-500 text-[10.5px] font-bold uppercase tracking-wider block">Identificador Clave</span>
              <strong class="font-mono text-blue-900 text-sm sm:text-base">{{ itemSeleccionado.codigo || itemSeleccionado.id }}</strong>
            </div>
            <Key class="w-5 h-5 text-sky-700" />
          </div>

          <!-- Campos Clave -->
          <div class="grid grid-cols-2 gap-2.5 text-xs">
            <div class="bg-white border border-slate-200 p-2.5 rounded-xl shadow-2xs col-span-2">
              <span class="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Nombre / Razón</span>
              <div class="mt-1 font-semibold text-slate-800">{{ itemSeleccionado.nombre }}</div>
            </div>
            <div class="bg-white border border-slate-200 p-2.5 rounded-xl shadow-2xs">
              <span class="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Zona / Municipio</span>
              <div class="mt-1 font-semibold text-slate-800">{{ itemSeleccionado.zona || itemSeleccionado.municipio || '—' }}</div>
            </div>
            <div class="bg-white border border-slate-200 p-2.5 rounded-xl shadow-2xs">
              <span class="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Teléfono / Contacto</span>
              <div class="mt-1 font-semibold text-slate-800 font-mono">{{ itemSeleccionado.telefono || '—' }}</div>
            </div>
            <div class="bg-white border border-slate-200 p-2.5 rounded-xl shadow-2xs col-span-2">
              <span class="text-slate-400 text-[10px] font-bold uppercase tracking-wider block">Dirección / Ubicación</span>
              <div class="mt-1 font-semibold text-slate-800">{{ itemSeleccionado.direccion || '—' }}</div>
            </div>
          </div>
        </div>

        <!-- Footer Bento -->
        <div class="p-3 px-5 bg-white border-t border-slate-100 flex justify-end">
          <button type="button" class="px-4 py-2 rounded-xl text-xs font-bold text-white bg-slate-900 hover:bg-slate-800 transition-all cursor-pointer" @click="modalDetalleVisible = false">
            Cerrar Detalle
          </button>
        </div>
      </div>
    </div>
    </template>

    <!-- MODAL CRUD UNIFICADO DE CLIENTES (ESTILO PRINCIPAL) -->
    <ModalClienteCrud
      :visible="modalClienteCrudVisible"
      :cliente-editar="clienteParaEditar"
      :nodos-infraestructura="nodosInfraCrud"
      @close="modalClienteCrudVisible = false"
      @saved="onClienteGuardadoCrud"
    />

    <!-- MODAL CRUD ESTRUCTURADO PARA ESCUELAS, INFRAESTRUCTURA, ACTIVIDADES Y USUARIOS -->
    <CatalogEntityModal
      :visible="modalEntidadVisible"
      :entidad="modalEntidadTipo"
      :titulo-entidad="tabConfigActual.singular"
      :item-editar="entidadParaEditar"
      :nodos-disponibles="nombresNodosDisponibles"
      :guardando="guardandoEntidad"
      :error-externo="errorEntidadModal"
      @close="cerrarModalEntidad"
      @submit="onGuardarEntidadModal"
    />

    <!-- MODAL CONFIRMACIÓN DE BAJA LÓGICA / REACTIVACIÓN -->
    <Teleport to="body">
      <div
        v-if="itemConfirmarBaja"
        class="fixed inset-0 z-[9650] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3"
        @click.self="cerrarConfirmarBaja"
      >
        <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden font-mono text-xs">
          <div class="px-5 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
            <h3 class="text-sm font-bold text-slate-900">
              {{ itemConfirmarBaja.activo !== false ? 'Confirmar Baja Lógica' : 'Confirmar Reactivación' }}
            </h3>
            <button type="button" @click="cerrarConfirmarBaja" class="w-7 h-7 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 cursor-pointer">
              ✕
            </button>
          </div>
          <div class="p-5 space-y-3">
            <p class="text-slate-700 leading-relaxed">
              ¿Deseas {{ itemConfirmarBaja.activo !== false ? 'desactivar' : 'reactivar' }} el registro
              <strong class="text-slate-900">{{ itemConfirmarBaja.nombre || itemConfirmarBaja.codigo || itemConfirmarBaja.id }}</strong>?
            </p>
            <p class="text-[11px] text-slate-500">
              El registro conserva su trazabilidad histórica conforme al Protocolo de Bajas Lógicas V3.6.
            </p>
          </div>
          <div class="px-5 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-end gap-2">
            <button
              type="button"
              :disabled="procesandoBaja"
              @click="cerrarConfirmarBaja"
              class="px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="button"
              :disabled="procesandoBaja"
              @click="confirmarToggleBajaLogica"
              class="px-4 py-2 rounded-xl text-white font-bold cursor-pointer disabled:opacity-50"
              :class="itemConfirmarBaja.activo !== false ? 'bg-rose-600 hover:bg-rose-700' : 'bg-emerald-700 hover:bg-emerald-800'"
            >
              {{ procesandoBaja ? 'Procesando...' : (itemConfirmarBaja.activo !== false ? 'Desactivar' : 'Reactivar') }}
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
import { useTeleOpsStore } from '@/stores/teleopsStore'
import { useAuthStore } from '@/stores/auth'
import ModalClienteCrud from '@/components/modals/ModalClienteCrud.vue'
import SystemAuditTab from '@/components/catalogos/SystemAuditTab.vue'
import CatalogEntityModal, { type EntidadModalTipo } from '@/components/catalogos/CatalogEntityModal.vue'
import { 
  UserCheck, 
  GraduationCap, 
  Radio, 
  CheckSquare, 
  Package, 
  Users, 
  ShieldCheck, 
  History,
  RotateCw, 
  Plus, 
  Search, 
  Inbox, 
  Eye, 
  Edit3, 
  Power, 
  Key, 
  X 
} from 'lucide-vue-next'

type EntidadTab = 'Clientes' | 'Escuelas' | 'Infraestructura' | 'Actividades' | 'Materiales' | 'Tecnicos' | 'Usuarios' | 'Auditoria'

const tabs = [
  { id: 'Clientes' as EntidadTab, label: 'Clientes', singular: 'Cliente', icono: UserCheck, soloAdmin: false },
  { id: 'Escuelas' as EntidadTab, label: 'Escuelas', singular: 'Escuela', icono: GraduationCap, soloAdmin: false },
  { id: 'Infraestructura' as EntidadTab, label: 'Infraestructura', singular: 'Nodo / Torre', icono: Radio, soloAdmin: false },
  { id: 'Actividades' as EntidadTab, label: 'Actividades', singular: 'Actividad', icono: CheckSquare, soloAdmin: false },
  { id: 'Materiales' as EntidadTab, label: 'Materiales', singular: 'Material', icono: Package, soloAdmin: false },
  { id: 'Tecnicos' as EntidadTab, label: 'Técnicos', singular: 'Técnico', icono: Users, soloAdmin: false },
  { id: 'Usuarios' as EntidadTab, label: 'Usuarios', singular: 'Usuario', icono: ShieldCheck, soloAdmin: true },
  { id: 'Auditoria' as EntidadTab, label: 'Auditoría Sistema', singular: 'Evento', icono: History, soloAdmin: true },
]

const teleopsStore = useTeleOpsStore()
const authStore = useAuthStore()
const tabsVisibles = computed(() => tabs.filter(t => !t.soloAdmin || authStore.can('admin')))
const tabActiva = ref<EntidadTab>('Clientes')
const busqueda = ref('')
const mostrarSoloActivos = ref(true)
const cargando = ref(false)

const modalDetalleVisible = ref(false)
const itemSeleccionado = ref<any>(null)

const tabConfigActual = computed(() => {
  return tabs.find(t => t.id === tabActiva.value) || tabs[0]
})

// Mock inicial enriquecido con el catálogo canónico de producción
const catalogoMock = ref<Partial<Record<EntidadTab, any[]>>>({
  Clientes: [
    { id: 'CLI-0001', codigo: 'CLI-0001', nombre: 'OSNALDER ARTURO', municipio: 'BARBOSA', zona: 'BARBOSA', telefono: '3109876543', direccion: 'Cra 5 # 10-20', atributo: 'RADIOENLACE', activo: true },
    { id: 'CLI-0002', codigo: 'CLI-0002', nombre: 'DIEGO ADRIEL GALVIS HERNANDEZ', municipio: 'CIMITARRA', zona: 'CIMITARRA', telefono: '3158765432', direccion: 'Sector Comercio Cimitarra', atributo: 'RADIOENLACE', activo: true },
    { id: 'CLI-0003', codigo: 'CLI-0003', nombre: 'CAJASAN SEDE BARBOSA', municipio: 'BARBOSA', zona: 'BARBOSA', telefono: '3123456789', direccion: 'Calle 10 # 8-15', atributo: 'FTTH', activo: true },
    { id: 'CLI-0004', codigo: 'CLI-0004', nombre: 'AGROPECUARIA EL PINAR', municipio: 'SAN GIL', zona: 'SAN GIL', telefono: '3145678901', direccion: 'Vereda Chapala', atributo: 'RADIOENLACE', activo: true }
  ],
  Escuelas: [
    { id: 'ESC-0001', codigo: 'ESC-2680770001', nombre: 'ESCUELA RURAL SAN JOAQUIN', municipio: 'BARBOSA', zona: 'BARBOSA', telefono: '3133765831', direccion: 'Vereda San Joaquín', atributo: 'STARLINK', activo: true },
    { id: 'ESC-0002', codigo: 'ESC-2680770002', nombre: 'COLEGIO INTEGRADO SAN RAFAEL', municipio: 'PLAYON', zona: 'PLAYON', telefono: '3112345678', direccion: 'Centro Educativo Rural', atributo: 'STARLINK', activo: true },
    { id: 'ESC-0003', codigo: 'ESC-2680770003', nombre: 'ESCUELA RURAL LA COLORADA', municipio: 'EL CARMEN DE CHUCURI', zona: 'EL CARMEN DE CHUCURI', telefono: '3178901234', direccion: 'Vereda La Colorada', atributo: 'RADIOENLACE', activo: true }
  ],
  Infraestructura: [
    { id: 'INF-0001', codigo: 'INF-0001', nombre: 'NODO BARBOSA', municipio: 'BARBOSA', zona: 'BARBOSA', telefono: '3212459740', direccion: 'Cerro La Cruz Barbosa', atributo: 'TORRE 45M (SOLAR)', activo: true },
    { id: 'INF-0002', codigo: 'INF-0002', nombre: 'TORRE PLAYON', municipio: 'PLAYON', zona: 'PLAYON', telefono: '3109876543', direccion: 'Cerro Pelado', atributo: 'TORRE 36M (COMERCIAL)', activo: true },
    { id: 'INF-0003', codigo: 'INF-0003', nombre: 'REPETIDORA CIMITARRA', municipio: 'CIMITARRA', zona: 'CIMITARRA', telefono: '3156789012', direccion: 'Cerro El Guayabo', atributo: 'TORRE 42M (SOLAR)', activo: true }
  ],
  Actividades: [
    { id: 'ACT-01', codigo: 'ACT-01', nombre: 'MANTENIMIENTO CORRECTIVO CLIENTE', municipio: 'TODAS', zona: 'TODAS', atributo: '1 PTS · 2 HORAS', activo: true },
    { id: 'ACT-02', codigo: 'ACT-02', nombre: 'INSTALACION NUEVA STARLINK', municipio: 'TODAS', zona: 'TODAS', atributo: '2 PTS · 4 HORAS', activo: true },
    { id: 'ACT-03', codigo: 'ACT-03', nombre: 'MANTENIMIENTO PREVENTIVO INFRAESTRUCTURA', municipio: 'TODAS', zona: 'TODAS', atributo: '1 PTS · 3 HORAS', activo: true },
    { id: 'ACT-04', codigo: 'ACT-04', nombre: 'CAMBIO DE RADIO PTP CERRO', municipio: 'TODAS', zona: 'TODAS', atributo: '3 PTS · 5 HORAS', activo: true },
    { id: 'ACT-05', codigo: 'ACT-05', nombre: 'INTERNO / CITA MEDICA', municipio: 'INTERNO', zona: 'INTERNO', atributo: '0 PTS (REGLA #7)', activo: true }
  ],
  Materiales: [
    { id: 'MAT-01', codigo: 'CBL-UTP-01', nombre: 'Cable UTP Cat 6 Exterior 100% Cobre', municipio: 'BODEGA CENTRAL', zona: 'CABLEADO', atributo: '1500 MTS', activo: true },
    { id: 'MAT-02', codigo: 'CON-RJ45-01', nombre: 'Conectores RJ45 Blindados', municipio: 'BODEGA CENTRAL', zona: 'CONECTORES', atributo: '350 UND', activo: true },
    { id: 'MAT-03', codigo: 'POE-24V-01', nombre: 'Adaptador POE Gigabit 24V 0.5A', municipio: 'BODEGA CENTRAL', zona: 'ENERGIA', atributo: '45 UND', activo: true },
    { id: 'MAT-04', codigo: 'ANT-LH5-01', nombre: 'Antena MikroTik LHG 5 AC', municipio: 'BODEGA CENTRAL', zona: 'EQUIPOS', atributo: '18 UND', activo: true }
  ],
  Tecnicos: [
    { id: 'TEC-01', codigo: 'TEC-01', nombre: 'DELBER EDILIO PARDO CORTE', municipio: 'BARBOSA', zona: 'BARBOSA', telefono: '3133765831', atributo: 'CUADRILLA 1 · FIBRA Y RF', activo: true },
    { id: 'TEC-02', codigo: 'TEC-02', nombre: 'ALFER MAURICIO GONZALEZ B', municipio: 'BARBOSA', zona: 'BARBOSA', telefono: '3212459740', atributo: 'CUADRILLA 2 · TORRERO RF', activo: true },
    { id: 'TEC-03', codigo: 'TEC-03', nombre: 'DEYVIS ALONSO CHACON GUAI', municipio: 'SAN GIL', zona: 'SAN GIL', telefono: '3103456789', atributo: 'CUADRILLA 3 · FTTH', activo: true },
    { id: 'TEC-04', codigo: 'TEC-04', nombre: 'MAICOL PINZON HIGUITA', municipio: 'CIMITARRA', zona: 'CIMITARRA', telefono: '3104567890', atributo: 'CUADRILLA 4 · REDES RURALES', activo: true },
    { id: 'TEC-05', codigo: 'TEC-05', nombre: 'JUAN PABLO DUARTE', municipio: 'PLAYON', zona: 'PLAYON', telefono: '3105678901', atributo: 'CUADRILLA 5 · MANTENIMIENTO', activo: true }
  ],
  Usuarios: [
    { id: 'USR-01', codigo: 'USR-01', nombre: 'MIGUEL COSSIO', municipio: 'SEDE BUCARAMANGA', zona: 'ADMIN', telefono: '3101234567', atributo: 'ROL: ADMIN', activo: true },
    { id: 'USR-02', codigo: 'USR-02', nombre: 'COORDINADOR SOPORTE', municipio: 'SEDE CENTRAL', zona: 'SOPORTE', telefono: '3112345678', atributo: 'ROL: JEFE_SOPORTE', activo: true },
    { id: 'USR-03', codigo: 'USR-03', nombre: 'JEFE NOC', municipio: 'SEDE CENTRAL', zona: 'NOC', telefono: '3123456789', atributo: 'ROL: JEFE_NOC', activo: true }
  ]
})

const itemsFiltrados = computed(() => {
  const lista = catalogoMock.value[tabActiva.value] || []
  return lista.filter(item => {
    if (mostrarSoloActivos.value && item.activo === false) return false
    if (busqueda.value) {
      const q = busqueda.value.toLowerCase()
      const match = (
        (item.codigo && item.codigo.toLowerCase().includes(q)) ||
        (item.nombre && item.nombre.toLowerCase().includes(q)) ||
        (item.municipio && item.municipio.toLowerCase().includes(q)) ||
        (item.zona && item.zona.toLowerCase().includes(q)) ||
        (item.atributo && item.atributo.toLowerCase().includes(q))
      )
      if (!match) return false
    }
    return true
  })
})

const limiteVisual = ref(100)
const itemsVisibles = computed(() => itemsFiltrados.value.slice(0, limiteVisual.value))

function cambiarTab(tabId: EntidadTab) {
  tabActiva.value = tabId
  busqueda.value = ''
  limiteVisual.value = 100
}

function verDetalle(item: any) {
  itemSeleccionado.value = item
  modalDetalleVisible.value = true
}

const modalClienteCrudVisible = ref(false)
const clienteParaEditar = ref<any>(null)

const nodosInfraCrud = computed(() =>
  (catalogoMock.value.Infraestructura || []).map((n: any) => ({
    id: String(n.id || ''),
    nombre: String(n.nombre || ''),
    municipio: String(n.municipio || ''),
    zona: String(n.zona || n.municipio || ''),
    tipo: String(n.atributo || 'Nodo')
  }))
)

function onClienteGuardadoCrud(cli: any, accion: 'creado' | 'actualizado') {
  const lista = catalogoMock.value.Clientes || []
  const idNorm = String(cli.id || cli.cliente_id || '')
  const idx = lista.findIndex((x: any) => String(x.id || x.cliente_id) === idNorm)
  if (idx >= 0) {
    lista.splice(idx, 1, cli)
  } else {
    lista.unshift(cli)
  }
  if (accion === 'creado') {
    busqueda.value = ''
  }
}

const MAPA_ENTIDAD_API: Partial<Record<EntidadTab, 'clientes' | 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios'>> = {
  Clientes: 'clientes',
  Escuelas: 'escuelas',
  Infraestructura: 'infraestructura',
  Actividades: 'actividades',
  Usuarios: 'usuarios',
}

const modalEntidadVisible = ref(false)
const modalEntidadTipo = ref<EntidadModalTipo>('escuelas')
const entidadParaEditar = ref<Record<string, any> | null>(null)
const guardandoEntidad = ref(false)
const errorEntidadModal = ref('')

const itemConfirmarBaja = ref<any>(null)
const procesandoBaja = ref(false)

const nombresNodosDisponibles = computed(() =>
  (catalogoMock.value.Infraestructura || [])
    .map((n: any) => String(n.nombre || '').trim())
    .filter(Boolean)
)

function resolverEntidadModal(tab: EntidadTab): EntidadModalTipo {
  if (tab === 'Escuelas') return 'escuelas'
  if (tab === 'Infraestructura') return 'infraestructura'
  if (tab === 'Actividades') return 'actividades'
  if (tab === 'Usuarios') return 'usuarios'
  if (tab === 'Materiales') return 'materiales'
  return 'tecnicos'
}

function cerrarModalEntidad() {
  if (guardandoEntidad.value) return
  modalEntidadVisible.value = false
  entidadParaEditar.value = null
  errorEntidadModal.value = ''
}

function cerrarConfirmarBaja() {
  if (procesandoBaja.value) return
  itemConfirmarBaja.value = null
}

function editarItem(item: any) {
  if (!authStore.can('admin') && tabActiva.value !== 'Clientes') {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Solo ADMIN puede editar este catálogo.' } }))
    return
  }
  if (tabActiva.value === 'Clientes') {
    clienteParaEditar.value = item
    modalClienteCrudVisible.value = true
    return
  }
  modalEntidadTipo.value = resolverEntidadModal(tabActiva.value)
  entidadParaEditar.value = item
  errorEntidadModal.value = ''
  modalEntidadVisible.value = true
}

function toggleBajaLogica(item: any) {
  if (!authStore.can('admin')) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Solo ADMIN puede desactivar registros.' } }))
    return
  }
  itemConfirmarBaja.value = item
}

async function confirmarToggleBajaLogica() {
  const item = itemConfirmarBaja.value
  if (!item || procesandoBaja.value) return
  const entApi = MAPA_ENTIDAD_API[tabActiva.value]
  const idItem = String(item.escuela_id || item.infra_id || item.actividad_id || item.email || item.id || item.codigo || '')
  procesandoBaja.value = true
  try {
    if (entApi && idItem) {
      if (item.activo !== false) {
        await api.desactivarCatalogoEntidad(entApi, idItem)
      } else {
        const payload = { ...item, activo: 'SI' }
        delete payload.pin
        await api.guardarCatalogoEntidad(entApi, payload, idItem)
      }
      teleopsStore.invalidateAfterMutation('catalogos')
      await cargarDatos()
      window.dispatchEvent(new CustomEvent('teleops:toast', {
        detail: { mensaje: `${tabConfigActual.value.singular} ${item.activo !== false ? 'desactivado' : 'reactivado'} correctamente.` }
      }))
    } else {
      item.activo = item.activo === false
    }
    itemConfirmarBaja.value = null
  } catch (err: any) {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: err?.message || 'Error al actualizar estado del registro' } }))
  } finally {
    procesandoBaja.value = false
  }
}

function abrirModalCrear() {
  if (!authStore.can('admin') && tabActiva.value !== 'Clientes') {
    window.dispatchEvent(new CustomEvent('teleops:toast', { detail: { mensaje: 'Solo ADMIN puede crear registros en este catálogo.' } }))
    return
  }
  if (tabActiva.value === 'Clientes') {
    clienteParaEditar.value = null
    modalClienteCrudVisible.value = true
    return
  }
  modalEntidadTipo.value = resolverEntidadModal(tabActiva.value)
  entidadParaEditar.value = null
  errorEntidadModal.value = ''
  modalEntidadVisible.value = true
}

async function onGuardarEntidadModal(payload: Record<string, any>, id?: string) {
  if (guardandoEntidad.value) return
  const entApi = MAPA_ENTIDAD_API[tabActiva.value]
  guardandoEntidad.value = true
  errorEntidadModal.value = ''
  try {
    if (entApi) {
      await api.guardarCatalogoEntidad(entApi, payload, id)
      teleopsStore.invalidateAfterMutation('catalogos')
      await cargarDatos()
      window.dispatchEvent(new CustomEvent('teleops:toast', {
        detail: { mensaje: `${tabConfigActual.value.singular} ${id ? 'actualizado' : 'creado'} en BD.` }
      }))
    } else {
      const lista = catalogoMock.value[tabActiva.value] || []
      if (entidadParaEditar.value) {
        Object.assign(entidadParaEditar.value, payload, { activo: payload.activo !== 'NO' })
      } else {
        lista.unshift({
          id: `${tabActiva.value.slice(0, 3).toUpperCase()}-${Date.now()}`,
          codigo: `${tabActiva.value.slice(0, 3).toUpperCase()}-${Date.now().toString().slice(-4)}`,
          ...payload,
          activo: payload.activo !== 'NO'
        })
      }
    }
    modalEntidadVisible.value = false
    entidadParaEditar.value = null
  } catch (err: any) {
    errorEntidadModal.value = err?.message || 'Error guardando registro en el catálogo.'
  } finally {
    guardandoEntidad.value = false
  }
}

async function cargarDatos() {
  const keys: EntidadTab[] = ['Clientes', 'Escuelas', 'Infraestructura', 'Actividades', 'Materiales', 'Tecnicos', 'Usuarios']
  const cached = teleopsStore.getDomain<Record<string, any[]>>('catalogos')
  if (cached) {
    for (const k of keys) {
      if (Array.isArray(cached[k]) && cached[k].length > 0) {
        catalogoMock.value[k] = cached[k]
      }
    }
    cargando.value = false
  } else {
    cargando.value = true
  }
  try {
    const [resBase, rEsc, rInf, rAct, rUsr] = await Promise.allSettled([
      api.getCatalogos(),
      api.getCatalogoEntidad('escuelas', { limite: 2000 }),
      api.getCatalogoEntidad('infraestructura', { limite: 1000 }),
      api.getCatalogoEntidad('actividades', { limite: 500 }),
      authStore.can('admin') ? api.getCatalogoEntidad('usuarios', { limite: 200 }) : Promise.resolve({ ok: false, items: [] }),
    ])
    if (resBase.status === 'fulfilled' && resBase.value?.ok && resBase.value.catalogos) {
      for (const k of ['Clientes', 'Materiales', 'Tecnicos'] as EntidadTab[]) {
        if (Array.isArray(resBase.value.catalogos[k]) && resBase.value.catalogos[k].length > 0) {
          catalogoMock.value[k] = resBase.value.catalogos[k]
        }
      }
    }
    if (rEsc.status === 'fulfilled' && rEsc.value?.ok) {
      catalogoMock.value.Escuelas = rEsc.value.items.map((e: any) => ({
        ...e,
        id: e.escuela_id,
        codigo: e.codigo_dane || e.escuela_id,
        nombre: e.establecimiento || e.sede || e.escuela_id,
        atributo: e.tecnologia || e.nodo || 'ESCUELA',
        activo: String(e.activo || 'SI').toUpperCase() !== 'NO',
      }))
    }
    if (rInf.status === 'fulfilled' && rInf.value?.ok) {
      catalogoMock.value.Infraestructura = rInf.value.items.map((i: any) => ({
        ...i,
        id: i.infra_id,
        codigo: i.infra_id,
        nombre: i.nombre,
        atributo: i.depende_de || i.infraestructura || 'TORRE',
        activo: String(i.activo || 'SI').toUpperCase() !== 'NO',
      }))
    }
    if (rAct.status === 'fulfilled' && rAct.value?.ok) {
      catalogoMock.value.Actividades = rAct.value.items.map((a: any) => ({
        ...a,
        id: a.actividad_id,
        codigo: a.actividad_id,
        nombre: a.nombre_actividad,
        municipio: a.tipo_entidad || 'GENERAL',
        zona: `${a.valor ?? 0} pts`,
        atributo: `${a.valor ?? 0} pts`,
        activo: String(a.activo || 'SI').toUpperCase() !== 'NO',
      }))
    }
    if (rUsr.status === 'fulfilled' && rUsr.value?.ok) {
      catalogoMock.value.Usuarios = rUsr.value.items.map((u: any) => ({
        ...u,
        id: u.email,
        codigo: u.rol,
        nombre: u.nombre || u.email,
        municipio: u.email,
        zona: u.rol,
        atributo: u.rol,
        activo: String(u.activo || 'SI').toUpperCase() !== 'NO',
      }))
    }
    teleopsStore.setDomain('catalogos', catalogoMock.value, false)
  } catch (err) {
    console.warn('Usando catálogos locales de respaldo:', err)
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  cargarDatos()
})
</script>
