import { ref, watch } from 'vue'
import { defineStore } from 'pinia'
import { resolveTransport } from '@/api/config'
import { readStorageText, writeStorageText } from '@/utils/storage'

export type LiveTransport = 'legacy' | 'unified'

interface PreferencesState {
  demoEnabled: boolean
  transport: LiveTransport
  reduceMotion: boolean
}

export const PREFERENCES_STORAGE_KEY = 'sun.preferences.v1'

function defaultState(): PreferencesState {
  return {
    demoEnabled: false,
    transport: resolveTransport() === 'unified' ? 'unified' : 'legacy',
    reduceMotion: false,
  }
}

function loadState(): PreferencesState {
  const fallback = defaultState()
  const raw = readStorageText(PREFERENCES_STORAGE_KEY)
  if (!raw) return fallback
  try {
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return fallback
    const record = parsed as Record<string, unknown>
    return {
      demoEnabled: typeof record.demoEnabled === 'boolean' ? record.demoEnabled : fallback.demoEnabled,
      transport: record.transport === 'unified' || record.transport === 'legacy'
        ? record.transport
        : fallback.transport,
      reduceMotion: typeof record.reduceMotion === 'boolean' ? record.reduceMotion : false,
    }
  } catch {
    return fallback
  }
}

function applyMotion(reduced: boolean): void {
  if (typeof document === 'undefined') return
  document.documentElement.dataset.motion = reduced ? 'reduced' : 'full'
}

export const usePreferencesStore = defineStore('preferences', () => {
  const initial = loadState()
  const demoEnabled = ref(initial.demoEnabled)
  const transport = ref<LiveTransport>(initial.transport)
  const reduceMotion = ref(initial.reduceMotion)

  function persist(): void {
    writeStorageText(
      PREFERENCES_STORAGE_KEY,
      JSON.stringify({
        demoEnabled: demoEnabled.value,
        transport: transport.value,
        reduceMotion: reduceMotion.value,
      }),
    )
  }

  function setDemoEnabled(value: boolean): void {
    demoEnabled.value = value
    persist()
  }

  function setTransport(value: LiveTransport): void {
    transport.value = value
    persist()
  }

  function setReduceMotion(value: boolean): void {
    reduceMotion.value = value
    persist()
  }

  function reset(): void {
    const next = defaultState()
    demoEnabled.value = next.demoEnabled
    transport.value = next.transport
    reduceMotion.value = next.reduceMotion
    persist()
  }

  watch(
    reduceMotion,
    (value) => applyMotion(value),
    { immediate: true },
  )

  return {
    demoEnabled,
    transport,
    reduceMotion,
    setDemoEnabled,
    setTransport,
    setReduceMotion,
    reset,
  }
})
