import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons'
import Card from 'antd/es/card'
import { formatBytes } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { Modal } from '../../components/Modal.jsx'
import './Statistics.css'

export default function Statistics({ workspace, onClose }) {
  const { t } = useTranslation()
  const { snapshot: { server }, version, apiVersion } = workspace
  const directions = [
    { key: 'download', label: 'monitoring.download', icon: ArrowDownOutlined, session: server.dl_info_data, total: server.alltime_dl },
    { key: 'upload', label: 'monitoring.upload', icon: ArrowUpOutlined, session: server.up_info_data, total: server.alltime_ul },
  ]
  const details = [
    { title: 'monitoring.networkAndServer', items: [
      ['monitoring.globalShareRatio', server.global_ratio ?? '—'],
      ['monitoring.dhtNodes', server.dht_nodes ?? '—'],
      ['monitoring.serverVersion', version || '—'],
      ['monitoring.webApiVersion', apiVersion || '—'],
    ] },
    { title: 'settings.diskAndCache', items: [
      ['monitoring.freeSpace', formatBytes(server.free_space_on_disk)],
      ['monitoring.queuedDiskJobs', server.queued_io_jobs ?? '—'],
      ['monitoring.readCacheHitRate', server.read_cache_hits != null ? `${server.read_cache_hits}%` : '—'],
      ['monitoring.bufferUsage', formatBytes(server.total_buffers_size)],
    ] },
  ]

  return <Modal title={t('monitoring.transferStatistics')} onClose={onClose} large>
    <div className="transfer-stats">
      <div className="transfer-stats-grid">
        {directions.map(({ key, label, icon: Direction, session, total }) => (
          <Card key={key} size="small" className="transfer-stats-card" data-direction={key} styles={{ body: { padding: '7px 12px' } }}>
            <dl className="transfer-stats-summary">
              <div className="transfer-stats-session">
                <dt><Direction aria-hidden="true" />{t(label)} <span>{t('monitoring.session')}</span></dt>
                <dd>{formatBytes(session)}</dd>
              </div>
              <div><dt>{t('monitoring.allTime')}</dt><dd>{formatBytes(total)}</dd></div>
            </dl>
          </Card>
        ))}
      </div>
      <div className="transfer-stats-grid">
        {details.map(({ title, items }) => <section key={title}>
          <h2>{t(title)}</h2>
          <dl className="transfer-stats-details">
            {items.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}
          </dl>
        </section>)}
      </div>
    </div>
  </Modal>
}
