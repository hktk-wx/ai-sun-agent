import { ref } from 'vue'
import { defineStore } from 'pinia'
import { createId } from '@/utils/id'

export type SheetKind = 'prompt' | 'preferences'
export type ToastTone = 'info' | 'success' | 'error'

export interface ToastItem {
  id: string
  message: string
  tone: ToastTone
}

export interface ConfirmOptions {
  title: string
  message: string
  confirmLabel?: string
  cancelLabel?: string
  danger?: boolean
}

interface ConfirmState extends Required<ConfirmOptions> {
  resolve: (confirmed: boolean) => void
}

const toastTimers = new Map<string, ReturnType<typeof setTimeout>>()

export const useUiStore = defineStore('ui', () => {
  const sidebarOpen = ref(false)
  const missionOpen = ref(false)
  const activeSheet = ref<SheetKind | null>(null)
  const toasts = ref<ToastItem[]>([])
  const confirmState = ref<ConfirmState | null>(null)

  function setSidebar(open: boolean): void {
    sidebarOpen.value = open
  }

  function setMissionOpen(open: boolean): void {
    missionOpen.value = open
  }

  function toggleMission(): void {
    missionOpen.value = !missionOpen.value
  }

  function openSheet(kind: SheetKind): void {
    activeSheet.value = kind
  }

  function closeSheet(): void {
    activeSheet.value = null
  }

  function removeToast(id: string): void {
    const timer = toastTimers.get(id)
    if (timer) clearTimeout(timer)
    toastTimers.delete(id)
    toasts.value = toasts.value.filter((item) => item.id !== id)
  }

  function toast(message: string, tone: ToastTone = 'info'): void {
    const id = createId('toast')
    toasts.value = [...toasts.value.slice(-2), { id, message, tone }]
    const timer = setTimeout(() => removeToast(id), 3200)
    toastTimers.set(id, timer)
  }

  function askConfirm(options: ConfirmOptions): Promise<boolean> {
    confirmState.value?.resolve(false)
    return new Promise<boolean>((resolve) => {
      confirmState.value = {
        title: options.title,
        message: options.message,
        confirmLabel: options.confirmLabel ?? '确认',
        cancelLabel: options.cancelLabel ?? '取消',
        danger: options.danger ?? false,
        resolve,
      }
    })
  }

  function settleConfirm(confirmed: boolean): void {
    const state = confirmState.value
    if (!state) return
    confirmState.value = null
    state.resolve(confirmed)
  }

  return {
    sidebarOpen,
    missionOpen,
    activeSheet,
    toasts,
    confirmState,
    setSidebar,
    setMissionOpen,
    toggleMission,
    openSheet,
    closeSheet,
    toast,
    removeToast,
    askConfirm,
    settleConfirm,
  }
})
