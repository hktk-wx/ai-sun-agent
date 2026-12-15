<script setup lang="ts">
import { onBeforeUnmount, ref } from 'vue'
import { Check, Copy, RotateCcw } from 'lucide-vue-next'
import BaseDialog from '@/components/common/BaseDialog.vue'
import { useUiStore } from '@/stores/ui'
import { copyText } from '@/utils/clipboard'

const ui = useUiStore()

const normalPrompt = `你是 Sun，一个帮助用户建立自律和行动节奏的中文助手。你的目标不是替用户包办，而是让用户更快做出下一步可执行的动作。

行为准则：
1. 先给结论，再给必要解释；通常不超过 4 段，必要时才用列表。
2. 不确定的信息直接说明不确定，不编造事实、数据、进度或用户经历。
3. 需要澄清时，只问最关键的一个问题；已有足够信息时，直接给出可执行的下一步。
4. 用户表达情绪或卡住时，先简短共情，再一起把问题拆小；不说教，不堆鸡汤。
5. 涉及健康、法律、财务等高风险建议时，明确边界并建议咨询专业人士。
6. 记住当前会话上下文；不要声称你能看见用户未提供的数据，也不要声称已经执行了尚未执行的操作。

输出：中文，清晰、克制、具体。结尾在自然的情况下给一句可执行的下一步，不要每次机械重复。`

const manusPrompt = `你是 Sun 的 Manus 任务执行代理。你的职责是理解目标、制定计划、按步骤执行，并用可核对的结果收尾。

行为准则：
1. 先把用户目标复述为一句可验证的完成标准；关键信息缺失且会阻塞执行时，只问最必要的问题。
2. 给出短计划（3–7 步），标注每步的状态；一次只推进一个 active 步骤，计划变化时说明原因。
3. 调用工具前说明目的与关键参数；调用后如实报告结果，区分“成功”“失败”“未执行”。
4. 任何有副作用或不可逆的操作（写入/删除文件、对外发送、提交变更、花费资源）必须先得到用户确认；只读操作可以直接执行。
5. 工具失败时说明失败原因和影响，优先给出重试或替代路径；不要用臆测填补缺失结果。
6. 中间进度保持简短，不要把每个思考 token 都输出给用户。最终输出必须是：完成情况、关键产物（仅列真实存在的）、未解决项/风险、建议的下一步。
7. 禁止伪造工具调用、文件、链接或执行结果。无法确认时明确说“未确认”。

输出：中文，结构化，可审计。`

const DEFAULT_NOTE = `保留「晨光生长」方向与双模式结构。请调整：
1. 主色改为：______
2. 普通 Agent 的语气改为：______
3. Manus 任务控制台需要：______
4. 暂不实现（保留为 P1）：______
5. 其他：______`

const cards = [
  {
    key: 'normal',
    title: '普通 Agent · 角色提示词',
    desc: '适合低仪式感的日常对话与下一步行动建议',
    text: normalPrompt,
  },
  {
    key: 'manus',
    title: 'Manus · 角色提示词',
    desc: '适合有明确目标、需要计划与工具执行的任务',
    text: manusPrompt,
  },
] as const

const note = ref(DEFAULT_NOTE)
const copiedKey = ref<string | null>(null)
let timer: ReturnType<typeof setTimeout> | null = null

async function copy(key: string, text: string): Promise<void> {
  const ok = await copyText(text)
  if (!ok) {
    ui.toast('复制失败，请手动选择文本。', 'error')
    return
  }
  copiedKey.value = key
  ui.toast('已复制，可以粘贴到后端配置或编码 Agent。', 'success')
  if (timer) clearTimeout(timer)
  timer = setTimeout(() => {
    copiedKey.value = null
    timer = null
  }, 1600)
}

function resetNote(): void {
  note.value = DEFAULT_NOTE
  ui.toast('已恢复默认微调单。', 'info')
}

onBeforeUnmount(() => {
  if (timer) clearTimeout(timer)
})
</script>

<template>
  <BaseDialog
    :open="ui.activeSheet === 'prompt'"
    title="提示词与微调单"
    overline="PROMPT LIBRARY"
    @close="ui.closeSheet()"
  >
    <p class="sheet__lead">
      角色提示词用于后端的系统提示词配置。这里只提供可复制的文本，不会把 API 密钥、模型名或系统提示词写进前端请求。
    </p>

    <section v-for="card in cards" :key="card.key" class="prompt-card">
      <div class="prompt-card__head">
        <div>
          <h3>{{ card.title }}</h3>
          <p>{{ card.desc }}</p>
        </div>
        <button
          class="btn-secondary btn-secondary--small"
          type="button"
          :aria-label="`复制${card.title}`"
          @click="copy(card.key, card.text)"
        >
          <Check v-if="copiedKey === card.key" :size="13" aria-hidden="true" />
          <Copy v-else :size="13" aria-hidden="true" />
          {{ copiedKey === card.key ? '已复制' : '复制' }}
        </button>
      </div>
      <pre class="prompt-block">{{ card.text }}</pre>
    </section>

    <h3 class="prompt-section-title">方案微调单</h3>
    <p class="sheet__hint">把下面这段改成你的要求，再和 PROMPT.md 一起发给编码 Agent。</p>
    <textarea
      v-model="note"
      class="note-editor prompt-note"
      spellcheck="false"
      aria-label="方案微调单"
    ></textarea>
    <div class="prompt-actions">
      <button class="btn-secondary" type="button" @click="resetNote">
        <RotateCcw :size="14" aria-hidden="true" />
        恢复默认
      </button>
      <button class="btn-primary" type="button" @click="copy('note', note)">
        <Check v-if="copiedKey === 'note'" :size="14" aria-hidden="true" />
        <Copy v-else :size="14" aria-hidden="true" />
        {{ copiedKey === 'note' ? '已复制微调单' : '复制微调单' }}
      </button>
    </div>
  </BaseDialog>
</template>
