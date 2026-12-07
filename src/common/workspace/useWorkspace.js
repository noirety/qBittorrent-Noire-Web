import { MessageError } from '../i18n/MessageError.js'
import { useEffect, useMemo, useRef, useState } from 'react'
import { apiAtLeast, getServerVersions, isSessionExpired, read, readPreferences, readServerVersions } from '../api/client.js'
import { indexTrackers } from '../transfers/trackers.js'
import { nameOrder } from '../transfers/transferList.js'
import { blankSnapshot, mergeSnapshot } from './snapshot.js'

export function useWorkspace(onExpired) {
  const [snapshot, setSnapshot] = useState(blankSnapshot)
  const store = useRef(snapshot)
  const [connection, setConnection] = useState({ loading: true, error: '' })
  const [{ version, apiVersion }, setVersions] = useState(getServerVersions)
  const [usesSubcategories, setUsesSubcategories] = useState(false)
  const startRefresh = useRef(() => {})
  const reloadPreferences = useRef(() => {})

  useEffect(() => {
    const controller = new AbortController()
    const signal = controller.signal
    let timer
    let running = false
    let queued = false
    let resync = false
    let retries = 0

    reloadPreferences.current = async () => {
      try {
        const preferences = await readPreferences(signal)
        if (!signal.aborted) setUsesSubcategories(Boolean(preferences.use_subcategories))
      } catch {
        // The main poll reports connection and authentication failures.
      }
    }
    async function refresh(reset = false) {
      resync ||= reset
      clearTimeout(timer)
      if (running) {
        queued = true
        return
      }
      running = true
      const previous = store.current
      try {
        const rid = resync ? 0 : previous.rid
        resync = false
        const reply = await read('sync/maindata', { rid }, signal)
        if (signal.aborted) return
        if (!Number.isInteger(reply.rid)) throw new MessageError('errors.missingSyncRevision')
        if (retries) {
          setVersions(await readServerVersions(signal))
          void reloadPreferences.current()
        }
        const next = mergeSnapshot(rid === 0 ? blankSnapshot() : previous, reply)
        store.current = next
        setSnapshot(next)
        setConnection({ loading: false, error: '' })
        retries = 0
      } catch (error) {
        if (signal.aborted) return
        if (isSessionExpired(error)) {
          onExpired()
          return
        }
        retries++
        resync = true
        setConnection({ loading: false, error })
      } finally {
        running = false
      }
      if (signal.aborted) return
      if (queued) {
        queued = false
        void refresh()
      } else {
        const delay = retries ? Math.min(15_000, 1500 * 2 ** (retries - 1))
          : Math.max(600, Number(store.current.server.refresh_interval) || 1500)
        timer = setTimeout(refresh, delay)
      }
    }
    const reconnect = () => refresh(true)
    startRefresh.current = reconnect
    window.addEventListener('online', reconnect)
    void refresh(true)
    void reloadPreferences.current()
    return () => {
      controller.abort()
      clearTimeout(timer)
      window.removeEventListener('online', reconnect)
    }
  }, [onExpired])

  const rows = useMemo(() => Object.values(snapshot.torrents), [snapshot.torrents])
  const trackerIndex = useMemo(() => indexTrackers(snapshot.trackers), [snapshot.trackers])
  const categories = useMemo(() => Object.keys(snapshot.categories).sort(nameOrder.compare), [snapshot.categories])
  const tagNames = useMemo(() => [...snapshot.tags].sort(nameOrder.compare), [snapshot.tags])
  return { snapshot, categories, tagNames, rows, trackerIndex, connection, version, apiVersion,
    usesSubcategories: apiAtLeast('2.15.0', apiVersion) || usesSubcategories,
    refresh: () => startRefresh.current(), refreshPreferences: () => reloadPreferences.current() }
}
