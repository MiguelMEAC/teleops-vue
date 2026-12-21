<template>
  <div class="bg-white border border-slate-200/80 rounded-2xl p-4 shadow-xs space-y-3">
    <div class="flex flex-wrap items-center justify-between gap-2">
      <div>
        <h2 class="text-sm font-bold text-slate-900">Auditoría del Sistema (Registro de Cambios)</h2>
        <p class="text-[11px] text-slate-500">
          Trazabilidad inmutable de mutaciones en tickets, catálogos, flota, RF y configuración ({{ filtrados.length }} / {{ registros.length }}).
        </p>
      </div>
      <button
        type="button"
        :disabled="cargando"
        @click="cargar"
        class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-50"
      >
        <span class="material-symbols-outlined text-[15px]" :class="cargando ? 'animate-spin' : ''">refresh</span>
        <span>Actualizar</span>
      </button>
    </div>

    <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
      <input
        v-model.trim="busqueda"
        type="text"
        placeholder="Buscar por correo, ID entidad o detalle..."
        class="px-3 py-2 rounded-xl border border-slate-200 text-xs focus:outline-none focus:ring-2 focus:ring-[#00A8E8]/30"
      />
      <select
        v-model="filtroEntidad"
        class="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
      >
        <option value="">Entidad: Todas</option>
        <option v-for="e in entidadesUnicas" :key="e" :value="e">{{ e }}</option>
      </select>
      <select
        v-model="filtroAccion"
        class="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white"
      >
        <option value="">Acción: Todas</option>
        <option v-for="a in accionesUnicas" :key="a" :value="a">{{ a }}</option>
      </select>
    </div>

    <div v-if="errorMsg" class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs font-semibold text-rose-700">
      {{ errorMsg }}
    </div>

    <div class="overflow-x-auto border border-slate-200 rounded-xl">
      <table class="w-full text-left text-xs">
        <thead class="bg-slate-50 text-[10px] uppercase text-slate-500 border-b border-slate-200">
          <tr>
            <th class="px-3 py-2">Fecha</th>
            <th class="px-3 py-2">Usuario</th>
            <th class="px-3 py-2">Entidad / ID</th>
            <th class="px-3 py-2">Acción</th>
            <th class="px-3 py-2">Campo / Cambio</th>
            <th class="px-3 py-2">Detalle</th>
          </tr>
        </thead>
        <tbody class="divide-y divide-slate-100">
          <tr v-if="cargando && registros.length === 0">
            <td colspan="6" class="px-4 py-8 text-center text-slate-400">Cargando registros de auditoría...</td>
          </tr>
          <tr v-else-if="filtrados.length === 0">
            <td colspan="6" class="px-4 py-8 text-center text-slate-400">Sin registros que coincidan con el filtro.</td>
          </tr>
          <tr v-for="r in filtrados" :key="r.cambio_id" class="hover:bg-slate-50/70">
            <td class="px-3 py-2 font-data-mono text-[11px] text-slate-500 whitespace-nowrap">{{ r.fecha || '—' }}</td>
            <td class="px-3 py-2 font-medium text-slate-700 whitespace-nowrap">{{ r.usuario_email || '—' }}</td>
            <td class="px-3 py-2 whitespace-nowrap">
              <span class="font-bold text-slate-800">{{ r.entidad }}</span>
              <span class="font-data-mono text-[10px] text-slate-500 ml-1">{{ r.entidad_id }}</span>
            </td>
            <td class="px-3 py-2 whitespace-nowrap">
              <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-slate-100 text-slate-700 border border-slate-200">
                {{ r.accion }}
              </span>
            </td>
            <td class="px-3 py-2 text-[11px] text-slate-700">
              <span v-if="r.campo" class="font-semibold">{{ r.campo }}:</span>
              <span v-if="r.valor_anterior || r.valor_nuevo" class="ml-1 font-data-mono text-[10px]">
                {{ r.valor_anterior || '∅' }} → {{ r.valor_nuevo || '∅' }}
              </span>
              <span v-else class="text-slate-400">—</span>
            </td>
            <td class="px-3 py-2 text-[11px] text-slate-600 max-w-[260px] truncate" :title="r.detalle || ''">
              {{ r.detalle || '—' }}
            </td>
          </tr>
        </tbody>
      </table>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted } from 'vue'
import { api } from '@/services/api'

const registros = ref<any[]>([])
const cargando = ref(false)
const errorMsg = ref('')
const busqueda = ref('')
const filtroEntidad = ref('')
const filtroAccion = ref('')

const entidadesUnicas = computed(() =>
  Array.from(new Set(registros.value.map(r => String(r.entidad || '').trim()).filter(Boolean))).sort()
)
const accionesUnicas = computed(() =>
  Array.from(new Set(registros.value.map(r => String(r.accion || '').trim()).filter(Boolean))).sort()
)

const filtrados = computed(() => {
  const q = busqueda.value.toLowerCase()
  return registros.value.filter(r => {
    if (filtroEntidad.value && String(r.entidad || '') !== filtroEntidad.value) return false
    if (filtroAccion.value && String(r.accion || '') !== filtroAccion.value) return false
    if (q) {
      const hay = `${r.usuario_email || ''} ${r.entidad || ''} ${r.entidad_id || ''} ${r.accion || ''} ${r.detalle || ''}`.toLowerCase()
      if (!hay.includes(q)) return false
    }
    return true
  })
})

async function cargar() {
  cargando.value = true
  errorMsg.value = ''
  try {
    const res = await api.getAuditoria(400)
    if (res?.ok && Array.isArray(res.registros)) {
      registros.value = res.registros
    }
  } catch (err: any) {
    errorMsg.value = err?.message || 'No se pudo cargar la auditoría del sistema.'
  } finally {
    cargando.value = false
  }
}

onMounted(() => {
  cargar()
})
</script>
