export function safeExternal(value, allowMagnet = false) {
  try {
    const url = new URL(value)
    if (url.protocol === 'https:' || url.protocol === 'http:' || (allowMagnet && url.protocol === 'magnet:')) return url.href
  } catch { /* The supplied link is unavailable. */ }
  return ''
}

export function downloadFile(file, filename) {
  const url = URL.createObjectURL(file)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  try {
    document.body.append(link)
    link.click()
  } finally {
    link.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
  }
}

export async function copyText(value, fallbackLabel) {
  if (navigator.clipboard && window.isSecureContext) {
    try {
      await navigator.clipboard.writeText(value)
    } catch {
      window.prompt(fallbackLabel, value)
    }
    return
  }
  const field = document.createElement('textarea')
  field.value = value
  field.className = 'clipboard-field'
  const active = document.activeElement
  const container = active?.closest('[role="dialog"]') ?? document.body
  try {
    container.append(field)
    field.select()
    if (!document.execCommand('copy')) window.prompt(fallbackLabel, value)
  } catch {
    window.prompt(fallbackLabel, value)
  } finally {
    field.remove()
    active?.focus()
  }
}
