<script setup lang="ts">
import { computed } from 'vue'
import {
  ArrowUpRight,
  CalendarDays,
  FileText,
  Leaf,
  Moon,
  Route,
  Sparkles,
} from 'lucide-vue-next'
import CardSpotlight from '@/components/aceternity/CardSpotlight.vue'
import ShimmerButton from '@/components/aceternity/ShimmerButton.vue'
import TextGenerateEffect from '@/components/aceternity/TextGenerateEffect.vue'
import type { AgentMode } from '@/types/chat'

const props = defineProps<{ mode: AgentMode }>()
const emit = defineEmits<{ fill: [prompt: string]; focus: [] }>()

const modes = {
  normal: {
    eyebrow: '普通 AGENT · 教练式陪伴',
    lines: ['把自律，交给', '今天的一小步。'],
    foot: '不必完美，只要愿意回来。',
    suggestions: [
      {
        icon: Moon,
        tag: '破功之后',
        title: '又熬夜了，陪我复盘一下',
        desc: '不批评，只找下一次能变小的动作',
        prompt: '已经连续三天一点才睡了，明天还要早起。我觉得自己特别没救。',
      },
      {
        icon: Sparkles,
        tag: '现在就能做',
        title: '给我一个 2 分钟启动的小动作',
        desc: '针对早睡、运动或学习',
        prompt: '给我一个 2 分钟就能开始的小动作，帮我今晚早点放下手机。',
      },
      {
        icon: Leaf,
        tag: '重新开始',
        title: '戒烟第 3 天，撑过今天',
        desc: '帮我顶住下午的那一阵冲动',
        prompt: '戒烟第 3 天，下午总是特别想抽。帮我想个办法撑过今天。',
      },
    ],
  },
  manus: {
    eyebrow: 'MANUS · 多步执行',
    lines: ['把复杂的计划，', '交给会动手的 Manus。'],
    foot: '自主执行，但每一步都对你可见。',
    suggestions: [
      {
        icon: Route,
        tag: '多步任务',
        title: '制定 7 天早睡重启计划',
        desc: '检索建议 → 生成计划 → 导出 PDF',
        prompt: '帮我生成一份 7 天早睡重启计划，要适合经常加班的我，最后给我一份 PDF。',
      },
      {
        icon: FileText,
        tag: '周复盘',
        title: '整理本周记录，生成复盘报告',
        desc: '汇总对话 → 提炼模式 → 输出文件',
        prompt: '帮我整理这周的自律记录，提炼反复出现的阻力，并生成一份周复盘报告。',
      },
      {
        icon: CalendarDays,
        tag: '目标拆解',
        title: '把「每天跑步」拆成可执行日程',
        desc: '评估阻力 → 安排节奏 → 生成清单',
        prompt: '我想开始每天跑步，但总是坚持不了三天。帮我把它拆成可执行的日程和清单。',
      },
    ],
  },
} as const

const copy = computed(() => modes[props.mode])
</script>

<template>
  <section class="empty-state" aria-labelledby="heroTitle">
    <div class="hero">
      <span class="hero__eyebrow">
        <span class="eyebrow__star" aria-hidden="true"></span>
        <span>{{ copy.eyebrow }}</span>
      </span>

      <TextGenerateEffect :key="mode" id="heroTitle" :lines="[...copy.lines]" />

      <p class="hero__copy">
        <template v-if="mode === 'normal'">
          我是 Sun，你的长期自律教练。不催你、不评判，只陪你把「想要改变」拆成「<strong>现在就能做</strong>」。
        </template>
        <template v-else>
          它会先拆解目标，再检索资料、整理文件，最后把结果交到你手上。你可以随时看进度，也可以随时插手。
        </template>
      </p>

      <ShimmerButton class="hero__cta" @click="emit('focus')">
        <ArrowUpRight :size="14" aria-hidden="true" />
        {{ mode === 'manus' ? '把目标交给 Manus' : '直接告诉 Sun 你的想法' }}
      </ShimmerButton>

      <div class="suggestions" aria-label="试试这样开始">
        <CardSpotlight
          v-for="item in copy.suggestions"
          :key="item.title"
          class="suggestion"
          :aria-label="`${item.tag}：${item.title}。${item.desc}`"
          @click="emit('fill', item.prompt)"
        >
          <span class="suggestion__top">
            <span class="suggestion__icon" aria-hidden="true">
              <component :is="item.icon" :size="16" />
            </span>
            <span class="suggestion__tag">{{ item.tag }}</span>
            <ArrowUpRight class="suggestion__arrow" :size="14" aria-hidden="true" />
          </span>
          <span class="suggestion__title">{{ item.title }}</span>
          <span class="suggestion__desc">{{ item.desc }}</span>
        </CardSpotlight>
      </div>

      <div class="hero__foot">
        <span class="line" aria-hidden="true"></span>
        <span>{{ copy.foot }}</span>
        <span class="line line--right" aria-hidden="true"></span>
      </div>
    </div>
  </section>
</template>
