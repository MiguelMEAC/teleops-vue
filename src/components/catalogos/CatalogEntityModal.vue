<template>
  <Teleport to="body">
    <div
      v-if="visible"
      class="fixed inset-0 z-[9600] bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-3"
      @click.self="$emit('close')"
    >
      <div class="bg-white rounded-2xl border border-slate-200 shadow-2xl max-w-xl w-full overflow-hidden font-mono text-xs flex flex-col max-h-[92vh]">
        <!-- Header -->
        <div class="px-5 py-4 bg-slate-50 border-b border-slate-200 flex items-center justify-between gap-2 shrink-0">
          <div>
            <h3 class="text-sm font-bold text-slate-900">
              {{ esEdicion ? `Editar ${tituloEntidad}` : `Crear ${tituloEntidad}` }}
            </h3>
            <p class="text-[10px] text-slate-500 mt-0.5">
              {{ esEdicion ? `Registro: ${idRegistro}` : 'Formulario estructurado de catálogo maestro' }}
            </p>
          </div>
          <button
            type="button"
            :disabled="guardando"
            @click="$emit('close')"
            class="w-8 h-8 rounded-lg bg-white border border-slate-200 text-slate-400 hover:text-slate-700 flex items-center justify-center cursor-pointer"
          >
            ✕
          </button>
        </div>

        <!-- Formulario -->
        <form @submit.prevent="enviar" class="p-5 space-y-3.5 overflow-y-auto flex-1">
          <!-- ESCUELAS -->
          <template v-if="entidad === 'escuelas'">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Código DANE</label>
                <input v-model="form.codigo_dane" type="text" placeholder="Ej: 268077000123" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Tecnología *</label>
                <select v-model="form.tecnologia" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none">
                  <option value="STARLINK">STARLINK</option>
                  <option value="RADIO">RADIO</option>
                  <option value="FTTH">FTTH</option>
                </select>
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Establecimiento / Nombre *</label>
                <input v-model="form.establecimiento" type="text" required placeholder="Nombre de la institución educativa" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Sede</label>
                <input v-model="form.sede" type="text" placeholder="Sede principal / vereda" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Municipio *</label>
                <input v-model="form.municipio" type="text" required placeholder="Ej: BARBOSA" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Zona</label>
                <input v-model="form.zona" type="text" placeholder="Zona operativa" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Nodo / Torre (normalización canónica)</label>
                <input v-model="form.nodo" type="text" list="nodos-canonicos-datalist" placeholder="Ej: NODO BARBOSA" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Teléfono</label>
                <input v-model="form.telefono" type="text" placeholder="300..." class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Contacto Docente</label>
                <input v-model="form.contacto_docente" type="text" placeholder="Nombre del docente" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Estado</label>
                <select v-model="form.activo" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none">
                  <option value="SI">ACTIVO (SI)</option>
                  <option value="NO">INACTIVO (NO)</option>
                </select>
              </div>
            </div>
          </template>

          <!-- INFRAESTRUCTURA -->
          <template v-else-if="entidad === 'infraestructura'">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Nombre del Nodo / Torre *</label>
                <input v-model="form.nombre" type="text" required placeholder="Ej: TORRE BARBOSA" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Municipio *</label>
                <input v-model="form.municipio" type="text" required placeholder="Ej: BARBOSA" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Zona</label>
                <input v-model="form.zona" type="text" placeholder="Zona operativa" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Tipo Infraestructura</label>
                <input v-model="form.infraestructura" type="text" placeholder="TORRE / NODO / REPETIDORA" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Depende de (Nodo Padre)</label>
                <input v-model="form.depende_de" type="text" list="nodos-canonicos-datalist" placeholder="Nodo padre (normalizado)" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Sistema de Energía</label>
                <input v-model="form.tipo_sistema_energia" type="text" placeholder="SOLAR / COMERCIAL / HÍBRIDO" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Altura</label>
                <input v-model="form.altura" type="text" placeholder="Ej: 45M" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Estado</label>
                <select v-model="form.activo" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none">
                  <option value="SI">ACTIVO (SI)</option>
                  <option value="NO">INACTIVO (NO)</option>
                </select>
              </div>
            </div>
          </template>

          <!-- ACTIVIDADES -->
          <template v-else-if="entidad === 'actividades'">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Nombre de la Actividad *</label>
                <input v-model="form.nombre_actividad" type="text" required placeholder="Ej: MANTENIMIENTO CORRECTIVO CLIENTE" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Tipo Entidad *</label>
                <select v-model="form.tipo_entidad" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none">
                  <option value="CLIENTE">CLIENTE</option>
                  <option value="ESCUELA">ESCUELA</option>
                  <option value="INFRAESTRUCTURA">INFRAESTRUCTURA</option>
                  <option value="INTERNO">INTERNO (0 pts)</option>
                </select>
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Puntos Baremo *</label>
                <input v-model.number="form.valor" type="number" step="0.1" min="0" required class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Horas estimadas</label>
                <input v-model.number="form.horas" type="number" step="0.5" min="0" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Estado</label>
                <select v-model="form.activo" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none">
                  <option value="SI">ACTIVO (SI)</option>
                  <option value="NO">INACTIVO (NO)</option>
                </select>
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Descripción</label>
                <textarea v-model="form.descripcion" rows="2" placeholder="Alcance técnico de la actividad..." class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none"></textarea>
              </div>
            </div>
          </template>

          <!-- USUARIOS -->
          <template v-else-if="entidad === 'usuarios'">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Correo electrónico *</label>
                <input
                  v-model="form.email"
                  type="email"
                  required
                  :disabled="esEdicion"
                  placeholder="usuario@ocatics.com"
                  class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none disabled:opacity-70"
                />
              </div>
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Nombre completo *</label>
                <input v-model="form.nombre" type="text" required placeholder="Nombre y apellido" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Rol RBAC *</label>
                <select v-model="form.rol" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none">
                  <option v-for="r in ROLES_RBAC" :key="r" :value="r">{{ r }}</option>
                </select>
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Cédula</label>
                <input v-model="form.cedula" type="text" placeholder="Documento (opcional)" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">
                  {{ esEdicion ? 'Nuevo PIN (opcional al editar)' : 'PIN inicial (opcional)' }}
                </label>
                <input
                  v-model="form.nuevoPin"
                  type="password"
                  autocomplete="new-password"
                  :placeholder="esEdicion ? 'Dejar vacío para conservar el actual' : 'PIN de acceso'"
                  class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none"
                />
                <span class="text-[10px] text-slate-400 block mt-0.5">El PIN actual nunca se muestra ni se sobrescribe si este campo queda vacío.</span>
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Estado</label>
                <select v-model="form.activo" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none">
                  <option value="SI">ACTIVO (SI)</option>
                  <option value="NO">INACTIVO (NO)</option>
                </select>
              </div>
            </div>
          </template>

          <!-- FALLBACK (Materiales / Técnicos locales) -->
          <template v-else>
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div class="sm:col-span-2">
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Nombre *</label>
                <input v-model="form.nombre" type="text" required class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Zona / Municipio</label>
                <input v-model="form.municipio" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
              <div>
                <label class="block text-[10px] font-bold uppercase text-slate-500 mb-1">Atributo / Detalle</label>
                <input v-model="form.atributo" type="text" class="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-sky-600 outline-none" />
              </div>
            </div>
          </template>

          <datalist id="nodos-canonicos-datalist">
            <option v-for="n in nodosDisponibles" :key="n" :value="n" />
          </datalist>

          <div v-if="errorMsg" class="px-3 py-2 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-[11px]">
            {{ errorMsg }}
          </div>

          <div class="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <button
              type="button"
              :disabled="guardando"
              @click="$emit('close')"
              class="px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-600 font-semibold cursor-pointer"
            >
              Cancelar
            </button>
            <button
              type="submit"
              :disabled="guardando"
              class="px-4 py-2 rounded-xl bg-[#0B132B] hover:bg-[#1B284F] disabled:opacity-50 text-white font-bold cursor-pointer"
            >
              {{ guardando ? 'Guardando...' : (esEdicion ? 'Guardar Cambios' : 'Crear Registro') }}
            </button>
          </div>
        </form>
      </div>
    </div>
  </Teleport>
</template>

<script setup lang="ts">
import { ref, computed, watch } from 'vue'

export type EntidadModalTipo = 'escuelas' | 'infraestructura' | 'actividades' | 'usuarios' | 'materiales' | 'tecnicos'

const ROLES_RBAC = [
  'ADMIN',
  'JEFE_SOPORTE',
  'JEFE_NOC',
  'PROGRAMACION',
  'SOPORTE',
  'NOC',
  'TECNICO',
  'BODEGA'
] as const

const props = defineProps<{
  visible: boolean
  entidad: EntidadModalTipo
  tituloEntidad: string
  itemEditar: Record<string, any> | null
  nodosDisponibles: string[]
  guardando?: boolean
  errorExterno?: string
}>()

const emit = defineEmits<{
  (e: 'close'): void
  (e: 'submit', payload: Record<string, any>, id?: string): void
}>()

const errorLocal = ref('')
const errorMsg = computed(() => errorLocal.value || props.errorExterno || '')
const esEdicion = computed(() => !!props.itemEditar)

const idRegistro = computed(() => {
  const it = props.itemEditar
  if (!it) return ''
  return String(it.escuela_id || it.infra_id || it.actividad_id || it.email || it.id || it.codigo || '')
})

const form = ref<Record<string, any>>({})

function inicializarForm() {
  errorLocal.value = ''
  const it = props.itemEditar || {}
  const activoStr = it.activo === false || String(it.activo || 'SI').toUpperCase() === 'NO' ? 'NO' : 'SI'

  if (props.entidad === 'escuelas') {
    form.value = {
      codigo_dane: String(it.codigo_dane || ''),
      establecimiento: String(it.establecimiento || it.nombre || ''),
      sede: String(it.sede || ''),
      municipio: String(it.municipio || (esEdicion.value ? '' : 'BARBOSA')),
      zona: String(it.zona || it.municipio || ''),
      tecnologia: String(it.tecnologia || 'STARLINK').toUpperCase(),
      nodo: String(it.nodo || ''),
      telefono: String(it.telefono || ''),
      contacto_docente: String(it.contacto_docente || ''),
      activo: activoStr
    }
  } else if (props.entidad === 'infraestructura') {
    form.value = {
      nombre: String(it.nombre || ''),
      municipio: String(it.municipio || (esEdicion.value ? '' : 'BARBOSA')),
      zona: String(it.zona || it.municipio || ''),
      infraestructura: String(it.infraestructura || 'TORRE'),
      depende_de: String(it.depende_de || ''),
      tipo_sistema_energia: String(it.tipo_sistema_energia || ''),
      altura: String(it.altura || ''),
      activo: activoStr
    }
  } else if (props.entidad === 'actividades') {
    form.value = {
      nombre_actividad: String(it.nombre_actividad || it.nombre || ''),
      descripcion: String(it.descripcion || ''),
      valor: Number(it.valor ?? 0.5),
      horas: Number(it.horas ?? 2),
      tipo_entidad: String(it.tipo_entidad || 'CLIENTE').toUpperCase(),
      activo: activoStr
    }
  } else if (props.entidad === 'usuarios') {
    form.value = {
      email: String(it.email || ''),
      nombre: String(it.nombre || ''),
      rol: String(it.rol || 'SOPORTE').toUpperCase(),
      cedula: String(it.cedula || ''),
      nuevoPin: '', // Nunca prellenar hash ni PIN actual
      activo: activoStr
    }
  } else {
    form.value = {
      nombre: String(it.nombre || ''),
      municipio: String(it.municipio || ''),
      atributo: String(it.atributo || ''),
      activo: activoStr
    }
  }
}

watch(
  () => [props.visible, props.entidad, props.itemEditar] as const,
  ([vis]) => {
    if (vis) inicializarForm()
  },
  { immediate: true }
)

function enviar() {
  if (props.guardando) return
  errorLocal.value = ''

  if (props.entidad === 'escuelas') {
    if (!String(form.value.establecimiento || '').trim()) {
      errorLocal.value = 'El nombre del establecimiento es obligatorio.'
      return
    }
    if (!String(form.value.municipio || '').trim()) {
      errorLocal.value = 'El municipio es obligatorio.'
      return
    }
    const base = props.itemEditar ? { ...props.itemEditar } : {}
    const payload: Record<string, any> = {
      ...base,
      codigo_dane: String(form.value.codigo_dane || '').trim(),
      establecimiento: String(form.value.establecimiento || '').trim(),
      sede: String(form.value.sede || '').trim(),
      municipio: String(form.value.municipio || '').trim(),
      zona: String(form.value.zona || form.value.municipio || '').trim(),
      tecnologia: String(form.value.tecnologia || 'STARLINK').trim().toUpperCase(),
      nodo: String(form.value.nodo || '').trim(),
      telefono: String(form.value.telefono || '').trim(),
      contacto_docente: String(form.value.contacto_docente || '').trim(),
      activo: form.value.activo === 'NO' ? 'NO' : 'SI'
    }
    emit('submit', payload, esEdicion.value ? idRegistro.value : undefined)
    return
  }

  if (props.entidad === 'infraestructura') {
    if (!String(form.value.nombre || '').trim()) {
      errorLocal.value = 'El nombre del nodo / torre es obligatorio.'
      return
    }
    const base = props.itemEditar ? { ...props.itemEditar } : {}
    const payload: Record<string, any> = {
      ...base,
      nombre: String(form.value.nombre || '').trim(),
      municipio: String(form.value.municipio || '').trim(),
      zona: String(form.value.zona || form.value.municipio || '').trim(),
      infraestructura: String(form.value.infraestructura || 'TORRE').trim(),
      depende_de: String(form.value.depende_de || '').trim(),
      tipo_sistema_energia: String(form.value.tipo_sistema_energia || '').trim(),
      altura: String(form.value.altura || '').trim(),
      activo: form.value.activo === 'NO' ? 'NO' : 'SI'
    }
    emit('submit', payload, esEdicion.value ? idRegistro.value : undefined)
    return
  }

  if (props.entidad === 'actividades') {
    if (!String(form.value.nombre_actividad || '').trim()) {
      errorLocal.value = 'El nombre de la actividad es obligatorio.'
      return
    }
    const valorNum = Number(form.value.valor)
    if (!Number.isFinite(valorNum) || valorNum < 0) {
      errorLocal.value = 'Los puntos baremo deben ser un número mayor o igual a 0.'
      return
    }
    const base = props.itemEditar ? { ...props.itemEditar } : {}
    const payload: Record<string, any> = {
      ...base,
      nombre_actividad: String(form.value.nombre_actividad || '').trim(),
      descripcion: String(form.value.descripcion || '').trim(),
      valor: valorNum,
      horas: Number.isFinite(Number(form.value.horas)) ? Number(form.value.horas) : 0,
      tipo_entidad: String(form.value.tipo_entidad || 'CLIENTE').toUpperCase(),
      activo: form.value.activo === 'NO' ? 'NO' : 'SI'
    }
    emit('submit', payload, esEdicion.value ? idRegistro.value : undefined)
    return
  }

  if (props.entidad === 'usuarios') {
    const email = String(form.value.email || '').trim().toLowerCase()
    if (!email || !email.includes('@')) {
      errorLocal.value = 'Ingresa un correo electrónico válido.'
      return
    }
    if (!String(form.value.nombre || '').trim()) {
      errorLocal.value = 'El nombre completo del usuario es obligatorio.'
      return
    }
    const base = props.itemEditar ? { ...props.itemEditar } : {}
    delete base.pin
    const payload: Record<string, any> = {
      ...base,
      email,
      nombre: String(form.value.nombre || '').trim(),
      rol: String(form.value.rol || 'SOPORTE').toUpperCase(),
      cedula: String(form.value.cedula || '').trim(),
      activo: form.value.activo === 'NO' ? 'NO' : 'SI'
    }
    const pinTrim = String(form.value.nuevoPin || '').trim()
    if (pinTrim) {
      payload.pin = pinTrim
    }
    emit('submit', payload, esEdicion.value ? email : undefined)
    return
  }

  if (!String(form.value.nombre || '').trim()) {
    errorLocal.value = 'El nombre es obligatorio.'
    return
  }
  emit('submit', { ...form.value, nombre: String(form.value.nombre).trim() }, esEdicion.value ? idRegistro.value : undefined)
}
</script>
