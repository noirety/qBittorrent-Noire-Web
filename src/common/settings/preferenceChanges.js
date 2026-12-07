import { apiAtLeast } from '../api/client.js'
import { settings } from './settingsSchema.js'
import { serializeSetting } from './settingValues.js'

export const allFields = Object.values(settings).flatMap((groups) => Object.values(groups).flat())

export function preferenceChanges(draft, original, apiVersion) {
  const changes = {}
  for (const field of allFields) {
    const { key } = field
    if (!Object.hasOwn(draft, key) || (key === 'web_ui_password' && !draft[key])) continue
    const value = serializeSetting(field, draft[key], original[key])
    if (JSON.stringify(value) !== JSON.stringify(original[key])) changes[key] = value
  }
  const independentLimits = apiAtLeast('2.11.6', apiVersion)
  for (const key of ['max_ratio', 'max_seeding_time', 'max_inactive_seeding_time']) {
    const enabledKey = key + '_enabled'
    if (!Object.hasOwn(original, enabledKey) || (!Object.hasOwn(changes, key) && !Object.hasOwn(changes, enabledKey))) continue
    const enabled = changes[enabledKey] ?? original[enabledKey]
    if (!enabled) {
      delete changes[key]
      continue
    }
    const field = allFields.find((field) => field.key === key)
    changes[key] = changes[key] ?? serializeSetting(field, original[key] ?? '', original[key])
    if (independentLimits) delete changes[enabledKey]
    else changes[enabledKey] = true
  }
  return changes
}
