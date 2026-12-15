# Sun · AI 自律 2.0 — 设计依据与接口边界

> 配套文件：[PROMPT.md](./PROMPT.md)（可修改的生成提示词） · [README.md](./README.md) · [architecture.svg](./architecture.svg) · [静态预览](./style-preview/index.html)  
> 状态：**视觉方案已定稿，工程实现未开始**。本文件解释「为什么这样设计」以及「哪些接口已经存在、哪些只是建议」。

---

## 1. 目标与阶段边界

| 项目 | 本轮（现在） | 下一轮（工程实现） |
|---|---|---|
| 交付物 | 静态视觉稿、生成提示词、设计规范、架构示意图 | Vue 3 可运行前端、API 适配层、测试与构建 |
| 后端 | 不改动 | 先只接现有接口；结构化流式契约另行评审 |
| 范围 | 双模式界面、状态、组件映射 | 登录、团队、计费、真实任务持久化仍不做 |
| 成功标准 | 用户能看懂并修改方案；实现者能按提示词落地 | 提示词验收清单全部通过；不伪造未实现能力 |

**产品一句话**：Sun 是一个自律教练。普通 Agent 陪用户把问题想清楚；Manus 替用户把目标拆成计划并执行到底。两种模式共用一个工作台，但信息密度和视觉语义必须明显不同。

---

## 2. 设计输入与关键取舍

### 2.1 ui-ux-pro-max 的建议与本项目落地

使用 `ui-ux-pro-max` 设计智能库，以「AI 自律 双模式 Agent 明亮、清新、治愈、有活力、有动力」为输入获得建议，再结合品牌与预览做取舍：

| 插件建议 | 本项目采用情况 | 原因 |
|---|---|---|
| 风格：AI-Native UI + Vibrant & Block-based + Organic Biophilic | 采用其明亮、有机、块面的方向 | 浅色奶油底、圆角卡片与柔和自然感光斑，兼顾治愈感和行动动力；避免重装饰和干扰动效 |
| 配色：AI purple `#7C3AED` + cyan、浅色背景 `#FAF5FF`；另推荐自然绿 `#15803D` + 太阳黄 | 部分采用，收敛为「晨光生长」色板 | 紫色 AI 模板过于通用；用暖阳黄/珊瑚橙代表「动力」，薄荷绿/晴空蓝代表「治愈/专注」，深绿墨保证阅读对比度 |
| 字体：Inter | 不直接采用 | 中文正文用 Noto Sans SC，标题/UI 用 Sora，代码与标签用 JetBrains Mono；均带系统回退 |
| 动效：Expo.out `cubic-bezier(0.16,1,0.3,1)`、氛围光、柔光导航 | 采用 | 与预览的 `--ease`、明亮光斑、`backdrop-filter` 顶栏一致；动效统一克制 |
| 规范：AI 内容需标识、流式响应、反馈闭环、明确空/错状态 | 采用 | 顶栏/欢迎区标明 AI 身份；流式按帧批量渲染；消息保留复制/重试（赞踩可为 P1） |
| 移动端：44pt/48dp 触控、底部 sheet | 部分采用 | Web 图标按钮保证 ≥44×44px 热区；抽屉从侧边滑出，桌面右侧面板在窄屏改为抽屉 |
| 反模式：慢反馈、静态输出、重 chrome | 规避 | 发送后立即进入连接态并显示停止按钮；不在主流程加多余卡片 |

### 2.2 为什么是「Vue + Aceternity 移植」，而不是直接装 React 组件

- 用户要求参考 [Simpleyyt/ai-manus](https://github.com/Simpleyyt/ai-manus)。该仓库前端是 **Vue 3 + TypeScript + Vite + Tailwind CSS + reka-ui** 的 SPA。
- 当前仓库已有 `ai-sun-agent-frontend/` 也是 **Vue 3 + Vite + Pinia + Tailwind 3**，并有可用的 `/api` 代理配置。
- [Aceternity UI](https://ui.aceternity.com/components) 官方组件是 **React/Next.js + Tailwind + Motion**，通过 shadcn CLI 安装（如 `@aceternity/spotlight`）。在 Vue 工程中直接引入会带入 React 运行时与第二套渲染体系，维护成本高。
- **决策**：保留 Vue 技术栈，把 Aceternity 组件的视觉效果与交互思路 1:1 移植为 Vue 单文件组件，放在 `src/components/aceternity/`，用 Tailwind + CSS 变量/关键帧或兼容 Vue 的动画库实现。这是「使用 Aceternity UI 设计网站」的推荐落地方式。
- **备选**：若必须直接安装官方 React 组件，需要把前端整体改为 Next.js/React；这会偏离 ai-manus 的 Vue 框架和现有工程。该选项在 `PROMPT.md` 第 0 节保留，等你拍板。

### 2.3 明亮主题与深色终端

本轮交付明亮「Sunlit Bloom · 晨光生长」主题：页面底色、卡片、文字与状态色全部走 CSS 变量，不把颜色写死在组件里，为后续夜览主题留接口。工具调用终端卡保留深绿底作为对比，帮助执行信息在浅色页面中形成视觉锚点。深色主题不在本轮范围，避免为了双主题牺牲首版质量。

---

## 3. 设计令牌（以 `style-preview/style.css` 为准）

### 3.1 颜色

| 令牌 | 值 | 用途 |
|---|---|---|
| `--bg` | `#faf7ef` | 应用底色（暖燕麦奶油） |
| `--surface` | `#ffffff` | 一级表面 / 卡片 |
| `--surface-2` | `#f4f9f4` | 二级表面（浅绿） |
| `--surface-3` | `#e7f3ec` | 浮层/交互表面 |
| `--text` | `#14352b` | 主文本（深绿墨） |
| `--text-soft` | `#355348` | 次级文本 |
| `--muted` | `#526d61` | 辅助信息 |
| `--faint` | `#5f746a` | 最弱信息，仅用于非关键元数据（白底 / 奶油底对比度 ≥ 4.5:1） |
| `--line` / `--line-strong` | `rgba(20,53,43,.09)` / `.17` | 边框与分隔 |
| `--warm-1` / `--warm-2` | `#b45309` / `#c2410c` | 普通 Agent 可读强调色（琥珀 / 橙） |
| `--cool-1` / `--cool-2` | `#0f766e` / `#0369a1` | Manus 可读强调色（青绿 / 晴空蓝） |
| `--cyan` | `#0e7490` | 辅助冷色、信息态 |
| `--green` / `--red` | `#15803d` / `#dc2626` | 成功 / 错误 |
| `--sun` / `--coral` | `#ffd166` / `#ff8a5b` | 普通模式明亮氛围色（光晕、CTA 填充） |
| `--mint` / `--sky` | `#7ce3b8` / `#7cc8ff` | Manus 明亮氛围色（光晕、CTA 填充） |
| `--cta-1` / `--cta-2` / `--cta-ink` | 普通：`#ffd166` / `#ff8a5b` / `#4a2410`；Manus：`#7ce3b8` / `#7cc8ff` / `#063b36` | 主按钮渐变与按钮文字色 |

模式切换通过 `--accent-1` / `--accent-2` 别名完成：普通模式引用 warm，Manus 引用 cool；`--cta-*` 同步切换。可读强调色用于文字/图标/边框，明亮氛围色只用于光晕和大面积填充，避免浅色文字失去对比度。**颜色不是唯一状态指示**：状态还要配合文案、图标或形状。正文对比度目标 ≥ 4.5:1，次要文本 ≥ 3:1。

预览还提供两套可切换的配色预设（仅用于可视化微调）：
- `rose`：可读强调 `#be3455 / #9d174d / #0f766e / #0369a1`；氛围色 `#ffd0b8 / #ff8f8f / #8fe3c0 / #8fd0ff`
- `tide`：可读强调 `#a16207 / #c2410c / #0e7490 / #1d4ed8`；氛围色 `#ffe27a / #ffb86b / #7ee0d0 / #7cc8ff`

### 3.2 字体与节奏

| 令牌 | 值 | 用途 |
|---|---|---|
| `--font-ui` | `"Sora", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", system-ui, sans-serif` | 品牌、标题、按钮 |
| `--font-body` | `"Noto Sans SC", "HarmonyOS Sans SC", "PingFang SC", "Microsoft YaHei UI", "Microsoft YaHei", system-ui, sans-serif` | 正文、消息 |
| `--font-mono` | `"JetBrains Mono", "Cascadia Code", Consolas, monospace` | 步骤号、标签、代码、耗时 |
| `--ease` | `cubic-bezier(0.16, 1, 0.3, 1)` | 统一缓动 |

基础节奏采用 **4px 倍数**（4 / 8 / 12 / 16 / 24 / 32 / 48 / 64）。圆角：卡片 16–20px，按钮/输入 12–16px，胶囊 999px。避免纯灰实线边框，优先 `rgba` 细线。

### 3.3 标志与文案基调

- 品牌：`SUN` / `AI 自律教练` / `2.0`；图形为「半轮太阳 + 地平线」。
- 普通模式：关键词「陪伴、随时可聊、下一步」；示例：「把今天最想推进的一件事交给 Sun…」
- Manus 模式：关键词「目标、计划、步骤、产物、可核对」；任务控制台标题 `MANUS · MISSION CONTROL`。
- 界面文案避免「全能」「保证成功」等夸大表述；AI 生成内容应在会话界面有轻量标识，不能把 AI 呈现为真人。

---

## 4. 布局与响应式

### 4.1 桌面结构

```
┌──────────────┬───────────────────────────────┬──────────────────┐
│ Sidebar 276  │ Topbar 66                     │ Mission 382      │
│ 品牌         ├───────────────────────────────┤ （仅 Manus 模式） │
│ 新对话       │ 空状态 / 消息流（max 760）     │ 目标、计划、步骤   │
│ 模式切换     │                               │ 工具、产物、结论   │
│ 会话列表     ├───────────────────────────────┤                  │
│              │ Composer（max 760）            │                  │
└──────────────┴───────────────────────────────┴──────────────────┘
```

| 区域 | 尺寸/规则 |
|---|---|
| Sidebar | 固定 `276px`；右侧 1px 分隔线；内容可滚动，底部固定区不遮挡列表 |
| Topbar | 高 `66px`；包含菜单（窄屏）、当前会话标题/模式 eyebrow、模式相关操作 |
| 中间栏 | `min-width: 0; flex: 1`；空状态、消息流、Composer 各自限宽 `760px` 居中 |
| Mission Panel | 桌面 ≥1180px 时 docked，宽 `382px`；只在 Manus 模式且面板打开时显示；<1180px 为覆盖式抽屉（带遮罩） |
| Composer | 多行自适应，高度上限约 `160px`；发送按钮固定右下；移动端不遮挡最后一条消息 |

### 4.2 断点（与预览 CSS 一致）

| 断点 | 行为 |
|---|---|
| `≥1180px` | Mission Panel 固定右栏；关闭时从布局中移除，中间栏自然扩展 |
| `1180–1320px` 且 Manus 面板打开 | 空状态左右内边距改为 `40px`；三张示例卡由 3 列改为单列，避免挤压 |
| `≤960px` | Sidebar 变为左侧抽屉（宽 `min(292px, 88vw)`）；遮罩可关闭；显示顶部菜单按钮 |
| `≤700px` | 顶栏/标题/按钮收紧；空状态示例卡单列；次要按钮只保留图标（但保留无障碍名称） |
| `≤380px` | 进一步压缩间距，保证无横向滚动 |

实现时优先移动端布局再向上增强，避免仅在桌面可用。预览的静态尺寸可作为视觉对照，工程实现需补齐 `viewport`、焦点管理和滚动锁定。

---

## 5. Aceternity UI 组件映射

> 官方文档（实现前请重新查看，以最新 props 为准）：  
> [组件总览](https://ui.aceternity.com/components) · [安装说明](https://ui.aceternity.com/installation)  
> [Spotlight New](https://ui.aceternity.com/components/spotlight-new) · [Background Beams](https://ui.aceternity.com/components/background-beams) · [Card Spotlight](https://ui.aceternity.com/components/card-spotlight) · [Border Beam](https://ui.aceternity.com/components/border-beam) · [Meteors](https://ui.aceternity.com/components/meteors) · [Text Generate Effect](https://ui.aceternity.com/components/text-generate-effect) · [Animated Tooltip](https://ui.aceternity.com/components/animated-tooltip) · [Shimmer Button](https://ui.aceternity.com/components/shimmer-button) · [Aurora Background](https://ui.aceternity.com/components/aurora-background)

| 官方组件 | 本项目组件（建议命名） | 使用位置 | 移植/实现要点 | 克制规则 |
|---|---|---|---|---|
| Spotlight New | `Spotlight.vue` | 空状态主视觉背景 | 跟踪指针位置或缓慢移动的径向渐变；用 CSS 变量 `--pointer-x/y`，指针移动用 rAF 节流 | 对比度极低，不盖住正文；paused 时静止 |
| Background Beams | `BackgroundBeams.vue` | 整个工作台氛围层 | 低透明度网格 + 细光束 + 遮罩；静态 CSS 或轻量 Canvas 均可 | 仅背景；不与消息区抢注意力 |
| Aurora Background | `AuroraBackground.vue` | 可选：空状态/加载环境光 | 柔和色 blob，`filter: blur`，避免大面积高饱和渐变 | 使用现有暖/冷语义色，不新增紫色主题 |
| Card Spotlight | `CardSpotlight.vue` | 空状态三张示例任务卡 | 指针驱动径向光；支持 `radius`（默认 350）与 `color`（默认 `#262626`） | 仅 hover/focus 时增强；触屏不依赖 hover |
| Border Beam | `BorderBeam.vue` | Manus「执行中」任务卡 | 沿边框运动的光段；只在 active 时开启 | 仅一个活动卡片；完成/失败后停止 |
| Meteors | `Meteors.vue` | Manus 面板运行态头部 | 少量粒子（建议 ≤6），慢速、低透明 | 仅运行态；reduced-motion 下隐藏 |
| Text Generate Effect | `TextGenerateEffect.vue` | 空状态标题分批浮现 | 按词/行 stagger 淡入；SSE 回答不做逐 token 重动画 | 只播一次；不用于长消息全文 |
| Animated Tooltip | `AnimatedTooltip.vue` | 图标按钮（新建、复制、重试、收起等） | 视觉 tooltip + 原生 `aria-label`/`title`；键盘 focus 可见；触屏点击可用 | 不能只靠 tooltip 传达关键操作 |
| Shimmer Button | `ShimmerButton.vue` | 空状态主 CTA / 新任务入口 | 细扫光 + 明确 hover/focus/active/disabled 状态 | 每屏最多一个主 CTA，避免按钮同时发光 |

**通用要求**：
- 每个移植组件在文件头注释标明对应官方组件与文档链接。
- 不引入 `react`/`react-dom`；不把官方 TSX 原样复制进 Vue 工程。
- 动画只用 `transform` / `opacity` 优先；所有循环动效在 `prefers-reduced-motion: reduce` 下停用或缩短为 0。
- 图标统一使用 `lucide-vue-next`（线性、stroke 2 左右），不要混用 emoji 或多种图标库。

---

## 6. 双模式信息架构与状态

### 6.1 普通 Agent

| 区域 | 内容 |
|---|---|
| 空状态 | eyebrow「普通 AGENT · 教练式陪伴」；标题/说明；3 张示例任务卡；轻量提示 AI 身份 |
| 消息流 | 用户消息（右/浅暖色气泡）与助手消息（左/无重气泡，保留正文可读宽度）；流式光标只在生成时显示 |
| 消息操作 | 复制、重试；P1 可加赞/踩（反馈闭环） |
| 任务面板 | **不显示**；不展示计划/工具步骤 |
| Composer | 提示「把今天最想推进的一件事交给 Sun…」；模式标签「普通 Agent」 |

### 6.2 Manus

| 区域 | 内容 |
|---|---|
| 空状态 | eyebrow「MANUS · MISSION CONTROL」；引导用户写清目标、交付物和限制 |
| 右栏 | 目标摘要卡（状态徽标 + 目标）；计划清单；步骤时间线（可展开一项）；工具调用区；产物区；最终结论 |
| 任务状态 | `queued` / `running` / `paused?` / `completed` / `stopped` / `error`；状态必须同时用文字 + 图标/形状表达 |
| 步骤状态 | `pending` / `running` / `done` / `failed` / `skipped` |
| 工具状态 | 仅在后端返回真实工具事件时展示；参数可脱敏；失败需展示原因摘要 |
| 产物 | 仅展示真实 artifact；提供复制路径/下载（需后端支持）；无产物则显示空态，不占位编造 |
| Composer | 提示「描述目标、交付物和限制，Manus 会拆解并执行」；运行中显示停止按钮 |
| 关闭面板 | 桌面可收起为窄栏/隐藏（宽度让给对话）；窄屏通过遮罩关闭；状态保留 |

### 6.3 状态机（前端运行态）

```
idle ──send──> connecting ──meta/text──> streaming ──done──> completed
                    │                        │
                    └──error──> error <──────┘
                    └──stop──> stopped
```

- `completed` 只由 `done`/正常结束触发；不能因 `EventSource.onerror` 自动判成功或失败。
- `stopped` 表示客户端停止；界面文案不宣称「后端任务已取消」，除非后端明确返回取消事件。
- 切换会话/模式或卸载组件时，必须 abort 当前流并丢弃迟到事件，防止污染新会话。
- Manus 后端当前超时 5 分钟；超时展示为可重试错误，不自动无限重连。
- 刷新页面只恢复会话内容；若后端没有任务查询接口，不恢复「执行中」的假状态。

### 6.4 空、加载、错误文案原则

- 错误必须说明「发生了什么 + 能做什么」：例如「Manus 连接中断，已收到的内容已保留。检查后端 8123 服务后重试。」避免只有「出错了」。
- 不把验证错误（空消息）与系统错误混为一谈。
- Toast 用于瞬时反馈（复制成功、已新建会话），不用于关键错误；关键错误要留在消息流/面板中可恢复。
- 重试应复用同一输入；避免重复发送已经成功的消息。

---

## 7. 数据模型（TypeScript 建议）

```ts
export type AgentMode = "normal" | "manus";
export type RunStatus =
  | "idle" | "connecting" | "streaming" | "completed" | "stopped" | "error";
export type PlanStatus = "pending" | "running" | "done" | "failed" | "skipped";

export interface PlanItem {
  id: string;
  title: string;
  status: PlanStatus;
  detail?: string;
}

export interface ToolCall {
  id: string;
  stepId?: string;
  name: string;
  arguments?: Record<string, unknown>;
  risk?: "read" | "write" | "irreversible";
  status: "running" | "ok" | "failed" | "cancelled";
  summary?: string;
  durationMs?: number;
}

export interface Artifact {
  id: string;
  name: string;
  type: string;
  mime?: string;
  size?: number;
  url?: string;
  source?: "tool" | "assistant" | "upload";
}

export interface MissionState {
  goal: string;
  status: RunStatus;
  plan: PlanItem[];
  steps: PlanItem[];          // 与 plan 的关系在后端契约确认前保持简单
  tools: ToolCall[];
  artifacts: Artifact[];
  error?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  mode: AgentMode;
  status: RunStatus;
  createdAt: number;
  mission?: MissionState;     // 仅 Manus 助手消息
}

export interface ChatSession {
  id: string;
  title: string;
  mode: AgentMode;
  messages: ChatMessage[];
  createdAt: number;
  updatedAt: number;
}
```

持久化到 `localStorage` 时必须带 schema 版本与容错解析；`AbortController`、连接对象、计时器不进入持久化。

---

## 8. 后端接口现状与适配边界

### 8.1 现状（事实，来自本仓库代码）

| 能力 | 方法与路径 | 返回/行为 | 已知限制 |
|---|---|---|---|
| 普通 Agent | `GET /api/ai/love_app/chat/sse?message=&chatId=` | `Flux<String>`，SSE data 为纯文本分片；以 `[DONE]`/正常关闭结束 | 无命名事件；`chatId` 属普通对话 |
| Manus | `GET /api/ai/manus/chat?message=` | Spring `SseEmitter`；超时 `300000ms`；`send(result)` 发送 `"Step N: ..."` 纯文本 | 无 sessionId、无命名事件/JSON、无计划/工具/产物结构；`EventSource.onerror` 可能在正常完成时触发 |
| 文件 | `GET /api/ai/files`、`GET /api/ai/files/{fileName}` | 文件列表/内容 | 是否需进一步鉴权以后端为准 |
| 代理 | Vite dev server `/api` → `http://localhost:8123` | 后端 context-path 为 `/api` | 部署环境需同等反向代理 |

> 现有 `ai-sun-agent-frontend` 的前端代码为 Manus 预埋了 `thought / tool_call / tool_result / final / step` 命名事件监听，但**后端当前并未发送这些事件**。工程实现不能把预埋监听当作已可用能力。

### 8.2 适配层（必须）

- 页面/Store 只调用 `ChatAdapter`，不直接调用 `EventSource`、不拼 URL。
- 建议接口：

```ts
export interface ChatAdapter {
  sendNormal(req: NormalRequest, handlers: ChatHandlers): Promise<void>;
  sendManus(req: ManusRequest, handlers: ChatHandlers): Promise<void>;
  stop(): void;
}
```

- `ChatHandlers` 至少包含：`onMeta / onTitle / onPlan / onStep / onText / onToolCall / onToolResult / onArtifact / onDone / onError`。
- 旧接口适配器：把 `"Step N: ..."` 解析为一条可显示的步骤摘要，并设置 `structured: false`；不要从中硬猜工具名或产物。
- 新版适配器（待后端）：消费命名 SSE 事件。
- 演示模式：独立的 `MockChatAdapter`，必须显式开启，界面加「演示数据」徽标；不得默认伪装成真实运行。

### 8.3 建议的统一流式契约（待后端评审）

**`POST /api/ai/chat/stream`**：为换取 POST 请求体（长输入、附件、模式）与真正的取消语义，建议新增该端点；旧端点保留兼容。

请求体：
```json
{
  "sessionId": "s_01J...",
  "mode": "manus",
  "message": "帮我把下周的复习计划拆成每天能完成的小任务",
  "clientMessageId": "c_01J...",
  "attachments": []
}
```

响应 `text/event-stream`，命名事件 + JSON data：

| event | data | 说明 |
|---|---|---|
| `meta` | `{ "sessionId": "...", "messageId": "...", "mode": "manus" }` | 流开始；前端可据此补齐会话 |
| `title` | `{ "title": "..." }` | 会话标题建议 |
| `plan` | `{ "items": [{ "id": "...", "title": "...", "status": "pending" }] }` | 完整计划（重发即替换） |
| `step` | `{ "id": "...", "index": 1, "title": "...", "status": "running", "detail": "..." }` | 步骤变化/补充 |
| `text` | `{ "delta": "..." }` | 面向用户的回答/中间说明增量 |
| `tool_call` | `{ "id": "...", "stepId": "...", "name": "...", "arguments": {}, "risk": "read" }` | 工具开始；参数可脱敏 |
| `tool_result` | `{ "id": "...", "stepId": "...", "ok": true, "summary": "...", "artifactIds": [] }` | 工具结果 |
| `artifact` | `{ "id": "...", "name": "...", "type": "...", "mime": "...", "size": 123, "url": "..." }` | 仅真实产物 |
| `done` | `{ "reason": "completed", "usage": {} }` | `completed / stopped / max_steps` |
| `error` | `{ "code": "...", "message": "...", "retryable": true }` | 可展示错误 |
| 心跳 | 注释行 `: ping` | 不进入消息内容 |

**实现约束**：
- 前端用 `fetch + ReadableStream + AbortController` 消费 POST SSE；停止按钮 abort 请求，后端需在断开时取消 Agent（否则只是客户端停止接收）。
- 现有 Manus 的 5 分钟 `SseEmitter` 超时对长任务偏短；若调整需后端评估，前端按可重试超时处理。
- 事件 data 是 JSON；解析器需处理多行 data、空行分隔、心跳、未知事件、坏 JSON、流中断。
- `artifact.url` 的鉴权与下载由后端决定，前端不硬编码临时密钥。
- `Last-Event-ID` 续传可作为 P1，不在首版强求。

---

## 9. 无障碍与性能

### 9.1 无障碍（验收硬项）

- 所有交互按钮有可访问名称；图标按钮使用 `aria-label`，装饰性 SVG `aria-hidden="true"`。
- 焦点顺序与视觉顺序一致；可见 `:focus-visible` 环；抽屉打开后锁定焦点，Esc 关闭并归还焦点。
- 抽屉/对话框使用 `role="dialog"` + `aria-modal` + 标题关联；遮罩点击可关闭，但键盘焦点不能跑到背景。
- `aria-live` 用于「开始执行/执行完成/连接失败」等状态，不逐 token 播报整段回答。
- 正文对比度 ≥ 4.5:1；状态不能只靠颜色；触控热区 ≥ 44×44px（视觉可小、热区补齐）。
- `prefers-reduced-motion: reduce` 下关闭/缩短所有非必要动效（包括 Meteors、光束、光晕闪烁）。
- 提供「AI 生成内容」标识；错误必须可操作；输入框有 label（可视觉隐藏）。

### 9.2 性能与安全

- SSE 文本增量按帧合并后写入 DOM，避免每个 token 触发整页重排；自动滚动只在用户位于底部时跟随，用户上滑后停止抢滚动。
- 动效只作用于 `transform`/`opacity`；指针光效 rAF 节流；避免大型 `filter: blur` 在低端设备上的持续重绘。
- 长会话列表按需渲染/分组（超过阈值再考虑虚拟滚动）；路由懒加载；不引入无必要的重型依赖。
- Markdown 渲染必须 sanitize（`markdown-it` + `DOMPurify` 或同等方案）；禁止直接 `v-html` 原始模型输出。
- API 密钥、模型配置、Agent 系统提示词只存后端，不能打进前端 bundle。
- 不在日志中输出完整用户输入、工具参数中的密钥或文件内容。

---

## 10. 验收清单（工程实现时逐项勾）

**工程**
- [ ] `npm install`、`npm run type-check`、`npm run build` 成功（Windows 命令分开执行）
- [ ] 包依赖无 `react`、`react-dom`、`next`
- [ ] 目录结构、路由、Pinia store 边界符合 `PROMPT.md`
- [ ] 静态预览三文件未被覆盖；本文件与 `PROMPT.md` 存在于目录根

**视觉**
- [ ] 双模式色语义正确：普通暖阳黄/珊瑚橙、Manus 薄荷绿/晴空蓝；浅底深绿墨对比度达标；状态不只靠颜色
- [ ] 桌面三栏 / 1180–1320 单列示例卡 / ≤960 抽屉 / ≤700 紧凑布局与预览一致
- [ ] Aceternity 移植组件各司其职，无全屏粒子/循环扫光干扰阅读
- [ ] 字体回退正常；无横向滚动；长文本不溢出

**交互**
- [ ] 普通模式无任务面板；Manus 模式控制台完整显示目标/状态/计划/步骤/工具/产物/结论
- [ ] 切换模式/会话不丢草稿、不串流、不产生幽灵消息
- [ ] 流式中可停止；停止、错误、超时、重试文案清晰且不互相覆盖
- [ ] IME 输入 Enter 不误发送；空输入禁用；多行输入自适应
- [ ] 会话持久化容错；刷新后不伪造“仍在执行”
- [ ] 键盘/焦点/Esc/抽屉焦点管理通过；reduced-motion 降级

**数据**
- [ ] 页面不直接使用 EventSource/不硬编码 URL；旧接口与 Mock 严格分离
- [ ] 现有两个接口的真实行为被正确适配；`Step N` 不伪装成结构化工具/产物
- [ ] 演示模式有明确徽标；默认不展示假工具调用/产物
- [ ] SSE 解析器覆盖：心跳、坏 JSON、未知事件、中断、正常结束
- [ ] 系统提示词/密钥不进前端

---

## 11. 待你确认的问题

1. **技术栈**：接受「Vue 3 中移植 Aceternity 视觉组件」，还是要求直接使用官方 React 组件（需改 Next.js/React）？
2. **后端契约**：是否推动新增 `POST /api/ai/chat/stream` 结构化 SSE？如果不推动，Manus 面板只能显示有限的纯文本步骤，必须接受这个降级。
3. **普通模式定位**：是否就是「自律教练对话」，还是保留现有 `love_app` 的关系/情感定位？这决定 Agent 系统提示词与欢迎文案。
4. **Manus 执行确认**：涉及写文件/对外发送等副作用时，是否必须逐次确认？当前建议是。
5. **会话存储**：首版用 `localStorage` 是否可接受？后端目前没有会话/任务查询接口。

---

*设计参考：[Aceternity UI](https://ui.aceternity.com/components) · [ai-manus](https://github.com/Simpleyyt/ai-manus) · 设计智能库：ui-ux-pro-max（`design_recommend` / `design_review`）。*
