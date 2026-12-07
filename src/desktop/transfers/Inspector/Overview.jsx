import Card from 'antd/es/card'
import Flex from 'antd/es/flex'
import Progress from 'antd/es/progress'
import Typography from 'antd/es/typography'
import { date, duration, formatBytes, formatCount, formatSpeed, percent, ratio } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { DataList } from '../../components/DataList.jsx'
import ResourceStatus from '../../components/ResourceStatus.jsx'

function OverviewProgress({ pieces, progress }) {
  const { t } = useTranslation()
  const count = Math.min(160, pieces.length)
  const segments = []
  let done = 0
  for (const piece of pieces) if (piece === 2) done++
  for (let index = 0; index < count; index++) {
    const left = Math.floor(index * pieces.length / count)
    const right = Math.floor((index + 1) * pieces.length / count)
    const first = pieces[left]
    let shared = first
    for (let offset = left + 1; offset < right; offset++) {
      if (pieces[offset] !== first) { shared = 1; break }
    }
    segments.push(shared)
  }
  const formatted = percent(progress)
  return <Flex align="center" gap={10} className="overview-progress">
    <Typography.Text type="secondary">{t('transfers.progress')}</Typography.Text>
    <div className="overview-progress-bar">
      {count > 0 ? <div className="piece-strip" role="img" aria-label={t('transfers.pieceProgress', { count: pieces.length, done })}>
        {segments.map((code, index) => <span key={index} className={'piece-' + code} />)}
      </div> : formatted === '—' ? <div className="piece-strip" aria-hidden="true" />
        : <Progress percent={progress * 100} size={['100%', 10]} showInfo={false} status="normal" aria-label={t('transfers.progress')} />}
    </div>
    <Typography.Text strong className="overview-progress-value">{formatted}</Typography.Text>
  </Flex>
}

const overviewCardStyles = { header: { minHeight: 27, paddingInline: 8 }, body: { padding: '5px 8px' } }
const overviewListProps = { bordered: false, colon: false, column: { xs: 3, xl: 4 }, className: 'overview-fields' }
const metadataSpan = { xs: 2, md: 1 }

export default function Overview({ row, resource }) {
  const { properties, pieces } = resource.data ?? {}
  const { i18n, t } = useTranslation()
  const language = i18n.resolvedLanguage
  if (!properties) return <ResourceStatus resource={resource} />

  const elapsed = (seconds) => duration(seconds, t)
  const limit = (speed) => Number.isFinite(speed) && speed <= 0 ? t('common.unlimited') : formatSpeed(speed)
  const withDetail = (value, detail, message) => value === '—' || detail === '—' ? value : t(message, { value, detail })
  const lastSeen = properties.last_seen ?? row.seen_complete
  const savePath = properties.save_path || row.save_path
  const comment = properties.comment
  const pieceCount = formatCount(properties.pieces_num)
  const pieceSize = formatBytes(properties.piece_size)
  const piecesHave = formatCount(properties.pieces_have)

  return <>
    <ResourceStatus resource={resource} />
    <Flex vertical gap={6}>
      <OverviewProgress pieces={Array.isArray(pieces) ? pieces : []} progress={properties.progress ?? row.progress} />
      <Card size="small" className="overview-card" styles={overviewCardStyles} title={<h3>{t('transfers.title')}</h3>}>
        <DataList {...overviewListProps} pairs={[
          [t('monitoring.downloadSpeed'), formatSpeed(row.dlspeed ?? properties.dl_speed)],
          [t('monitoring.uploadSpeed'), formatSpeed(row.upspeed ?? properties.up_speed)],
          [t('monitoring.downloaded'), withDetail(formatBytes(properties.total_downloaded ?? row.downloaded),
            formatBytes(properties.total_downloaded_session), 'transfers.withSessionTotal')],
          [t('monitoring.uploaded'), withDetail(formatBytes(properties.total_uploaded ?? row.uploaded),
            formatBytes(properties.total_uploaded_session), 'transfers.withSessionTotal')],
          [t('transfers.downloadLimit'), limit(properties.dl_limit ?? row.dl_limit)],
          [t('transfers.uploadLimit'), limit(properties.up_limit ?? row.up_limit)],
          [t('transfers.ratio'), ratio(properties.share_ratio ?? row.ratio)],
          [t('transfers.wastedData'), formatBytes(properties.total_wasted)],
          [t('transfers.seeds'), withDetail(formatCount(properties.seeds ?? row.num_seeds),
            formatCount(properties.seeds_total ?? row.num_complete), 'transfers.withSwarmTotal')],
          [t('transfers.swarmPeers'), withDetail(formatCount(properties.peers ?? row.num_leechs),
            formatCount(properties.peers_total ?? row.num_incomplete), 'transfers.withSwarmTotal')],
          [t('transfers.connections'), withDetail(formatCount(properties.nb_connections),
            properties.nb_connections_limit === -1 ? '∞' : formatCount(properties.nb_connections_limit), 'transfers.withMaximum')],
          [t('transfers.eta'), duration(row.eta ?? properties.eta, t, true)],
          [t('transfers.timeActive'), withDetail(elapsed(properties.time_elapsed ?? row.time_active),
            elapsed(properties.seeding_time ?? row.seeding_time), 'transfers.withSeedingTime')],
          [t('transfers.nextAnnounce'), elapsed(properties.reannounce)],
          [t('transfers.lastSeenComplete'), lastSeen === -1 ? t('common.never') : date(lastSeen, language)],
        ]} />
      </Card>
      <Card size="small" className="overview-card" styles={overviewCardStyles} title={<h3>{t('monitoring.info')}</h3>}>
        <DataList {...overviewListProps} className="overview-fields overview-information" column={4} pairs={[
          [t('transfers.totalSize'), formatBytes(properties.total_size ?? row.total_size), metadataSpan],
          [t('transfers.pieces'), pieceCount !== '—' && pieceSize !== '—' && piecesHave !== '—'
            ? t('transfers.pieceBreakdown', { count: pieceCount, size: pieceSize, done: piecesHave }) : pieceCount, metadataSpan],
          [t('transfers.addedOn'), date(properties.addition_date ?? row.added_on, language), metadataSpan],
          [t('transfers.completedOn'), date(properties.completion_date ?? row.completion_on, language), metadataSpan],
          [t('transfers.createdOn'), date(properties.creation_date, language)],
          [t('transfers.createdBy'), properties.created_by || '—'],
          [t('transfers.savePath'), savePath ? <Typography.Text className="overview-save-path"
            copyable={{ text: savePath, tooltips: [t('transfers.copySavePath')] }}>{savePath}</Typography.Text> : '—', 2],
          [t('transfers.infoHashV1'), row.infohash_v1 || properties.infohash_v1 || '—', 2],
          [t('transfers.infoHashV2'), row.infohash_v2 || properties.infohash_v2 || '—', 2],
          [t('transfers.torrentHash'), row.hash, 2],
          [t('transfers.comment'), <Typography.Text className="overview-comment">{comment || '—'}</Typography.Text>, 2],
        ]} />
      </Card>
    </Flex>
  </>
}
