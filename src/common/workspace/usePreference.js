import { useEffect, useState } from 'react'
import { preferenceKey, readPreference } from './preferences.js'

export function usePreference(key, initial) {
  const [value, setValue] = useState(() => readPreference(key, initial))
  useEffect(() => {
    try { localStorage.setItem(preferenceKey(key), JSON.stringify(value)) } catch { /* Per-tab state still works. */ }
  }, [key, value])
  return [value, setValue]
}
