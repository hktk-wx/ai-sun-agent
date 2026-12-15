import { onBeforeUnmount, onMounted, ref } from 'vue'
import type { Ref } from 'vue'

/** 响应式媒体查询；matchMedia 不可用时安全回退为 false。 */
export function useMediaQuery(query: string): Ref<boolean> {
  const matches = ref(false)
  let mql: MediaQueryList | null = null

  function update(): void {
    matches.value = mql?.matches ?? false
  }

  onMounted(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return
    mql = window.matchMedia(query)
    update()
    if (typeof mql.addEventListener === 'function') mql.addEventListener('change', update)
    else mql.addListener(update)
  })

  onBeforeUnmount(() => {
    if (!mql) return
    if (typeof mql.removeEventListener === 'function') mql.removeEventListener('change', update)
    else mql.removeListener(update)
    mql = null
  })

  return matches
}
