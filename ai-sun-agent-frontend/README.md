# AI Sun Agent 前端

为「AI 自律管家」后端（Spring Boot + Spring AI Alibaba）配套的 Web 前端，提供 **普通 Agent** 与 **Manus 超级智能体** 两种对话模式，风格参考 [ai-manus](https://github.com/Simpleyyt/ai-manus)。

## 技术栈

- Vue 3 + TypeScript + Vite 5
- Tailwind CSS 3
- Vue Router 4 + Pinia 2
- 原生 `fetch` / `EventSource`（无额外 HTTP 依赖）

## 快速开始

```bash
# 安装依赖（Node 18+；本机 pnpm 需 Node ≥22，建议用 npm）
npm install

# 启动开发服务器（默认 http://localhost:5173）
npm run dev

# 生产构建
npm run build
```

开发环境通过 Vite 代理把 `/api` 转发到后端 `http://localhost:8123`（对应 Spring Boot 的 `server.port=8123`、`context-path=/api`）。

## 目录结构

```
src/
├── main.ts                # 入口
├── App.vue                # 布局（侧边栏 + 路由出口）
├── types.ts               # 类型定义
├── config/prompts.ts      # 三份默认提示词
├── api/
│   ├── chat.ts            # 普通 Agent SSE + Manus SSE 接口
│   └── demo.ts            # 演示模式模拟数据
├── stores/
│   ├── settings.ts        # apiBase / 模型 / 演示模式
│   ├── prompts.ts         # 提示词（localStorage 持久化）
│   └── chat.ts            # 会话 / 消息 / 流式收发
├── components/
│   ├── Sidebar.vue        # 侧边栏（模式切换 / 会话列表 / 导航）
│   ├── ChatMessage.vue    # 消息（含 Manus 步骤流渲染）
│   └── ChatInput.vue      # 输入框
├── views/
│   ├── ChatView.vue       # 对话页
│   ├── PromptView.vue     # 提示词编辑页
│   └── SettingsView.vue   # 设置页
└── utils/                 # markdown 渲染 / 存储 / id
```

## 与后端的对接情况

| 模式 | 前端调用 | 后端现状 |
| --- | --- | --- |
| 普通 Agent | `GET /api/ai/love_app/chat/sse?message=…&chatId=…`（SSE 流式） | ✅ 已暴露（`Flux<String>`） |
| Manus | `GET /api/ai/manus/chat?message=…`（SSE） | ✅ 已暴露（`SseEmitter`） |

### 1. 普通 Agent 接口（流式 SSE）

后端 `AiController` 已暴露 `GET /api/ai/love_app/chat/sse`，返回 `SunApp.doChatByStream()` 的 `Flux<String>`（`produces = text/event-stream`）。每个 `data` 是内容分片，前端用 `EventSource` 逐片累加到 AI 消息（参照 `LoveMaster.vue` 逻辑），收到 `[DONE]` 或连接关闭时结束。

`chatId` 用于 `MessageChatMemoryAdvisor` 的多轮记忆：前端把当前会话 id 作为 `chatId` 传入，保证同一会话内上下文连续。另有同步接口 `GET /api/ai/love_app/chat/sync` 与 `SseEmitter` 版本 `/api/ai/love_app/chat/sse/emitter`，前端默认使用 `…/chat/sse`。

### 2. Manus 的 SSE 数据格式（现状）

后端 `BaseAgent.runStream()` 通过 `SseEmitter.send(String)` 输出**未命名事件**，每条是一个步骤结果字符串：

```
Step 1: 工具 WebSearchTool 返回的结果：<响应数据>
Step 2: 思考完成 - 无需行动
Step 3: 工具 doTerminate 返回的结果：任务结束
```

前端用 `EventSource` 的 `onmessage` 接收，并解析成「思考 / 工具结果 / 异常」卡片展示。

### 3. 可选的 Manus 结构化 SSE 升级（推荐）

当前后端只把「工具结果」发到前端，**没有把思考内容、工具调用参数、最终答案**单独下发，所以前端 Manus 视图目前主要展示工具结果卡片。若想获得更丰富的展示（思考 → 工具调用 → 工具结果 → 最终答案），可在 `ToolCallAgent.think()/act()` 里发送命名事件，前端已预埋对 `thought` / `tool_call` / `tool_result` / `final` 的监听，无需改前端：

```java
// think() 里，调用大模型拿到 assistantMessage 后：
sseEmitter.send(SseEmitter.event().name("thought").data(assistantMessage.getText()));
// 解析到工具调用时：
for (AssistantMessage.ToolCall tc : toolCallList) {
    sseEmitter.send(SseEmitter.event().name("tool_call")
        .data(tc.name() + "|" + tc.arguments()));
}
// act() 执行完工具后：
sseEmitter.send(SseEmitter.event().name("tool_result").data(results));
// 任务最终结束时（doTerminate 之后）：
sseEmitter.send(SseEmitter.event().name("final").data("最终答案..."));
```

> 这需要给 `BaseAgent` 的 `runStream()` 传入 `sseEmitter` 引用到 `step()`，属于可选后端改造。

## 演示模式

「设置 → 演示模式」开启后，前端不请求后端，改用内置模拟数据（方便先看界面效果）。默认关闭。

## 提示词

「提示词」页可编辑三份提示词（普通 Agent 系统提示词 / Manus 系统提示词 / Manus 下一步提示词），默认值与后端 `SunApp.SYSTEM_PROMPT`、`WxManus.systemPrompt`、`WxManus.NEXT_STEP_PROMPT` 对应。修改保存在浏览器 localStorage，**不会自动写回后端**；如需落库/写回后端，需另加接口。
