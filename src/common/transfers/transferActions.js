import { apiAtLeast, post, usesStoppedTorrents } from '../api/client.js'
import { matchesStatus } from './transferStatus.js'

export const commands = {
  resume: { name: 'transfers.resume' },
  pause: { name: 'transfers.pause' },
  force: { name: 'transfers.forceResume', endpoint: 'setForceStart' },
  unforce: { name: 'transfers.cancelForcedResume', endpoint: 'setForceStart' },
  topPrio: { name: 'transfers.moveToTopOfQueue' },
  increasePrio: { name: 'transfers.moveUpInQueue' },
  decreasePrio: { name: 'transfers.moveDownInQueue' },
  bottomPrio: { name: 'transfers.moveToBottomOfQueue' },
  recheck: { name: 'transfers.forceRecheck' },
  reannounce: { name: 'transfers.reannounce' },
  setLocation: { name: 'transfers.changeSaveLocation', field: 'location' },
  rename: { name: 'common.rename', field: 'name', single: true },
  addTags: { name: 'transfers.addTags', field: 'tags' },
  removeTags: { name: 'transfers.removeTags', field: 'tags' },
  automatic: { name: 'transfers.enableAutomaticTorrentManagement', endpoint: 'setAutoManagement' },
  manual: { name: 'transfers.switchToManualTorrentManagement', endpoint: 'setAutoManagement' },
  setDownloadLimit: { name: 'transfers.torrentDownloadLimit', field: 'limit' },
  setUploadLimit: { name: 'transfers.torrentUploadLimit', field: 'limit' },
  setShareLimits: { name: 'transfers.setShareLimits', field: 'share' },
  sequential: { name: 'transfers.toggleSequentialDownload', endpoint: 'toggleSequentialDownload' },
  firstLast: { name: 'transfers.toggleFirstAndLastPiecePriority', endpoint: 'toggleFirstLastPiecePrio' },
  superSeed: { name: 'transfers.enableSuperSeeding', endpoint: 'setSuperSeeding' },
  normalSeed: { name: 'transfers.disableSuperSeeding', endpoint: 'setSuperSeeding' },
  delete: { name: 'transfers.removeTransfers', danger: true },
}
export const queue = ['topPrio', 'increasePrio', 'decreasePrio', 'bottomPrio']

async function setShareLimits(targets, params) {
  if (!apiAtLeast('2.12.0')) return post('torrents/setShareLimits', params)

  const requiresMode = apiAtLeast('2.15.3')
  const groups = new Map()
  for (const row of targets) {
    const action = row.share_limit_action ?? 'Default'
    const mode = requiresMode ? row.share_limits_mode ?? 'Default' : undefined
    const key = JSON.stringify([action, mode])
    if (!groups.has(key)) groups.set(key, { action, mode, rows: [] })
    groups.get(key).rows.push(row)
  }
  for (const { action, mode, rows } of groups.values()) {
    await post('torrents/setShareLimits', { ...params, hashes: torrentHashesParam(rows), shareLimitAction: action,
      ...(requiresMode ? { shareLimitsMode: mode } : {}) })
  }
}

export function runTorrentCommand(action, targets, values) {
  const command = commands[action]
  const params = command.single ? { hash: targets[0].hash } : { hashes: torrentHashesParam(targets) }
  const key = command.field
  if (key === 'limit') params.limit = Math.round(Number(values.value) * 1024)
  else if (key === 'share') return setShareLimits(targets, { ...params, ...values.share })
  else if (key === 'tags') params.tags = values.value.join(',')
  else if (key) params[key] = values.value.trim()
  if (action === 'delete') params.deleteFiles = values.deleteFiles
  if (['force', 'unforce', 'superSeed', 'normalSeed'].includes(action)) params.value = ['force', 'superSeed'].includes(action)
  if (['manual', 'automatic'].includes(action)) params.enable = action === 'automatic'
  if (action === 'pause' && usesStoppedTorrents()) return post('torrents/stop', params)
  if (action === 'resume' && usesStoppedTorrents()) return post('torrents/start', params)
  return post('torrents/' + (command.endpoint ?? action), params)
}

export function sharedContent(rows, targets) {
  const paths = new Set(targets.map((row) => row.content_path).filter(Boolean))
  const ids = new Set(targets.map((row) => row.hash))
  return rows.filter((row) => paths.has(row.content_path) && !ids.has(row.hash))
}

export const torrentHashesParam = (targets) => targets.map(({ hash }) => hash).join('|')

export function currentTargets(targets, torrents) {
  return targets.filter(({ hash }) => Object.hasOwn(torrents, hash)).map(({ hash }) => torrents[hash])
}

export const canQueue = (row) => row.priority >= 0
export const canPause = (row) => !matchesStatus(row, 'paused')
export const canResume = (row) => !matchesStatus(row, 'resumed')
