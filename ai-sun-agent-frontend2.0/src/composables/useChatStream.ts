import { createChatAdapter } from '@/api/adapters'
import { useChatStore } from '@/stores/chat'
import { usePreferencesStore } from '@/stores/preferences'
import { useUiStore } from '@/stores/ui'

/**
 * 把“当前 UI 偏好”注入聊天状态机：页面只调用 send / retry / stop，
 * 不直接接触网络协议或 EventSource。
 */
export function useChatStream() {
  const chat = useChatStore()
  const preferences = usePreferencesStore()
  const ui = useUiStore()

  function makeAdapter() {
    return createChatAdapter({
      demo: preferences.demoEnabled,
      transport: preferences.transport,
    })
  }

  async function send(preset?: string): Promise<void> {
    if (chat.isStreaming) return
    const source = preset ?? chat.currentDraft
    const text = source.trim()
    if (!text) {
      ui.toast('先写下一件想推进的小事，再发送。', 'info')
      return
    }
    await chat.sendMessage(text, makeAdapter())
  }

  function retry(messageId: string): void {
    if (chat.isStreaming) return
    void chat.retryMessage(messageId, makeAdapter())
  }

  function stop(): void {
    const result = chat.stop()
    if (!result) return
    ui.toast(
      result.serverCancel
        ? '已停止本次生成。'
        : '已停止接收。旧接口不保证后端任务已停止，请以服务端日志为准。',
      'info',
    )
  }

  return { send, retry, stop }
}
