export class MessageError extends Error {
  constructor(key, values, labelKeys) {
    super(key)
    this.key = key
    this.values = values
    this.labelKeys = labelKeys
  }
}

export function errorText(error, t) {
  if (error instanceof MessageError && error.key) {
    const values = { ...error.values }
    for (const [field, key] of Object.entries(error.labelKeys ?? {})) values[field] = t(key)
    return t(error.key, values)
  }
  return error ? error.message ?? String(error) : ''
}
