import { computed, ref } from 'vue'

export const activeRequests = ref(0)

export const isLoadingNetwork = computed(() => activeRequests.value > 0)

export function incRequest(): void {
  activeRequests.value += 1
}

export function decRequest(): void {
  activeRequests.value = Math.max(0, activeRequests.value - 1)
}
