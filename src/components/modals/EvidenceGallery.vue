<template>
  <div class="space-y-2">
    <div
      v-if="items.length === 0"
      class="px-3 py-3 rounded-xl border border-dashed border-slate-200 bg-slate-50/70 text-[11px] text-slate-400 font-mono text-center"
    >
      {{ emptyText }}
    </div>

    <div v-else class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
      <div
        v-for="(item, idx) in items"
        :key="item.url"
        class="group relative rounded-xl border border-slate-200 bg-white overflow-hidden shadow-2xs hover:border-sky-300 transition-all"
      >
        <button
          v-if="item.tipo === 'imagen'"
          type="button"
          @click="abrirLightbox(idx)"
          class="w-full h-24 block relative cursor-pointer bg-slate-100 focus:outline-none"
          :title="`Ampliar ${item.nombre}`"
        >
          <img
            :src="item.url"
            :alt="item.nombre"
            loading="lazy"
            class="w-full h-full object-cover group-hover:scale-105 transition-transform"
          />
          <span
            class="absolute inset-x-0 bottom-0 bg-slate-900/65 text-white text-[9px] font-mono px-1.5 py-0.5 truncate text-left"
          >
            {{ item.nombre }}
          </span>
        </button>

        <a
          v-else
          :href="item.url"
          target="_blank"
          rel="noopener noreferrer"
          class="w-full h-24 p-2.5 flex flex-col items-center justify-center gap-1.5 bg-rose-50/60 hover:bg-rose-50 text-rose-700 transition-colors"
          :title="`Abrir PDF: ${item.nombre}`"
        >
          <FileText class="w-7 h-7 text-rose-600 shrink-0" />
          <span class="text-[10px] font-mono font-bold truncate max-w-full px-1">{{ item.nombre }}</span>
          <span class="text-[9px] font-mono text-rose-600 underline">Abrir PDF ↗</span>
        </a>
      </div>
    </div>

    <!-- Lightbox modal para imágenes -->
    <Teleport to="body">
      <div
        v-if="lightboxActual"
        class="fixed inset-0 z-[9850] bg-slate-950/85 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
        @click.self="cerrarLightbox"
      >
        <div class="relative max-w-4xl w-full bg-slate-900 rounded-2xl border border-slate-700 shadow-2xl overflow-hidden flex flex-col max-h-[92vh]">
          <div class="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex items-center justify-between gap-2 text-xs font-mono">
            <span class="text-slate-200 truncate font-bold">{{ lightboxActual.nombre }}</span>
            <div class="flex items-center gap-2 shrink-0">
              <a
                :href="lightboxActual.url"
                target="_blank"
                rel="noopener noreferrer"
                class="px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-sky-300 text-[11px] font-semibold"
              >
                Abrir ↗
              </a>
              <button
                type="button"
                @click="cerrarLightbox"
                class="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center cursor-pointer"
                aria-label="Cerrar visor"
              >
                ✕
              </button>
            </div>
          </div>

          <div class="flex-1 overflow-auto flex items-center justify-center bg-black/40 p-3 min-h-[260px]">
            <img
              :src="lightboxActual.url"
              :alt="lightboxActual.nombre"
              class="max-w-full max-h-[75vh] object-contain rounded-lg"
            />
          </div>

          <div
            v-if="imagenesSolo.length > 1"
            class="px-4 py-2 bg-slate-900 border-t border-slate-800 flex items-center justify-between text-xs font-mono text-slate-300"
          >
            <button
              type="button"
              @click="navegarLightbox(-1)"
              class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
            >
              ← Anterior
            </button>
            <span>{{ indiceImagenActual + 1 }} / {{ imagenesSolo.length }}</span>
            <button
              type="button"
              @click="navegarLightbox(1)"
              class="px-3 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 cursor-pointer"
            >
              Siguiente →
            </button>
          </div>
        </div>
      </div>
    </Teleport>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onBeforeUnmount } from 'vue'
import { FileText } from 'lucide-vue-next'
import { extraerListaEvidencias, type EvidenciaItem } from '@/utils/eventDisplay'

const props = withDefaults(
  defineProps<{
    evidencias: unknown
    emptyText?: string
  }>(),
  {
    emptyText: 'Sin evidencias adjuntas.'
  }
)

const items = computed<EvidenciaItem[]>(() => extraerListaEvidencias(props.evidencias))
const imagenesSolo = computed<EvidenciaItem[]>(() => items.value.filter(i => i.tipo === 'imagen'))
const indiceImagenActual = ref<number>(-1)

const lightboxActual = computed<EvidenciaItem | null>(() => {
  if (indiceImagenActual.value < 0) return null
  return imagenesSolo.value[indiceImagenActual.value] || null
})

function abrirLightbox(idxItem: number) {
  const item = items.value[idxItem]
  if (!item || item.tipo !== 'imagen') return
  const pos = imagenesSolo.value.findIndex(img => img.url === item.url)
  indiceImagenActual.value = pos >= 0 ? pos : 0
}

function cerrarLightbox() {
  indiceImagenActual.value = -1
}

function navegarLightbox(delta: number) {
  const total = imagenesSolo.value.length
  if (total <= 1 || indiceImagenActual.value < 0) return
  indiceImagenActual.value = (indiceImagenActual.value + delta + total) % total
}

function onKeydown(ev: KeyboardEvent) {
  if (indiceImagenActual.value < 0) return
  if (ev.key === 'Escape') {
    cerrarLightbox()
  } else if (ev.key === 'ArrowRight') {
    navegarLightbox(1)
  } else if (ev.key === 'ArrowLeft') {
    navegarLightbox(-1)
  }
}

onMounted(() => {
  window.addEventListener('keydown', onKeydown)
})

onBeforeUnmount(() => {
  window.removeEventListener('keydown', onKeydown)
})
</script>
