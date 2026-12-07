import { ArrowDownOutlined, ArrowUpOutlined } from '@ant-design/icons'
import { formatBytes, formatSpeed } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { TabPage } from '../../components/TabPage/TabPage.jsx'
import { useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import styles from './MobileStatistics.module.css'

export default function MobileStatistics() {
  const { t } = useTranslation()
  const { workspace: { connection, snapshot: { server }, version, apiVersion } } = useMobileWorkspace()
  const rates = [
    ['down', 'monitoring.downloadSpeed', ArrowDownOutlined, server.dl_info_speed, server.dl_rate_limit],
    ['up', 'monitoring.uploadSpeed', ArrowUpOutlined, server.up_info_speed, server.up_rate_limit],
  ]
  const connectionLabels = { connected: 'monitoring.connected', firewalled: 'monitoring.firewalled', disconnected: 'monitoring.disconnected' }
  const online = !connection.error && !connection.loading
  const status = online ? connectionLabels[server.connection_status] ?? 'monitoring.online' : connection.loading ? 'monitoring.connecting' : 'monitoring.connectionLost'
  const measurements = [
    ['monitoring.downloaded', formatBytes(server.dl_info_data), formatBytes(server.alltime_dl)],
    ['monitoring.uploaded', formatBytes(server.up_info_data), formatBytes(server.alltime_ul)],
  ]
  const fields = [
    ['monitoring.serverVersion', version], ['monitoring.webApiVersion', apiVersion],
    ['monitoring.freeSpace', formatBytes(server.free_space_on_disk)], ['monitoring.globalShareRatio', server.global_ratio],
    ['monitoring.dhtNodes', server.dht_nodes], ['monitoring.queuedDiskJobs', server.queued_io_jobs],
    ['monitoring.readCacheHitRate', server.read_cache_hits != null && server.read_cache_hits + '%'], ['monitoring.bufferUsage', formatBytes(server.total_buffers_size)],
  ]

  return <TabPage><div className={styles.stats}>
    <header className={styles.statsHeader}>
      <h2 className={styles.statsTitle}>{t('monitoring.statistics')}</h2>
      <div className={styles.statsStatus}>
        <span>{t('monitoring.serverStatus')}</span>
        <span className={styles.statsConnection} data-connected={online} role="status">{t(status)}</span>
      </div>
    </header>
    <section className={styles.statsCard} aria-label={t('transfers.title')}>
      <dl className={styles.statsRates}>
        {rates.map(([key, label, Icon, rate, limit]) => <div className={styles.statsRate} data-direction={key} key={key}>
          <dt><Icon aria-hidden="true" />{t(label)}</dt>
          <dd><strong>{formatSpeed(rate)}</strong>{limit > 0 && <small>{t('monitoring.rateLimitValue', { speed: formatSpeed(limit) })}</small>}</dd>
        </div>)}
      </dl>
      <table className={styles.statsComparison} aria-label={t('monitoring.currentSessionAndLifetimeStatistics')}>
        <thead><tr><th scope="col" aria-label={t('monitoring.metric')} /><th scope="col">{t('monitoring.session')}</th><th scope="col">{t('monitoring.allTime')}</th></tr></thead>
        <tbody>{measurements.map(([label, session, total]) =>
          <tr key={label}><th scope="row">{t(label)}</th><td>{session}</td><td>{total}</td></tr>)}</tbody>
      </table>
    </section>
    <section className={styles.statsCard} aria-label={t('settings.serverAndStorage')}>
      <dl className={styles.statsServer}>{fields.map(([label, value]) =>
        <div key={label}><dt>{t(label)}</dt><dd>{value === 0 ? 0 : value || '—'}</dd></div>)}</dl>
    </section>
  </div></TabPage>
}
