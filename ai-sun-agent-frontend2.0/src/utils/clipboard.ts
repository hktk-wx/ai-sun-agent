/**
 * 剪贴板写入：优先异步 Clipboard API，非安全上下文或权限被拒时退回
 * textarea + execCommand。两条路都失败才返回 false。
 */
export async function copyText(text: string): Promise<boolean> {
  if (!text) return false
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // 某些浏览器会拒绝权限，继续尝试旧 API。
  }

  try {
    const helper = document.createElement('textarea')
    helper.value = text
    helper.setAttribute('readonly', '')
    helper.style.position = 'fixed'
    helper.style.opacity = '0'
    document.body.appendChild(helper)
    helper.select()
    const copied = document.execCommand('copy')
    helper.remove()
    return copied
  } catch {
    return false
  }
}
