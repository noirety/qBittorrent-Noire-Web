import { MessageError } from '../i18n/MessageError.js'

export function displaySetting(field, value) {
  if (field.type === 'connection-limit') {
    const enabled = value > 0
    return { enabled, limit: enabled ? value : field.defaultLimit }
  }
  if (field.type === 'watched-folders') {
    return Object.entries(value ?? {}).map(([directory, target], id) => ({
      id, directory,
      destination: target === 0 ? 'watched' : typeof target === 'string' && target ? 'custom' : 'default',
      savePath: typeof target === 'string' ? target : '',
    }))
  }
  if (field.key === 'auto_delete_mode') return value === 1 || value === 2
  if (field.type === 'textarea' && typeof value === 'object') return JSON.stringify(value ?? {}, null, 2)
  if (typeof value === 'number' && field.scale > 1) return value / field.scale
  return value ?? ''
}

export function serializeSetting(field, value, original) {
  if (field.type === 'connection-limit') {
    if (!value.enabled) return -1
    const limit = Number(value.limit)
    if (Number.isInteger(limit) && limit >= field.min && limit <= field.max) return limit
    throw new MessageError('errors.invalidNumber', undefined, { field: field.label })
  }
  if (field.type === 'watched-folders') return serializeWatchedFolders(value, original)
  if (field.key === 'auto_delete_mode') {
    if (!value) return 0
    return original === 2 ? original : 1
  }
  if (field.type === 'number' || typeof original === 'number') {
    const number = Number(value)
    const invalidNumberText = field.suggestions && !/^-?(?:\d+\.?\d*|\.\d+)(?:e[+-]?\d+)?$/i.test(String(value).trim())
    if (value === '' || invalidNumberText || !Number.isFinite(number) || (field.min != null && number < field.min)
      || (field.max != null && number > field.max)) throw new MessageError('errors.invalidNumber', undefined, { field: field.label })
    return number * (field.scale ?? 1)
  }
  if (typeof original === 'object' && original !== null) {
    try {
      const parsed = JSON.parse(value)
      if (!parsed || typeof parsed !== 'object' || Array.isArray(original) !== Array.isArray(parsed)) throw new Error()
      return parsed
    } catch {
      throw new MessageError('errors.invalidJson', undefined, { field: field.label })
    }
  }
  return value
}

const absolutePath = /^(?:\/|[a-z]:[\\/]|\\\\[^\\])/i

function serializeWatchedFolders(rows, original) {
  const directories = new Map()
  for (const { directory, destination, savePath } of rows) {
    if (!absolutePath.test(directory)) throw new MessageError('errors.invalidWatchedFolderPath')
    if (directories.has(directory)) throw new MessageError('errors.duplicateWatchedFolder', { path: directory })
    if (destination === 'custom' && !absolutePath.test(savePath)) {
      throw new MessageError('errors.invalidWatchedFolderSavePath', { path: directory })
    }
    let target = 1
    if (destination === 'watched') target = 0
    if (destination === 'custom') target = savePath
    // A default-location value of 1 leaves an existing save path intact in the legacy API.
    const previousTarget = original?.[directory]
    if (destination === 'default' && (previousTarget === 0 || (typeof previousTarget === 'string' && previousTarget))) target = ''
    directories.set(directory, target)
  }
  return Object.fromEntries(directories)
}
