import { nextTick, onBeforeUnmount, onMounted, watch } from 'vue'
import type { Ref } from 'vue'

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled]):not([type="hidden"])',
  'textarea:not([disabled])',
  'select:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',')

/**
 * 用于移动端抽屉：激活时把焦点移入容器、Tab 循环、关闭后归还焦点。
 * 桌面常驻栏不启用，避免抢占用户当前焦点。
 */
export function useFocusTrap(container: Ref<HTMLElement | null>, active: () => boolean): void {
  let previousFocus: HTMLElement | null = null

  function focusables(): HTMLElement[] {
    if (!container.value) return []
    return Array.from(container.value.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
      (element) => element.getClientRects().length > 0 && element.getAttribute('aria-hidden') !== 'true',
    )
  }

  function onKeydown(event: KeyboardEvent): void {
    if (event.key !== 'Tab' || !active()) return
    const items = focusables()
    if (items.length === 0) {
      event.preventDefault()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    if (!first || !last) return
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault()
      last.focus()
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault()
      first.focus()
    }
  }

  watch(active, async (isActive) => {
    if (typeof document === 'undefined') return
    if (isActive) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      await nextTick()
      const items = focusables()
      ;(items[0] ?? container.value)?.focus()
    } else if (previousFocus && document.contains(previousFocus)) {
      previousFocus.focus()
      previousFocus = null
    }
  })

  onMounted(() => document.addEventListener('keydown', onKeydown))
  onBeforeUnmount(() => {
    document.removeEventListener('keydown', onKeydown)
    if (previousFocus && document.contains(previousFocus)) previousFocus.focus()
  })
}
