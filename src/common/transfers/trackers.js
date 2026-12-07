import { nameOrder } from './transferList.js'

export function trackerHost(value) {
  try {
    return new URL(value).hostname.toLowerCase()
  } catch {
    return ''
  }
}

export function indexTrackers(trackers) {
  const hosts = new Map()
  const byTorrent = new Map()
  for (const url of Object.keys(trackers).sort(nameOrder.compare)) {
    const host = trackerHost(url)
    if (!host) continue
    const ids = hosts.get(host) ?? new Set()
    for (const id of trackers[url] ?? []) {
      ids.add(id)
      const registered = byTorrent.get(id) ?? new Set()
      registered.add(host)
      byTorrent.set(id, registered)
    }
    hosts.set(host, ids)
  }
  return { hosts, byTorrent }
}
