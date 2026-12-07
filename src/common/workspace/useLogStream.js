import { useCallback, useRef } from 'react'
import { read } from '../api/client.js'
import { useResource } from './useResource.js'

export const logLevels = { normal: 'monitoring.general', info: 'monitoring.info', warning: 'monitoring.warning', critical: 'monitoring.critical' }
export const initialLogFilter = { normal: false, info: true, warning: true, critical: true }
export const logSeverity = { 1: 'monitoring.general', 2: 'monitoring.info', 4: 'monitoring.warning', 8: 'monitoring.critical' }
export const logPageSizes = [10, 20, 30, 50]

export function useLogStream(type, filter, follow) {
  const stored = useRef({ filter, lastId: -1, items: [] })
  const load = useCallback(async (signal) => {
    if (stored.current.filter !== filter) stored.current = { filter, lastId: -1, items: [] }
    const previous = stored.current
    const delta = await read('log/' + type, { ...filter, last_known_id: previous.lastId }, signal)
    if (signal.aborted || stored.current !== previous || !delta.length) return previous
    const items = [...previous.items, ...delta].slice(-1500)
    const lastId = delta.reduce((highest, entry) => Math.max(highest, entry.id), previous.lastId)
    stored.current = { filter, lastId, items }
    return stored.current
  }, [type, filter])
  const { data, error, reload } = useResource(load, follow ? 2500 : 0)
  function reset() {
    stored.current = { filter, lastId: -1, items: [] }
    reload()
  }
  return { data: data && data.filter === filter ? data.items : null, error, reload, reset }
}
