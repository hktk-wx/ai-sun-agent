<script setup lang="ts">
import { useSettingsStore } from '@/stores/settings'

const settings = useSettingsStore()
</script>

<template>
  <div class="flex h-full flex-col">
    <header class="border-b border-slate-200 bg-white px-6 py-3">
      <h1 class="text-sm font-semibold text-slate-700">设置</h1>
    </header>

    <div class="flex-1 overflow-y-auto p-6">
      <div class="mx-auto max-w-2xl space-y-6">
        <!-- 演示模式 -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5">
          <div class="flex items-center justify-between">
            <div>
              <div class="text-sm font-medium text-slate-700">演示模式</div>
              <div class="mt-1 text-xs text-slate-400">开启后不请求后端，使用内置模拟数据，便于先预览界面效果。</div>
            </div>
            <button
              class="relative h-6 w-11 rounded-full transition"
              :class="settings.demoMode ? 'bg-indigo-600' : 'bg-slate-300'"
              @click="settings.demoMode = !settings.demoMode"
            >
              <span
                class="absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all"
                :class="settings.demoMode ? 'left-[22px]' : 'left-0.5'"
              />
            </button>
          </div>
        </section>

        <!-- 后端连接 -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5">
          <div class="mb-4 text-sm font-medium text-slate-700">后端连接</div>
          <label class="mb-1 block text-xs text-slate-500">API 前缀（apiBase）</label>
          <input
            v-model="settings.apiBase"
            class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-300"
            placeholder="/api"
          />
          <p class="mt-2 text-xs text-slate-400">开发环境默认 <code>/api</code>，由 Vite 代理转发到 http://localhost:8123。</p>

          <label class="mb-1 mt-5 block text-xs text-slate-500">模型名称</label>
          <input
            v-model="settings.model"
            class="w-full rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm outline-none focus:border-indigo-300"
            placeholder="qwen-plus"
          />
        </section>

        <!-- 接口说明 -->
        <section class="rounded-2xl border border-slate-200 bg-white p-5">
          <div class="mb-3 text-sm font-medium text-slate-700">当前后端接口状态</div>
          <ul class="space-y-2 text-xs text-slate-500">
            <li class="flex items-start gap-2">
              <span class="mt-0.5 text-emerald-500">✓</span>
              <span>普通 Agent：<code class="text-indigo-600">GET /api/ai/love_app/chat/sse?message=…&amp;chatId=…</code>（SSE 流式，已暴露）</span>
            </li>
            <li class="flex items-start gap-2">
              <span class="mt-0.5 text-emerald-500">✓</span>
              <span>Manus：<code class="text-indigo-600">GET /api/ai/manus/chat?message=…</code>（SSE，已暴露）</span>
            </li>
          </ul>
        </section>
      </div>
    </div>
  </div>
</template>
