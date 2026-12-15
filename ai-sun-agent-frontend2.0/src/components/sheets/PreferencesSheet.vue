<script setup lang="ts">
import { Lock, ShieldCheck, Trash2 } from 'lucide-vue-next'
import BaseDialog from '@/components/common/BaseDialog.vue'
import { useChatStore } from '@/stores/chat'
import { CHAT_STORAGE_KEY } from '@/stores/chatPersistence'
import {
  PREFERENCES_STORAGE_KEY,
  usePreferencesStore,
  type LiveTransport,
} from '@/stores/preferences'
import { useUiStore } from '@/stores/ui'

const ui = useUiStore()
const chat = useChatStore()
const preferences = usePreferencesStore()

const transportOptions: Array<{ value: LiveTransport; label: string; hint: string }> = [
  { value: 'legacy', label: '现有接口', hint: '普通 GET SSE / Manus SseEmitter' },
  { value: 'unified', label: '统一 SSE（待后端）', hint: 'POST /api/ai/chat/stream' },
]

function toggleDemo(): void {
  if (chat.isStreaming) {
    ui.toast('当前回复进行中，请先停止后再切换数据源。', 'info')
    return
  }
  preferences.setDemoEnabled(!preferences.demoEnabled)
}

function chooseTransport(value: LiveTransport): void {
  if (preferences.transport === value) return
  if (chat.isStreaming) {
    ui.toast('当前回复进行中，请先停止后再切换传输方式。', 'info')
    return
  }
  preferences.setTransport(value)
  ui.toast(value === 'unified' ? '已选择统一 SSE（需要后端支持）。' : '已选择现有后端接口。', 'info')
}

function toggleMotion(): void {
  preferences.setReduceMotion(!preferences.reduceMotion)
  ui.toast(preferences.reduceMotion ? '已减少界面动效。' : '已开启界面动效。', 'info')
}

async function clearLocalData(): Promise<void> {
  const ok = await ui.askConfirm({
    title: '清除本地数据？',
    message: '会删除此浏览器中的会话、草稿和偏好设置，然后刷新页面，且无法恢复。',
    confirmLabel: '清除并刷新',
    danger: true,
  })
  if (!ok) return
  try {
    window.localStorage.removeItem(CHAT_STORAGE_KEY)
    window.localStorage.removeItem(PREFERENCES_STORAGE_KEY)
  } catch {
    ui.toast('浏览器拒绝了本地存储访问，数据可能仍然保留。', 'error')
    return
  }
  window.location.reload()
}
</script>

<template>
  <BaseDialog
    :open="ui.activeSheet === 'preferences'"
    title="偏好设置"
    overline="PREFERENCES"
    @close="ui.closeSheet()"
  >
    <p class="sheet__lead">
      这些偏好只保存在当前浏览器。模型、API 密钥与系统提示词始终留在后端，不会下发到前端。
    </p>

    <section class="pref-group" aria-label="运行偏好">
      <div class="pref-row">
        <div class="pref-row__text">
          <h3>演示模式</h3>
          <p>只回放明确标注为示例的内容，不请求后端，也不代表真实模型输出。</p>
        </div>
        <button
          class="switch"
          type="button"
          role="switch"
          :aria-checked="preferences.demoEnabled"
          aria-label="演示模式"
          @click="toggleDemo"
        >
          <span class="switch__thumb"></span>
        </button>
      </div>

      <div class="pref-row pref-row--stack">
        <div class="pref-row__text">
          <h3>真实接口传输</h3>
          <p>演示模式关闭时使用。统一 SSE 是目前前端提出、尚待后端实现的契约。</p>
        </div>
        <div class="segmented" role="radiogroup" aria-label="真实接口传输协议">
          <button
            v-for="option in transportOptions"
            :key="option.value"
            class="segmented__btn"
            :class="{ 'is-active': preferences.transport === option.value }"
            type="button"
            role="radio"
            :aria-checked="preferences.transport === option.value"
            :title="option.hint"
            @click="chooseTransport(option.value)"
          >
            {{ option.label }}
          </button>
        </div>
        <p class="pref-meta">
          {{
            preferences.transport === 'legacy'
              ? 'GET /api/ai/love_app/chat/sse 与 GET /api/ai/manus/chat'
              : 'POST /api/ai/chat/stream（text/event-stream）'
          }}
        </p>
      </div>

      <div class="pref-row">
        <div class="pref-row__text">
          <h3>减少动效</h3>
          <p>关闭光束、流星与标题浮现等装饰性动画，保留状态反馈。</p>
        </div>
        <button
          class="switch"
          type="button"
          role="switch"
          :aria-checked="preferences.reduceMotion"
          aria-label="减少动效"
          @click="toggleMotion"
        >
          <span class="switch__thumb"></span>
        </button>
      </div>
    </section>

    <section class="notice-card" aria-label="模型与运行边界">
      <div class="notice-card__title">
        <ShieldCheck :size="16" aria-hidden="true" />
        <span>模型与密钥</span>
      </div>
      <ul>
        <li><Lock :size="12" aria-hidden="true" /> 模型选择与 API 密钥由后端配置，前端只显示连接状态。</li>
        <li>开发环境通过 Vite 将 <code>/api</code> 代理到 <code>http://localhost:8123</code>。</li>
        <li>本版本没有登录、云端会话同步或任务查询接口。</li>
      </ul>
    </section>

    <section class="danger-zone" aria-label="本地数据">
      <div class="pref-row__text">
        <h3>本地数据</h3>
        <p>清空会话、草稿和偏好后会自动刷新页面。</p>
      </div>
      <button class="btn-secondary btn-secondary--danger" type="button" @click="clearLocalData">
        <Trash2 :size="14" aria-hidden="true" />
        清除本地数据
      </button>
    </section>
  </BaseDialog>
</template>
