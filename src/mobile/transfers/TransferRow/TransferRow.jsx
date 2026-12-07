import { ArrowDownOutlined, ArrowUpOutlined, ClockCircleOutlined, DownloadOutlined, MoreOutlined, UploadOutlined } from '@ant-design/icons'
import { Button, Checkbox, ProgressBar } from 'antd-mobile'
import { formatBytes, formatSpeed, percent, shortDate } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { splitTags } from '../../../common/transfers/transferList.js'
import { torrentStatus } from '../../../common/transfers/transferStatus.js'
import styles from './TransferRow.module.css'

export function TransferRow({ row, position, hosts, selecting, selected, selectionEvents, toggle, open, actions }) {
  const { i18n, t } = useTranslation()
  const language = i18n.resolvedLanguage
  const status = torrentStatus(row)
  const downloading = status === 'downloading'
  const tone = { errored: 'error', checking: 'verifying', seeding: 'seeding', downloading: 'downloading' }[status] ?? 'idle'
  const label = status === 'checking' ? t('transfers.verificationProgress') : t('transfers.progress')
  const trackers = hosts ? Array.from(hosts).join(' · ') : ''
  const labels = [row.category, ...splitTags(row.tags)].filter(Boolean).join(' · ')
  const showDownloadSpeed = Number.isFinite(row.dlspeed) && row.dlspeed > 0
  const showUploadSpeed = Number.isFinite(row.upspeed) && row.upspeed > 0
  return <li className={styles.transfer} {...selectionEvents}>
    {selecting && <div className={styles.rowSelect} data-range-select>
      <Checkbox checked={selected} onChange={toggle} aria-label={t('transfers.selectName', { name: row.name })} />
    </div>}
    <button type="button" className={styles.transferMain} onClick={selecting ? toggle : open}
      aria-pressed={selecting ? selected : undefined} data-range-select>
      <span className={styles.transferHeading}>
        <span className={styles.transferIndex} aria-hidden="true">{position}</span>
        <span className={styles.transferName}>{row.name}</span>
        {trackers && <span className={styles.transferTrackers} title={trackers}>{trackers}</span>}
      </span>
      {labels && <span className={styles.transferMeta}>{labels}</span>}
      <span className={styles.transferProgress} data-status={tone}>
        <span className={styles.transferState} data-status={tone}>{t('transfers.status.' + status)}</span>
        <span role="progressbar" aria-valuenow={Number.isFinite(row.progress) ? row.progress * 100 : undefined} aria-label={label}>
          <ProgressBar percent={(row.progress || 0) * 100} />
        </span>
        <span className={styles.transferPercent}>{percent(row.progress)}</span>
      </span>
      <span className={styles.transferFooter}>
        <span className={styles.transferMetricRow}>
          <span className={styles.transferMetrics}>
            <span><DownloadOutlined aria-label={t(downloading ? 'monitoring.downloaded' : 'common.size')} /> {formatBytes(downloading ? row.downloaded : row.size)}</span>
            <span><UploadOutlined aria-label={t('monitoring.uploaded')} /> {formatBytes(row.uploaded)}</span>
          </span>
          <span className={styles.transferAdded} title={t('transfers.addedOn')}><ClockCircleOutlined aria-hidden="true" /> {shortDate(row.added_on, language)}</span>
        </span>
        {(showDownloadSpeed || showUploadSpeed) && <span className={styles.transferMetrics}>
          {showDownloadSpeed && <span title={t('monitoring.downloadSpeed')}><ArrowDownOutlined aria-hidden="true" /> {formatSpeed(row.dlspeed)}</span>}
          {showUploadSpeed && <span title={t('monitoring.uploadSpeed')}><ArrowUpOutlined aria-hidden="true" /> {formatSpeed(row.upspeed)}</span>}
        </span>}
      </span>
    </button>
    {!selecting && <Button className={styles.rowMore} fill="none" aria-label={t('transfers.transferActions')} onClick={actions}><MoreOutlined aria-hidden="true" /></Button>}
  </li>
}
