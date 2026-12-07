import { CopyOutlined } from '@ant-design/icons'
import Progress from 'antd/es/progress'
import Tag from 'antd/es/tag'
import { copyText } from '../../../common/browser/files.js'
import { date, duration, formatBytes, formatCount, formatSpeed, percent, ratio } from '../../../common/format/format.js'
import { trackerHost } from '../../../common/transfers/trackers.js'
import { matchesStatus, torrentStatus } from '../../../common/transfers/transferStatus.js'
import { IconButton } from '../../components/IconButton.jsx'

const population = (current, total, t) => <span title={t('transfers.connectedAndSwarmTotal')}>{formatCount(current)} ({formatCount(total)})</span>

export const columns = [
  { key: 'state', name: 'common.status', width: 74, englishWidth: 104, min: 60, render: (row, _, { t }) => {
    const status = torrentStatus(row)
    const label = t('transfers.status.' + status)
    return <Tag className="status-tag" data-status={status} title={label}>{label}</Tag>
  } },
  { key: 'name', name: 'transfers.torrentName', width: 320, min: 100, render: (row, index) => {
    const host = trackerHost(row.tracker) || index.byTorrent.get(row.hash)?.values().next().value
    return <span className="torrent-name">
      <strong title={row.name}>{row.name}</strong>{host && <small>{host}</small>}
    </span>
  }},
  { key: 'size', name: 'transfers.selectedSize', width: 84, englishWidth: 104, render: (row) => formatBytes(row.size) },
  { key: 'progress', name: 'transfers.progress', width: 110, min: 76, render: (row, _, { t }) => <div className="torrent-progress">
    <small aria-hidden="true">{percent(row.progress)}</small>
    <Progress size="small" showInfo={false} aria-label={t('transfers.progress')}
      percent={Math.max(0, Math.min(100, (row.progress ?? 0) * 100))}
      status={matchesStatus(row, 'errored') ? 'exception' : row.progress === 1 ? 'success' : 'normal'} />
  </div> },
  { key: 'num_seeds', name: 'transfers.seeds', width: 64, render: (row, _, { t }) => population(row.num_seeds, row.num_complete, t) },
  { key: 'num_leechs', name: 'transfers.swarmPeers', width: 64, englishWidth: 80, render: (row, _, { t }) => population(row.num_leechs, row.num_incomplete, t) },
  { key: 'dlspeed', name: 'monitoring.downloadSpeed', shortLabel: 'monitoring.download', width: 88, render: (row) => formatSpeed(row.dlspeed) },
  { key: 'upspeed', name: 'monitoring.uploadSpeed', shortLabel: 'monitoring.upload', width: 88, render: (row) => formatSpeed(row.upspeed) },
  { key: 'eta', name: 'transfers.eta', width: 84, render: (row, _, { t }) => duration(row.eta, t, true) },
  { key: 'ratio', name: 'transfers.ratio', width: 64, render: (row) => ratio(row.ratio) },
  { key: 'downloaded', name: 'monitoring.downloaded', width: 82, englishWidth: 104, render: (row) => formatBytes(row.downloaded) },
  { key: 'uploaded', name: 'monitoring.uploaded', width: 82, englishWidth: 88, render: (row) => formatBytes(row.uploaded) },
  { key: 'category', name: 'transfers.category', width: 106, optional: true, render: (row) => row.category ?? '' },
  { key: 'tags', name: 'transfers.tag', width: 106, optional: true, render: (row) => row.tags ?? '' },
  { key: 'added_on', name: 'transfers.addedOn', width: 144, render: (row, _, { language }) => date(row.added_on, language) },
  { key: 'save_path', name: 'transfers.savePath', width: 192, min: 90, render: ({ save_path: path }, _, { t }) => {
    if (!path) return '—'
    const label = t('transfers.copySavePath')
    return <div className="save-path-cell">
      <span title={path}>{path}</span>
      <IconButton icon={CopyOutlined} size="small" label={label} onDoubleClick={(event) => event.stopPropagation()}
        onClick={(event) => {
          event.stopPropagation()
          void copyText(path, label)
        }} />
    </div>
  } },
  { key: 'seeding_time', name: 'transfers.seedingTime', width: 94, englishWidth: 110, optional: true, render: (row, _, { t }) => duration(row.seeding_time, t) },
  { key: 'completion_on', name: 'transfers.completedOn', width: 126, englishWidth: 138, optional: true, render: (row, _, { language }) => date(row.completion_on, language) },
  { key: 'total_size', name: 'transfers.totalSize', width: 84, englishWidth: 92, optional: true, render: (row) => formatBytes(row.total_size) },
  { key: 'availability', name: 'transfers.availability', width: 84, englishWidth: 100, optional: true, render: (row) => ratio(row.availability) },
  { key: 'priority', name: 'settings.queue', width: 60, englishWidth: 72, optional: true, render: (row) => formatCount(row.priority) },
]
export const defaultColumns = columns.filter((column) => !column.optional).map((column) => column.key)
