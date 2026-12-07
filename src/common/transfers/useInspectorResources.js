import { useCallback, useRef } from 'react'
import { read } from '../api/client.js'
import { mergeRecords } from '../workspace/snapshot.js'
import { useResource } from '../workspace/useResource.js'

function useTorrentResource(endpoint, hash, interval, enabled) {
  const load = useCallback((signal) => read(endpoint, { hash }, signal), [endpoint, hash])
  return useResource(load, interval, enabled)
}

export function useInspectorResources(hash, tab, { includePieces = true } = {}) {
  const loadOverview = useCallback(async (signal) => {
    const query = { hash }
    const [properties, pieces] = await Promise.all([
      read('torrents/properties', query, signal),
      includePieces ? read('torrents/pieceStates', query, signal).catch(() => []) : [],
    ])
    return { properties, pieces }
  }, [hash, includePieces])

  const peers = useRef({ data: {}, rid: 0 })
  const loadPeers = useCallback(async (signal) => {
    const delta = await read('sync/torrentPeers', { hash, rid: peers.current.rid }, signal)
    if (signal.aborted) return []
    const previous = delta.full_update ? {} : peers.current.data
    const data = mergeRecords(previous, delta.peers, delta.peers_removed, (row, patch, id) => ({ ...row, ...patch, id }))
    peers.current = { rid: delta.rid, data }
    return Object.values(data)
  }, [hash])

  const overview = useResource(loadOverview, tab === 'overview' ? 4500 : 0)
  const trackers = useTorrentResource('torrents/trackers', hash, 4000, tab === 'trackers')
  const connectedPeers = useResource(loadPeers, 3500, tab === 'peers')
  const webseeds = useTorrentResource('torrents/webseeds', hash, 0, tab === 'webseeds')
  const files = useTorrentResource('torrents/files', hash, 5500, tab === 'files')
  return { overview, trackers, peers: connectedPeers, webseeds, files }
}
