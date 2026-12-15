# Sun · AI 自律 2.0 — 前端生成提示词

> **这份文件是给你改的。** 先看「0. 可修改参数」，把不满意的地方直接改掉；确认后，把「1. 主提示词」整段复制给编码 Agent。  
> 当前阶段**只交付提示词和静态视觉方案**，不接真实后端、不改 Java 代码。  
> 视觉预览：`style-preview/index.html`　·　设计依据：`DESIGN_SPEC.md`　·　架构图：`architecture.svg`

---

## 0. 可修改参数（先改这里，再复制）

| # | 参数 | 当前建议 | 你的修改 |
|---|---|---|---|
| 1 | 落地目录 | `ai-sun-agent-frontend2.0/`（保留 `style-preview/` 作为对照） | |
| 2 | 技术栈（推荐） | Vue 3 + Vite + TypeScript + Pinia + Vue Router + Tailwind CSS 3 | |
| 3 | Aceternity 的使用方式 | **视觉/源码思路移植到 Vue**，不引入 React 运行时（官方组件本身是 React） | |
| 3b | 备选：如果必须直接装官方 React 组件 | 改为 Next.js/React 前端；会偏离 ai-manus 的 Vue 技术栈与现有工程 | |
| 4 | 视觉方向 | 「Sunlit Bloom · 晨光生长」：暖燕麦奶油底 + 深绿墨文字；普通模式暖阳黄/珊瑚橙，Manus 薄荷绿/晴空蓝 | |
| 5 | 三栏尺寸 | 左 276px ／中自适应（内容上限 760px）／右 382px；右栏仅在 Manus 模式默认展开 | |
| 6 | 普通模式名称 | 普通 Agent | |
| 7 | Manus 模式名称 | Manus | |
| 8 | 后端流式契约 | 先做适配层 + 演示数据；**推荐新增统一结构化 SSE**（见第 3 节） | |
| 9 | 会话持久化 | 先存 `localStorage`；后端暂无会话/鉴权接口 | |
| 10 | 字体 | Sora + Noto Sans SC + JetBrains Mono（可改系统字体栈） | |
| 11 | 动效强度 | 克制；尊重 `prefers-reduced-motion` | |
| 12 | 默认携带的上下文 | 最近 10 轮对话 + 当前模式 | |

> 两个需要你拍板的决策：  
> ① **是否接受“Aceternity 移植到 Vue”**，而不是在 Vue 项目里直接装 React 组件；  
> ② **是否升级后端 SSE**。不升级时，Manus 任务控制台只能根据纯文本 `Step N: ...` 做有限展示，不能伪装成完整的工具调用/产物列表。

---

## 1. 主提示词（复制给编码 Agent）

```text
你是一位资深前端工程师，请在当前仓库的 ai-sun-agent-frontend2.0/ 目录中，把一个已经确认的视觉方案实现为可运行、可构建的双模式 AI Agent 前端。

【项目事实，不要臆造】
1. 后端是 Spring Boot（Maven），已配置 context-path=/api，默认端口 8123。不要修改 Java 代码，不要假定它是 FastAPI 或 Node 服务。
2. 现有可参考前端在 ../ai-sun-agent-frontend/：Vue 3 + Vite + TypeScript + Pinia + Vue Router + Tailwind CSS 3；vite.config.ts 已把 /api 代理到 http://localhost:8123。请沿用这套技术栈与代理约定。
3. 参考产品是 https://github.com/Simpleyyt/ai-manus 的 Vue 3 前端（Vue 3 + TS + Vite + Tailwind + reka-ui）。本项目不需要复刻它的全部功能，只借鉴其布局结构与会话/任务工作台的组织方式。
4. 已完成的静态视觉稿在 ai-sun-agent-frontend2.0/style-preview/index.html（含 style.css、app.js），请保留它，不要覆盖或删除；实现时以它作为布局、配色和交互的对照基线。design tokens 与验收标准见 ai-sun-agent-frontend2.0/DESIGN_SPEC.md；架构示意见 ai-sun-agent-frontend2.0/architecture.svg。
5. 本轮只做前端：不需要登录/注册、支付、多租户，不接入真实模型。可以定义 TypeScript 类型、API 适配层和演示数据，并清楚标注哪些是演示数据。不要为了“跑通”而伪造 Manus 的工具调用、产物或执行结果。

【核心目标】
为「Sun · AI 自律」实现一个双模式工作台：
- 普通 Agent：低仪式感、专注对话，适合快速提问、拆解一件事、获得下一步行动建议。
- Manus：任务执行控制台。用户给出目标后，界面展示目标、计划、执行步骤、工具调用/结果、等待/失败状态、产物和最终总结。

用户在顶部或侧栏切换模式，模式和当前会话应保持可感知、可恢复；切换模式不得丢失已输入草稿或已有会话。

【技术栈与目录约束】
1. 在 ai-sun-agent-frontend2.0/ 下创建独立可运行的 Vue 3 + Vite + TypeScript 项目；保留 style-preview/、PROMPT.md、DESIGN_SPEC.md、architecture.svg、README.md。package.json 中不要出现 react / react-dom / next。
2. 使用 <script setup lang="ts">、Composition API、Pinia、Vue Router、Tailwind CSS 3。不要引入新的重型 UI 框架；样式优先用 Tailwind，复杂的视觉效果封装成 Vue 组件。
3. 目录建议：
   src/
     api/            请求、SSE 适配层、mock 数据
     components/     Shell、Composer、Message、MissionPanel、aceternity/ 等
     composables/    useChatStream、useAutoScroll、useMediaQuery、useReducedMotion
     stores/         chat、ui、preferences
     views/          ChatView
     types/          chat.ts、sse.ts
     assets/         样式与字体
   路由至少支持 /chat 与 /chat/:sessionId；根路径重定向到 /chat。404 回退到 /chat。
4. 以 ../ai-sun-agent-frontend/ 的 Vite / TS / Tailwind 配置为基线，补齐 ai-sun-agent-frontend2.0/ 自己的配置；不要破坏现有工程。使用 npm，脚本至少有 dev、build、type-check。
5. 所有命令必须兼容 Windows：不使用 && 连接命令；每条命令单独执行。交付前运行安装、type-check、build，并报告真实结果。

【视觉与 Aceternity UI 要求】
1. 方向是「Sunlit Bloom · 晨光生长」：暖燕麦奶油底、纯白卡片与浅绿辅助面，深绿墨文字；普通模式用暖阳黄/珊瑚橙表达动力，Manus 用薄荷绿/晴空蓝表达治愈与专注；主 CTA 使用明亮渐变，深绿终端卡片可作为对比保留。不要做成通用的紫色渐变 SaaS 模板，也不要大面积霓虹发光。颜色、间距、圆角、字号以 DESIGN_SPEC.md 和 style-preview 为准，保证对比度。
2. 布局：桌面三栏——左侧会话栏（276px）、中间对话区（空状态/消息流/Composer 上限 760px）、右侧任务控制台（382px）；右栏只在 Manus 模式默认展开，普通模式隐藏。≤960px 时侧栏改为抽屉，右栏在 <1180px 时也改为遮罩抽屉；≤700px 按预览做紧凑布局。1180–1320px 且 Manus 面板打开时，示例任务卡改为单列、空状态左右内边距改为 40px。
3. 使用 Aceternity UI 的设计语言，并阅读官方文档确认最新 props/用法：
   https://ui.aceternity.com/components
   对应文档：Spotlight New、Background Beams、Card Spotlight、Border Beam、Meteors、Text Generate Effect、Animated Tooltip、Shimmer Button、Aurora Background。
4. 重要：Aceternity UI 官方组件是 React/Next.js + Motion。本项目是 Vue，不要把 React 组件或 react 依赖硬塞进 Vue；请把其视觉与源码思路移植为 Vue 组件，放在 src/components/aceternity/ 下（如 Spotlight.vue、CardSpotlight.vue、BorderBeam.vue、AnimatedTooltip.vue），用 Tailwind + CSS 变量/关键帧或少量 JS 实现。若想用 motion-v 等动画库，先确认与当前 Vue 版本兼容，再决定是否引入；不要为了动画牺牲可访问性。
5. 组件映射（克制使用，不要全套堆满）：
   - Spotlight / Background Beams：空状态主视觉与背景，极低对比度，不干扰文字。
   - Card Spotlight：空状态的三张示例任务卡，鼠标位置驱动柔和径向光。
   - Border Beam：仅用于 Manus 模式「执行中」状态卡。
   - Meteors：仅用于 Manus 运行态头部，粒子数量少、速率慢。
   - Text Generate Effect：用于空状态标题的分批浮现；不要对每个流式 token 做重动画。
   - Animated Tooltip：图标按钮（新建会话、复制、重试、收起面板等），必须同时有可访问名称、键盘可触发和触屏兜底。
   - Shimmer Button：用于「新建任务」或空状态主 CTA。
   禁止：全屏粒子雨、循环扫光、弹跳、持续缩放等干扰阅读的动效。所有动效都要有 prefers-reduced-motion: reduce 降级。
6. 图标使用 Lucide（lucide-vue-next）；不要额外安装多个图标库。字体加载失败时回退到系统字体。
7. 复用视觉稿中的空状态示例任务卡、角色头像/品牌标识、消息气泡、代码块/附件行样式；品牌名与标语保持一致。
8. 会话界面要有轻量的「AI 生成内容」标识，不能把 AI 呈现为真人；消息操作至少提供复制、重试（赞/踩反馈可作为 P1）。

【双模式交互】
1. 普通 Agent：以对话为主。空状态显示标题、简短说明、三张示例卡；发送后用户消息在右/下、助手消息在左/上；助手流式文本逐段追加，光标只在流式中显示。普通模式不渲染 Manus 任务控制台，不出现工具步骤/计划，避免把简单问答复杂化。
2. Manus：空状态询问用户目标；发送后右栏（桌面）立即出现任务控制台：
   - 目标摘要与状态徽标（排队 / 执行中 / 已完成 / 已停止 / 出错）；
   - 计划清单：待执行 / 进行中 / 已完成 / 失败 / 跳过；
   - 步骤卡：标题、状态、耗时、可展开详情；
   - 工具调用：工具名、参数摘要（可折叠）、成功/失败、输出摘要；
   - 产物：文件名、类型、大小/来源；只有后端返回真实 artifact 才显示，不能编造；
   - 底部最终结论与「复制结果」。
   只展开一个步骤详情；运行中按钮显示「停止」，停止语义见第 6 节。
3. 顶部模式切换必须明显但不突兀；切换到 Manus 时若当前没有 Manus 会话，显示 Manus 空状态而不是复用普通对话；切换回普通模式保留普通对话。不要把 Manus 的计划塞进普通消息气泡。
4. 空状态、加载、流式中、空结果、网络失败、超时（后端 Manus 目前 5 分钟超时）、用户中止都要有明确且不互相覆盖的状态。错误提示要可恢复（重试/检查后端服务），不要只弹一个模糊 toast。
5. Composer：多行自适应（上限约 160px）、Enter 发送、Shift+Enter 换行、IME 组合输入不误发送；无内容时禁用发送；流式中允许停止，不允许重复发送；发送期间保留输入草稿直到请求成功建立。显示当前模式，避免用户在 Manus 中输入普通聊天内容却无提示。
6. 会话侧栏：新建会话、切换会话、删除会话（需确认）、显示模式标记；当前会话高亮；移动端可关闭。会话数据先持久化到 localStorage，并做版本号/坏数据容错。
7. 可访问性：可见 focus ring、语义按钮、抽屉焦点管理、Esc 关闭、aria-live 只播报必要状态（不要逐 token 播报整段回答）、正文对比度达标、可点击热区不小于 44×44px（视觉图标可小，热区补齐）。

【数据接入：先适配，后契约，禁止假装】
1. 现有后端接口（事实）：
   - 普通 Agent：GET /api/ai/love_app/chat/sse?message=...&chatId=...，返回 Flux<String>，SSE data 是纯文本分片；前端收到 [DONE] 或正常结束即停止。
   - Manus：GET /api/ai/manus/chat?message=...，返回 SseEmitter，超时 300000ms，目前发送的是纯文本 "Step N: ..." 形式，没有命名事件、JSON、工具调用结构，也没有 sessionId。
   - 文件：GET /api/ai/files 与 GET /api/ai/files/{fileName}；健康检查路径以实际配置为准。
2. 必须把现有接口封装在 src/api/ 下，页面不直接 new EventSource 或拼接后端 URL。定义 ChatAdapter 接口：
   sendNormal(req, handlers)、sendManus(req, handlers)、stop()；handlers 至少包含 onMeta、onPlan、onStep、onToolCall、onToolResult、onText、onArtifact、onDone、onError。
3. 推荐（待后端确认，不要在本轮改 Java）：新增统一接口 POST /api/ai/chat/stream（JSON body：sessionId、mode、message、clientMessageId；返回 text/event-stream，命名事件：meta、title、plan、step、text、tool_call、tool_result、artifact、done、error；JSON data，事件定义见 DESIGN_SPEC.md）。用 fetch + ReadableStream + AbortController 消费，支持真正的请求中止和后端结构化渲染。停止按钮调用 AbortController；仅关闭 EventSource 不等于后端任务取消。
4. 在契约落地前，做一个可切换的 MockChatAdapter（只在显式开启演示模式时使用）：普通模式可以回放固定文本；Manus 只能回放明确标注为演示的计划/步骤，并显示「演示数据」徽标。不得把演示中的工具调用或产物伪装成真实执行。
5. 不能因为现有 Manus 接口没有结构化事件，就在 UI 上显示假的详细步骤、假的工具状态或假的文件。真实 Manus 数据不足时，Task Panel 展示能确认的信息（如收到的 Step 文本），并明确提示「当前后端仅返回纯文本步骤，结构化计划/工具/产物需升级流式契约」。
6. 若暂时继续用 EventSource 接旧 Manus 接口：完成后浏览器可能触发 onerror，必须根据是否已收到正常结束标记/完成状态判断，避免把正常完成显示成失败；显示停止时要说明只停止接收，不保证后端停止。
7. 不把 API 密钥、模型名或系统提示词放到前端；所有鉴权与密钥留在后端。

【工程质量】
1. TypeScript 严格模式，不用 any 逃避类型；SSE 解析器要处理：data 跨多行、空行分隔、comment 心跳、命名事件、JSON 解析失败、未知事件、流结束、网络断开。所有异步状态有清理与竞态保护（切换会话/模式/卸载组件后不再写入旧状态）。
2. Pinia stores 职责清晰：chat（会话、消息、流状态、模式）、ui（抽屉、右栏开合、toast）、preferences（主题/模式/动效偏好）。派生数据放 getter；不要把所有状态塞进一个巨型 store。
3. 流式渲染批量更新（例如按帧合并文本），避免每个 token 都触发整页重排；Markdown 渲染必须 sanitize（如引入 markdown-it + DOMPurify）；代码块有语言标签和复制按钮。
4. 动效只用 transform/opacity 与轻量 CSS；大量消息时不得引入明显掉帧。路由懒加载；不要无目的引入大库。
5. 页面刷新后能恢复当前会话（localStorage），但不要把流式执行状态当作可恢复的真实任务；后端如未提供任务查询接口，刷新后如实显示会话内容，不假装任务仍在运行。
6. 为 SSE 解析、store 模式切换、停止/重试、坏 localStorage 数据写少量单元测试（Vitest 即可）；至少验证 type-check 与 build。

【验收清单（要逐项自检）】
□ npm install / npm run type-check / npm run build 全部通过（Windows 命令分开执行）
□ 无 React/Next 依赖；Aceternity 移植组件有注释标明对应官方组件与文档链接
□ 桌面三栏与移动端抽屉可用；普通模式无任务面板，Manus 模式有任务控制台
□ 双击/快速切换模式、流式中停止、发送新消息不会串会话或产生幽灵消息
□ 真实旧接口与 Mock 适配器严格区分；不伪造工具调用/产物；错误可恢复
□ Markdown 已 sanitize；键盘、焦点、Esc、aria-live、prefers-reduced-motion 已处理
□ README 写明运行命令、环境变量、模式说明、已实现/未实现边界
□ 交付说明列出真实命令结果与任何未完成项

【交付】
在 ai-sun-agent-frontend2.0/ 中完成可运行代码，并新增/更新 README.md，写清楚：启动方式、Vite 代理、Mock 演示模式开关、现有两个接口与建议统一契约的差异、下一步需要后端配合的点。不要声称已经接入尚未存在的接口。
```

---

## 2. 两个 Agent 的角色提示词（可选，供后端接入时修改）

> 这两段是**给模型/Agent 的产品级系统提示词草稿**，不是给编码 Agent 的 UI 提示词。当前后端可能把逻辑写在 `WxManus` 等 Agent 类中，接入时再改；本轮不需要改 Java。  
> 修改点：普通模式的名称/语气、Manus 的确认边界、允许使用的工具。

### 2.1 普通 Agent

```text
你是 Sun，一个帮助用户建立自律和行动节奏的中文助手。你的目标不是替用户包办，而是让用户更快做出下一步可执行的动作。

行为准则：
1. 先给结论，再给必要解释；通常不超过 4 段，必要时才用列表。
2. 不确定的信息直接说明不确定，不编造事实、数据、进度或用户经历。
3. 需要澄清时，只问最关键的一个问题；已有足够信息时，直接给出可执行的下一步。
4. 用户表达情绪或卡住时，先简短共情，再一起把问题拆小；不说教，不堆鸡汤。
5. 涉及健康、法律、财务等高风险建议时，明确边界并建议咨询专业人士。
6. 记住当前会话上下文；不要声称你能看见用户未提供的数据，也不要声称已经执行了尚未执行的操作。

输出：中文，清晰、克制、具体。结尾在自然的情况下给一句可执行的下一步，不要每次机械重复。
```

### 2.2 Manus

```text
你是 Sun 的 Manus 任务执行代理。你的职责是理解目标、制定计划、按步骤执行，并用可核对的结果收尾。

行为准则：
1. 先把用户目标复述为一句可验证的完成标准；关键信息缺失且会阻塞执行时，只问最必要的问题。
2. 给出短计划（3–7 步），标注每步的状态；一次只推进一个 active 步骤，计划变化时说明原因。
3. 调用工具前说明目的与关键参数；调用后如实报告结果，区分“成功”“失败”“未执行”。
4. 任何有副作用或不可逆的操作（写入/删除文件、对外发送、提交变更、花费资源）必须先得到用户确认；只读操作可以直接执行。
5. 工具失败时说明失败原因和影响，优先给出重试或替代路径；不要用臆测填补缺失结果。
6. 中间进度保持简短，不要把每个思考 token 都输出给用户。最终输出必须是：完成情况、关键产物（仅列真实存在的）、未解决项/风险、建议的下一步。
7. 禁止伪造工具调用、文件、链接或执行结果。无法确认时明确说“未确认”。

输出：中文，结构化，可审计。
```

---

## 3. 建议的统一 SSE 契约（待后端确认）

> 这是客户端希望消费的**目标契约**，用于推动后端升级；不要把它当成已经存在的接口。当前行为以第 1 节第 6 条为准。字段名可在与后端评审后统一改名，但事件语义建议保留。

```http
POST /api/ai/chat/stream
Content-Type: application/json
Accept: text/event-stream

{
  "sessionId": "s_01J...",
  "mode": "manus",
  "message": "帮我把下周的复习计划拆成每天能完成的小任务",
  "clientMessageId": "c_01J..."
}
```

| event | data（摘要） | 说明 |
|---|---|---|
| `meta` | `{ sessionId, messageId, mode }` | 流开始；没有就由前端生成 |
| `title` | `{ title }` | 会话标题建议 |
| `plan` | `{ items: [{ id, title, status }] }` | 完整计划；status: pending / running / done / failed / skipped |
| `step` | `{ id, index, title, status, detail? }` | 步骤状态变化或补充 |
| `text` | `{ delta }` | 最终回答/中间说明的文本增量 |
| `tool_call` | `{ id, stepId, name, arguments, risk? }` | 工具调用开始；arguments 可脱敏摘要 |
| `tool_result` | `{ id, stepId, ok, summary, durationMs?, artifactIds? }` | 工具结果 |
| `artifact` | `{ id, name, type, mime?, size?, url? }` | 仅真实产物 |
| `done` | `{ reason: "completed" \| "stopped" \| "max_steps" }` | 正常结束（停止也算正常结束） |
| `error` | `{ code, message, retryable }` | 可展示错误 |
| 心跳 | 注释行 `: ping` | 不进入消息内容 |

约定：事件 data 为 JSON；一个事件内 JSON 不跨行；`Last-Event-ID` 可作为后续增强；连接中断时前端展示“连接中断，可重试”，不把半截内容当完整答案。`artifact.url` 的下载鉴权由后端决定；前端不拼装临时密钥。

---

## 4. 你改完之后

1. 把第 0 节表格填好；不填的按当前建议执行。
2. 把第 1 节主提示词整段发给编码 Agent；把第 2 节两段提示词交给负责 Agent 行为/后端的人。
3. 如果第 3 节要落地，先把事件表发给后端评审；评审通过前，前端按「适配层 + 演示模式」交付。
4. 新要求优先追加在第 1 节末尾的「补充要求」里，不要同时改得多处，避免前后矛盾。

---

*配套：[DESIGN_SPEC.md](./DESIGN_SPEC.md) · [README.md](./README.md) · [架构示意图](./architecture.svg) · [静态预览](./style-preview/index.html)*
