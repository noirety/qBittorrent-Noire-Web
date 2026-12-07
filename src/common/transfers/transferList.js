import { matchesStatus, statusFilters, torrentStatus } from './transferStatus.js'

export const nameOrder = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' })

export function splitTags(value) {
  return String(value ?? '').split(',').map((tag) => tag.trim()).filter(Boolean)
}

export const defaultFilters = { state: 'all', category: null, tag: null, tracker: null, query: '' }

function categoryMatches(row, category, useSubcategories) {
  if (category === null) return true
  const name = row.category ?? ''
  if (category === '') return name === ''
  return name === category || (useSubcategories && name.startsWith(category + '/'))
}

export function filterTorrents(rows, filters, trackerIndex, useSubcategories) {
  const query = filters.query.trim().toLocaleLowerCase()
  const hostIds = trackerIndex.hosts.get(filters.tracker)
  return rows.filter((row) => matchesStatus(row, filters.state)
    && categoryMatches(row, filters.category, useSubcategories)
    && (filters.tag === null || (filters.tag === '' ? splitTags(row.tags).length === 0 : splitTags(row.tags).includes(filters.tag)))
    && (filters.tracker === null || (filters.tracker === '' ? !trackerIndex.byTorrent.has(row.hash) : hostIds?.has(row.hash)))
    && (!query || (row.name ?? '').toLocaleLowerCase().includes(query)))
}

export function filterCounts(rows, categoryNames, trackerIndex, useSubcategories) {
  const status = Object.fromEntries(statusFilters.map((key) => [key, 0]))
  const categories = new Map(categoryNames.map((name) => [name, 0]))
  const tags = new Map()
  let noTag = 0
  let noCategory = 0
  let noTracker = 0
  for (const row of rows) {
    for (const key of statusFilters) if (matchesStatus(row, key)) status[key]++
    if (row.category) {
      const parts = useSubcategories ? row.category.split('/') : [row.category]
      let path = ''
      for (const part of parts) {
        path = path ? path + '/' + part : part
        categories.set(path, (categories.get(path) ?? 0) + 1)
      }
    } else {
      noCategory++
    }
    const assigned = splitTags(row.tags)
    if (!assigned.length) noTag++
    for (const tag of assigned) tags.set(tag, (tags.get(tag) ?? 0) + 1)
    if (!trackerIndex.byTorrent.has(row.hash)) noTracker++
  }
  return { status, categories, tags, noTag, noCategory, noTracker }
}

export function sortTorrents(rows, { key, direction }) {
  function compare(a, b) {
    if (typeof a === 'number' && typeof b === 'number') return a - b
    return nameOrder.compare(a ?? '', b ?? '')
  }
  const valueFor = key === 'state' ? (row) => statusFilters.indexOf(torrentStatus(row)) : (row) => row[key]
  return [...rows].sort((a, b) => direction * compare(valueFor(a), valueFor(b)) || nameOrder.compare(a.hash, b.hash))
}
