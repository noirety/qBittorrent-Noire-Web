import { MessageError } from '../i18n/MessageError.js'
import { apiAtLeast, isSessionExpired, post, read, redact, usesStoppedTorrents } from '../api/client.js'
import { findTorrent, magnetHashes, torrentHashes } from './torrentIdentity.js'

export function buildAddEntries(links, files) {
  const items = [
    ...links.split(/\r?\n/).map((link) => link.trim()).filter(Boolean).map((link) =>
      ({ id: 'link:' + link, label: redact(link), link })),
    ...files.map((file) => ({ id: file, label: file.name, file })),
  ]
  return [...new Map(items.map((item) => [item.id, item])).values()]
}

async function identity(item) {
  if (item.file) return torrentHashes(new Uint8Array(await item.file.arrayBuffer()))
  if (!/^(https?:\/\/|magnet:\?|bc:\/\/bt\/)/i.test(item.link)) {
    throw new MessageError('errors.invalidTorrentLink')
  }
  return magnetHashes(item.link)
}

function bodyFor(item, values) {
  const form = new FormData()
  if (item.file) form.append('torrents', item.file)
  else form.set('urls', item.link)
  for (const [key, value] of Object.entries(values)) if (value !== '') form.set(key, value)
  return form
}

function addResult(reply) {
  if (reply.trim() === 'Ok.') return { ids: [], added: false }
  try {
    const result = JSON.parse(reply)
    if (result?.success_count > 0 || result?.pending_count > 0) {
      return { ids: result.added_torrent_ids ?? [], added: result.success_count > 0 }
    }
  } catch {
    // Older servers return plain text when an add fails.
  }
  throw new MessageError('errors.addRejected')
}

export async function submitAddBatch(waiting, options, entryCount, record) {
  let known = await read('torrents/info')
  const entriesSeen = new Set()
  const { paused, skip_checking, ...params } = options
  if (params.category) {
    if (/[\r\n]/.test(params.category)) throw new MessageError('errors.invalidCategoryName')
    params.category = params.category.trim()
  }
  if (paused !== undefined) params[usesStoppedTorrents() ? 'stopped' : 'paused'] = paused
  if (skip_checking !== undefined) params[apiAtLeast('2.16.0') ? 'seedMode' : 'skip_checking'] = skip_checking
  if (apiAtLeast('2.11.3')) delete params.cookie
  if (entryCount > 1) delete params.rename
  for (const key of ['upLimit', 'dlLimit']) {
    if (params[key]) params[key] = Math.round(Number(params[key]) * 1024)
  }
  for (const item of waiting) {
    record(item.id, { state: 'running' })
    let hashes = []
    let attempted = false
    try {
      hashes = await identity(item)
      if (findTorrent(hashes, known) || hashes.some((hash) => entriesSeen.has(hash))) {
        record(item.id, { state: 'duplicate', hashes })
        continue
      }
      attempted = true
      const { ids, added } = addResult(await post('torrents/add', bodyFor(item, params)))
      hashes = [...new Set([...hashes, ...ids])]
      for (const hash of hashes) entriesSeen.add(hash)
      if (hashes.length) {
        try { known = [...known, ...await read('torrents/info', { hashes: hashes.join('|') })] }
        catch { /* A later read can confirm the submission. */ }
      }
      const confirmed = findTorrent(hashes, known)
      record(item.id, { state: confirmed || added ? 'added' : 'pending', hashes, confirmed })
    } catch (failure) {
      record(item.id, { state: attempted && failure.status === 0 ? 'uncertain' : 'failed', detail: failure, hashes })
      if (isSessionExpired(failure)) break
    }
  }
}
