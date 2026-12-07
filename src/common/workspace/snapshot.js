export function blankSnapshot() {
  return { rid: 0, torrents: {}, categories: {}, tags: [], trackers: {}, server: {} }
}

// List endpoints replace each value. Torrent and peer deltas patch individual row fields.
export function mergeRecords(previous, added, removed, mergeRow) {
  if (!added && !removed?.length) return previous
  const records = { ...previous }
  for (const [id, value] of Object.entries(added ?? {})) {
    Object.defineProperty(records, id, {
      configurable: true, enumerable: true, writable: true,
      value: mergeRow ? mergeRow(Object.hasOwn(previous, id) ? previous[id] : undefined, value, id) : value,
    })
  }
  for (const id of removed ?? []) delete records[id]
  return records
}

export function mergeSnapshot(old, delta) {
  const previous = delta.full_update ? blankSnapshot() : old
  const tags = delta.tags || delta.tags_removed
    ? [...new Set([...previous.tags, ...(delta.tags ?? [])])].filter((tag) => !delta.tags_removed?.includes(tag))
    : previous.tags
  return {
    rid: delta.rid,
    torrents: mergeRecords(previous.torrents, delta.torrents, delta.torrents_removed,
      (row, patch, hash) => ({ ...row, ...patch, hash })),
    categories: mergeRecords(previous.categories, delta.categories, delta.categories_removed),
    trackers: mergeRecords(previous.trackers, delta.trackers, delta.trackers_removed),
    tags,
    server: delta.server_state ? { ...previous.server, ...delta.server_state } : previous.server,
  }
}
