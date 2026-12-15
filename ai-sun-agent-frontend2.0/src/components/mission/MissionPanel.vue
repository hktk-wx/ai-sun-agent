<script setup lang="ts">
import { computed, ref } from 'vue'
import {
  Check,
  CircleAlert,
  Download,
  LoaderCircle,
  Sparkles,
  X,
} from 'lucide-vue-next'
import Meteors from '@/components/aceternity/Meteors.vue'
import { useChatStore } from '@/stores/chat'
import { useUiStore } from '@/stores/ui'
import { useFocusTrap } from '@/composables/useFocusTrap'
import { useMediaQuery } from '@/composables/useMediaQuery'
import type { PlanItem, ToolCall } from '@/types/chat'
import {
  formatBytes,
  formatDuration,
  planStatusLabel,
  runStatusLabel,
  toolRiskLabel,
  toolStatusLabel,
} from '@/utils/labels'

const chat = useChatStore()
const ui = useUiStore()
const panel = ref<HTMLElement | null>(null)
const isNarrow = useMediaQuery('(max-width: 1180px)')
const modal = computed(() => isNarrow.value && ui.missionOpen)

useFocusTrap(panel, () => modal.value)

const mission = computed(() => {
  const messages = chat.activeSession?.messages ?? []
  for (let index = messages.length - 1; index >= 0; index -= 1) {
    const item = messages[index]
    if (item?.role === 'assistant' && item.mission) return item.mission
  }
  return null
})

const available = computed(() => chat.mode === 'manus' && ui.missionOpen)
const isRunning = computed(
  () => mission.value?.status === 'connecting' || mission.value?.status === 'streaming',
)
const plan = computed(() => mission.value?.plan ?? [])
const doneCount = computed(
  () => plan.value.filter((item) => item.status === 'done' || item.status === 'skipped').length,
)
const percent = computed(() => {
  if (plan.value.length === 0) return 0
  if (mission.value?.status === 'completed') return 100
  return Math.round((doneCount.value / plan.value.length) * 100)
})
const currentOrdinal = computed(() => {
  if (plan.value.length === 0) return 0
  const running = plan.value.findIndex((item) => item.status === 'running')
  if (running >= 0) return running + 1
  return Math.min(doneCount.value + 1, plan.value.length)
})
const latestTool = computed<ToolCall | null>(() => {
  const tools = mission.value?.tools ?? []
  return tools.length > 0 ? tools[tools.length - 1] ?? null : null
})
const toolArguments = computed(() => {
  const value = latestTool.value?.arguments
  if (value === undefined) return '—'
  try {
    const text = JSON.stringify(value)
    return text.length > 170 ? `${text.slice(0, 170)}…` : text
  } catch {
    return '（参数无法序列化）'
  }
})
const overallLabel = computed(() => {
  const current = mission.value
  if (!current) return ''
  if (current.status === 'completed') return `已完成 · ${doneCount.value} / ${plan.value.length} 步`
  if (plan.value.length > 0) {
    return `${runStatusLabel(current.status)} · 第 ${currentOrdinal.value} / ${plan.value.length} 步`
  }
  return runStatusLabel(current.status)
})

function stepMarker(status: PlanItem['status']): 'done' | 'running' | 'failed' | 'pending' {
  if (status === 'done' || status === 'skipped') return 'done'
  if (status === 'running') return 'running'
  if (status === 'failed') return 'failed'
  return 'pending'
}

function stepClass(status: PlanItem['status']): string {
  const marker = stepMarker(status)
  return marker === 'pending' ? '' : `is-${marker === 'done' ? 'done' : marker === 'running' ? 'doing' : 'failed'}`
}

function toolsForStep(step: PlanItem): ToolCall[] {
  return (mission.value?.tools ?? []).filter((tool) => tool.stepId === step.id)
}

function safeDownloadUrl(url: string | undefined): string | undefined {
  if (!url) return undefined
  try {
    const resolved = new URL(url, window.location.origin)
    return resolved.protocol === 'http:' || resolved.protocol === 'https:' ? resolved.href : undefined
  } catch {
    return undefined
  }
}
</script>

<template>
  <aside
    id="missionPanel"
    ref="panel"
    class="mission"
    aria-label="Manus 任务控制台"
    :inert="!available ? true : undefined"
    :aria-hidden="!available ? 'true' : undefined"
  >
    <div class="mission__scroll">
      <div class="mission__head">
        <Meteors v-if="isRunning && mission" class="mission__meteors" />
        <div>
          <span class="overline">MANUS · MISSION CONTROL</span>
          <h2>任务控制台</h2>
        </div>
        <button
          class="icon-btn"
          type="button"
          aria-label="收起任务控制台"
          data-tip="收起"
          @click="ui.setMissionOpen(false)"
        >
          <X :size="18" aria-hidden="true" />
        </button>
      </div>

      <template v-if="mission">
        <div class="mission-card">
          <div class="mission-status">
            <span v-if="isRunning" class="live-dot" aria-hidden="true"></span>
            <span
              v-else
              class="status-dot"
              :class="`status-dot--${mission.status}`"
              aria-hidden="true"
            ></span>
            {{ overallLabel }}
          </div>
          <div class="mission-task-title">{{ mission.goal }}</div>
          <p class="mission-task-desc">
            {{
              mission.structured
                ? '计划、工具调用与产物来自结构化事件，以下只展示服务端真实返回的内容。'
                : '当前通道只返回文本步骤，不推断执行计划与工具调用；步骤文本中明确写出的生成文件会列出供打开。'
            }}
          </p>
          <template v-if="plan.length > 0">
            <div
              class="progress"
              role="progressbar"
              aria-label="任务进度"
              aria-valuemin="0"
              aria-valuemax="100"
              :aria-valuenow="percent"
            >
              <span :style="{ width: `${percent}%` }"></span>
            </div>
            <div class="progress__meta">
              <span>{{ doneCount }} / {{ plan.length }} 步已完成</span>
              <span>{{ percent }}%</span>
            </div>
          </template>
          <p v-if="mission.error" class="mission-error" role="alert">
            <CircleAlert :size="14" aria-hidden="true" />
            {{ mission.error }}
          </p>
        </div>

        <section v-if="plan.length > 0" class="mission-section" aria-labelledby="timelineLabel">
          <h3 id="timelineLabel" class="section-label">执行计划</h3>
          <div class="timeline">
            <span class="timeline__beam" aria-hidden="true"></span>
            <div v-for="step in plan" :key="step.id" class="step" :class="stepClass(step.status)">
              <span class="step__marker">
                <Check v-if="stepMarker(step.status) === 'done'" :size="12" aria-hidden="true" />
                <LoaderCircle
                  v-else-if="stepMarker(step.status) === 'running'"
                  class="spin"
                  :size="12"
                  aria-hidden="true"
                />
                <X v-else-if="stepMarker(step.status) === 'failed'" :size="12" aria-hidden="true" />
              </span>
              <div class="step__body">
                <div class="step__title">{{ step.title }}</div>
                <div class="step__meta">
                  <span
                    v-for="tool in toolsForStep(step)"
                    :key="tool.id"
                    class="tool-chip"
                  >{{ tool.name }}</span>
                  <span>{{ step.detail || planStatusLabel(step.status) }}</span>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section
          v-else-if="mission.rawSteps.length > 0"
          class="mission-section"
          aria-labelledby="rawLabel"
        >
          <h3 id="rawLabel" class="section-label">执行步骤 · 纯文本</h3>
          <ol class="raw-steps">
            <li v-for="step in mission.rawSteps" :key="step.id">{{ step.text }}</li>
          </ol>
        </section>

        <section v-if="latestTool" class="mission-section" aria-labelledby="toolLabel">
          <h3 id="toolLabel" class="section-label">
            最近一次工具调用
            <span v-if="(mission.tools.length ?? 0) > 1" class="section-count">
              共 {{ mission.tools.length }} 次
            </span>
          </h3>
          <div class="terminal">
            <div class="terminal__bar">
              <span class="terminal__dots" aria-hidden="true"><i></i><i></i><i></i></span>
              <span class="terminal__name">{{ latestTool.name }}</span>
              <span class="terminal__state">{{ toolStatusLabel(latestTool.status) }}</span>
            </div>
            <div class="terminal__body">
              <div v-if="latestTool.risk" class="terminal__risk">
                <span class="risk-chip" :class="`risk-chip--${latestTool.risk}`">
                  {{ toolRiskLabel(latestTool.risk) }}
                </span>
                <span v-if="latestTool.durationMs !== undefined">
                  {{ formatDuration(latestTool.durationMs) }}
                </span>
              </div>
              <div class="terminal__query">
                <span class="terminal__prompt" aria-hidden="true">›</span>
                <span>{{ toolArguments }}</span>
              </div>
              <div v-if="latestTool.summary" class="terminal__result">
                <Check :size="12" aria-hidden="true" />
                {{ latestTool.summary }}
              </div>
            </div>
          </div>
        </section>

        <section
          v-if="mission.artifacts.length > 0"
          class="mission-section"
          aria-labelledby="artifactLabel"
        >
          <h3 id="artifactLabel" class="section-label">
            产物
            <span v-if="!mission.structured" class="section-count">从步骤文本识别</span>
          </h3>
          <div v-for="artifact in mission.artifacts" :key="artifact.id" class="artifact">
            <span class="artifact__icon">
              {{ (artifact.type || 'file').slice(0, 4).toUpperCase() }}
            </span>
            <span class="artifact__text">
              <span class="artifact__name">{{ artifact.name }}</span>
              <span class="artifact__meta">
                {{ artifact.type || '文件' }}
                <template v-if="artifact.size !== undefined">
                  · {{ formatBytes(artifact.size) }}
                </template>
                <template v-if="!safeDownloadUrl(artifact.url)"> · 暂无下载地址</template>
              </span>
            </span>
            <a
              v-if="safeDownloadUrl(artifact.url)"
              class="icon-btn"
              :href="safeDownloadUrl(artifact.url)"
              target="_blank"
              rel="noopener noreferrer"
              :aria-label="`下载 ${artifact.name}`"
              data-tip="下载"
            >
              <Download :size="16" aria-hidden="true" />
            </a>
          </div>
        </section>

        <p v-if="mission.transport === 'mock'" class="mission-note">
          当前为示例演示，任务步骤与产物均为本地模拟，不代表真实执行结果。
        </p>
      </template>

      <div v-else class="mission-empty">
        <span class="mission-empty__icon"><Sparkles :size="22" aria-hidden="true" /></span>
        <h3>还没有正在执行的任务</h3>
        <p>
          把需要多步完成的目标交给 Manus。任务开始后，执行计划、工具调用和产物会出现在这里。
        </p>
        <p class="mission-empty__note">
          旧接口只返回纯文本步骤时，会原样列出，不会生成不存在的计划或产物。
        </p>
      </div>
    </div>
  </aside>
</template>
