# Sun · AI 自律 2.0 — 双模式 Agent 前端

一个可运行的 Vue 3 前端，把「普通 Agent」和「Manus」放在同一套对话体验里：

- **普通 Agent**：自律教练型对话，支持流式输出、Markdown、代码块复制。
- **Manus**：多步骤任务模式，右侧任务控制台展示计划、步骤、工具调用和产物。
- 浅色「Sunlit Bloom · 晨光生长」视觉系统；Aceternity UI 的动效组件以 Vue 组件形式移植。

![普通 Agent 演示会话](docs/screenshots/03-normal-demo.png)

![Manus 任务控制台](docs/screenshots/06-manus-done.png)

## 快速开始

在 `ai-sun-agent-frontend2.0` 目录下，每条命令单独执行：

```powershell
npm install
```

```powershell
npm run dev
```

默认访问地址：<http://127.0.0.1:5174/>

首次打开是**真实接口模式**，不会自动展示演示数据。如果后端 `http://localhost:8123` 没有启动，发送消息会看到可操作的连接错误。想直接体验完整界面，请打开左下角「偏好设置」，开启「演示模式」；演示模式下的消息都带有「示例」标记，侧栏也会显示「示例数据」。

## 常用脚本

| 命令 | 作用 |
|---|---|
| `npm run dev` | 启动开发服务器（5174，`/api` 代理到 `http://localhost:8123`） |
| `npm run type-check` | 运行 `vue-tsc` 类型检查 |
| `npm test` | 运行 Vitest 单元测试 |
| `npm run build` | 生成生产构建到 `dist/` |
| `npm run preview` | 预览生产构建（4174） |

需要 Node.js 20 或更高版本。

## 已实现功能

- **路由**：`/chat` 与 `/chat/:sessionId`；无效会话会回到 `/chat`。
- **双模式会话**：普通 / Manus 各自保留会话列表、当前会话和输入草稿；切换模式不会串线。
- **流式对话**：`fetch` + `ReadableStream` + `AbortController`，按帧消费 SSE；停止后保留已生成内容并允许重试最后一条失败/停止的回复。
- **Manus 任务控制台**：计划进度、步骤时间线、工具调用标签、工具终端样式日志、产物列表；窄屏时变成抽屉，桌面端可折叠。演示模式的产物是一份可直接下载的示例 PDF：`public/demo/7_day_early_sleep_plan.pdf`。
- **演示模式**：普通模式和 Manus 两套本地脚本；Manus 会产出 5 个步骤、2 次工具调用和 1 个产物。所有演示内容都有明确标记，不冒充真实执行结果。
- **提示词库**：抽屉内提供普通 Agent / Manus 两段可复制的角色提示词，以及一段可编辑的「方案微调单」。
- **偏好设置**：演示模式、真实接口传输方式（现有接口 / 统一 SSE）、减少动效、清空本地数据。
- **本地持久化**：会话、草稿和偏好写入 `localStorage`；删除会话前会二次确认。
- **Markdown 安全渲染**：markdown-it + DOMPurify，原始 HTML 禁用，外部链接加 `target` / `rel`，代码块提供复制按钮。
- **响应式与无障碍**：窄屏侧栏/任务面板抽屉、焦点样式、对话框键盘关闭、IME 输入不误发送、`prefers-reduced-motion` 支持。

## 后端对接

现有后端是 Spring Boot：`server.port=8123`，`server.servlet.context-path=/api`。开发环境由 Vite 代理 `/api`：

```ts
// vite.config.ts
'/api': {
  target: 'http://localhost:8123',
  changeOrigin: true,
}
```

真实接口模式下默认使用现有接口（`legacy`）：

- 普通 Agent：`GET /api/ai/love_app/chat/sse?message=...&chatId=...`
- Manus：`GET /api/ai/manus/chat?message=...`

这两个接口当前只返回纯文本。Manus 的纯文本步骤（例如 `Step 1: ...`）只作为原始文本展示，不伪造结构化的计划、工具或产物。如果步骤文本里包含工具的真实生成路径（例如 `PDF generated successfully to: ...\tmp\pdf\xxx.pdf`、`File written successfully to: ...`），前端会据此在「产物」中列出文件并提供打开/下载链接；旧会话在下次打开时也会自动补出该链接。对应的后端文件读取接口：

- `GET /api/ai/files/pdf/{fileName}`
- `GET /api/ai/files/file/{fileName}`
- `GET /api/ai/files/download/{fileName}`

修改 `FileController` 后需要重新编译并重启后端。

结构化的任务控制台需要后端提供命名 SSE 事件；前端已经预留统一协议：

- `POST /api/ai/chat/stream`

事件类型与字段见 [`DESIGN_SPEC.md`](./DESIGN_SPEC.md) 和 [`PROMPT.md`](./PROMPT.md)。在偏好设置里把「真实接口传输」切到「统一 SSE（待后端）」即可启用，但需要后端先实现该接口。

### 环境变量

复制 `.env.example` 为 `.env.local` 后按需修改：

| 变量 | 默认值 | 说明 |
|---|---|---|
| `VITE_API_BASE` | `/api` | API 基础地址；可写成完整地址（如 `http://localhost:8123/api`） |
| `VITE_CHAT_TRANSPORT` | `legacy` | `legacy` 使用现有两个接口；`unified` 使用 `POST /ai/chat/stream` |

本地偏好保存在 `localStorage` 的 `sun.preferences.v1` 与 `sun.chat.v2` 中。当前没有登录、云端同步、服务端会话查询或附件上传；Manus 正在运行或会话被刷新时，本地记录会安全地收尾，不会假装任务仍在后端执行。

## 项目结构

```text
src/
  api/
    adapters/       # legacy / unified 真实适配器、演示适配器、统一接口
    config.ts       # API 基础地址、超时、传输方式
    files.ts        # 产物下载/预览的 URL 处理
    sse.ts          # 增量 SSE 解析 + ReadableStream 消费
  components/
    aceternity/     # 9 个 Aceternity 风格 Vue 组件
    chat/           # 空状态、消息、消息列表、输入框
    common/         # BaseDialog、确认框、Toast
    layout/         # 侧栏、顶栏
    mission/        # Manus 任务控制台
  composables/      # 发送/重试/停止、媒体查询、焦点陷阱
  router/           # /chat 与 /chat/:sessionId
  stores/           # 会话状态、界面状态、偏好、本地持久化
  styles/           # base.css（设计令牌与基础视觉）+ app.css（组件样式）
  types/            # 消息、SSE、适配器类型
  utils/            # Markdown、标签、剪贴板、ID、存储
  views/ChatView.vue
PROMPT.md           # 设计阶段的生成提示词，已保留
DESIGN_SPEC.md      # 设计令牌、接口契约、验收依据
style-preview/      # 设计阶段的静态视觉稿，可离线打开
architecture.svg    # 架构示意图
docs/screenshots/   # 本实现的浏览器验收截图
```

## 测试与验收

```powershell
npm run type-check
```

```powershell
npm test
```

```powershell
npm run build
```

单元测试覆盖 SSE 分帧/流式解码、Markdown 清洗与代码复制、演示适配器的普通/Manus 流程以及计划与工具步骤 ID 的一致性。

浏览器验收已在 1440px 与 390px 两种视口、headless Chrome 中完成，覆盖：普通模式空态与演示流式对话、Manus 空态/执行中/完成态、提示词抽屉、偏好设置、删除确认、附件限制提示、移动端任务面板和侧栏抽屉。截图位于 [`docs/screenshots/`](./docs/screenshots/)：

| 截图 | 内容 |
|---|---|
| `01-empty.png` | 普通模式初始空态 |
| `03-normal-demo.png` | 普通模式演示会话（Markdown、代码块） |
| `04-manus-empty.png` / `06-manus-done.png` | Manus 空态 / 完成态 |
| `05-manus-running.png` | Manus 执行中 |
| `07-prompt-sheet.png` / `08-preferences.png` | 提示词库 / 偏好设置 |
| `09-delete-confirm.png` | 删除会话确认 |
| `10-mobile-mission.png` ~ `12-mobile-sidebar.png` | 390px 移动端视图 |

## 说明与边界

- Aceternity UI 官方组件面向 React；这里保持设计语言一致，在 Vue 中重写为 `src/components/aceternity/` 下的独立组件，不引入 React 运行时。
- 本轮没有修改 Java 后端。真实模式下界面显示什么，取决于后端实际返回什么；演示数据仅用于确认视觉与交互。
- 设计阶段的提示词与令牌记录在 [`PROMPT.md`](./PROMPT.md) 和 [`DESIGN_SPEC.md`](./DESIGN_SPEC.md)，可作为后续改版或交接给编码 Agent 的依据。
