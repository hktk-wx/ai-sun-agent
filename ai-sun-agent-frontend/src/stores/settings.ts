import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { load, save } from '@/utils/storage'

interface SettingsState {
  apiBase: string
  model: string
  demoMode: boolean
}

export const useSettingsStore = defineStore('settings', () => {
  const initial = load<SettingsState>('settings', {
    apiBase: import.meta.env.VITE_API_BASE || '/api',
    model: 'qwen-plus',
    demoMode: false,
  })

  const apiBase = ref(initial.apiBase || '/api')
  const model = ref(initial.model || 'qwen-plus')
  const demoMode = ref(!!initial.demoMode)

  watch([apiBase, model, demoMode], () => {
    save('settings', { apiBase: apiBase.value, model: model.value, demoMode: demoMode.value })
  })

  return { apiBase, model, demoMode }
})
