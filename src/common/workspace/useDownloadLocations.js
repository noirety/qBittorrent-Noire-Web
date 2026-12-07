import { usePreference } from './usePreference.js'

export function parseDownloadLocations(text) {
  return [...new Set(text.split(/\r?\n/).map((path) => path.trim()).filter(Boolean))]
}

export function useDownloadLocations() {
  const [storedLocations, saveDownloadLocations] = usePreference('download-locations', [])
  const [lastSavePath, setLastSavePath] = usePreference('last-save-path', '')
  const downloadLocations = Array.isArray(storedLocations)
    ? storedLocations.filter((path) => typeof path === 'string' && path) : []
  return { downloadLocations, saveDownloadLocations, lastSavePath, setLastSavePath }
}
