export const statusFilters = [
  'all', 'downloading', 'seeding', 'completed', 'resumed', 'paused', 'active', 'inactive', 'checking', 'errored',
]

const statusByState = {
  error: 'errored', missingFiles: 'errored',
  uploading: 'seeding', stalledUP: 'seeding', forcedUP: 'seeding', queuedUP: 'completed',
  downloading: 'downloading', stalledDL: 'downloading', forcedDL: 'downloading',
  metaDL: 'downloading', forcedMetaDL: 'downloading', allocating: 'downloading',
  pausedUP: 'paused', pausedDL: 'paused', stoppedUP: 'paused', stoppedDL: 'paused',
  checkingUP: 'checking', checkingDL: 'checking', checkingResumeData: 'checking',
  moving: 'active', queuedDL: 'inactive',
}

export function torrentStatus(torrent) {
  return Object.hasOwn(statusByState, torrent.state) ? statusByState[torrent.state] : 'inactive'
}

const active = new Set(['uploading', 'downloading', 'forcedUP', 'forcedDL', 'metaDL', 'forcedMetaDL', 'moving'])
const incomplete = new Set(['pausedDL', 'stoppedDL', 'queuedDL', 'checkingDL'])

export function matchesStatus(torrent, state) {
  const current = torrent.state
  const status = torrentStatus(torrent)
  switch (state) {
    case 'all': return true
    case 'downloading': return status === 'downloading' || incomplete.has(current)
    case 'seeding': return status === 'seeding' || status === 'completed' || current === 'checkingUP'
    case 'completed': return matchesStatus(torrent, 'seeding') || current === 'pausedUP' || current === 'stoppedUP'
    case 'resumed': return status !== 'paused' && status !== 'errored'
    case 'active': return active.has(current) || (current === 'stalledDL' && torrent.upspeed > 0)
    case 'inactive': return !matchesStatus(torrent, 'active')
    default: return status === state
  }
}
