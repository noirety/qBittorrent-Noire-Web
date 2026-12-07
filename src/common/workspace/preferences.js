export const preferenceKey = (key) => 'qbt-noire.v1.' + key

export function readPreference(key, initial) {
  try {
    return JSON.parse(localStorage.getItem(preferenceKey(key))) ?? initial
  } catch {
    return initial
  }
}
