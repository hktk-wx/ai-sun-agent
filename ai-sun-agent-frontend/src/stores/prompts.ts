import { defineStore } from 'pinia'
import { ref, watch } from 'vue'
import { DEFAULT_PROMPTS, type PromptDef } from '@/config/prompts'
import { clone, load, save } from '@/utils/storage'

export const usePromptsStore = defineStore('prompts', () => {
  const prompts = ref<Record<string, PromptDef>>(load('prompts', clone(DEFAULT_PROMPTS)))

  // 合并默认值，保证新增提示词不缺失
  for (const key of Object.keys(DEFAULT_PROMPTS)) {
    if (!prompts.value[key]) prompts.value[key] = clone(DEFAULT_PROMPTS[key])
  }

  function reset(id: string): void {
    if (DEFAULT_PROMPTS[id]) prompts.value[id] = clone(DEFAULT_PROMPTS[id])
  }

  function resetAll(): void {
    prompts.value = clone(DEFAULT_PROMPTS)
  }

  watch(prompts, () => save('prompts', prompts.value), { deep: true })

  return { prompts, reset, resetAll }
})
