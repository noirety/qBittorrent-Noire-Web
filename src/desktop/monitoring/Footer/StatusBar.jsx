import { ArrowDownOutlined, ArrowUpOutlined, DashboardOutlined, HddOutlined, ThunderboltOutlined } from '@ant-design/icons'
import Badge from 'antd/es/badge'
import Button from 'antd/es/button'
import Layout from 'antd/es/layout'
import { post } from '../../../common/api/client.js'
import { formatBytes, formatSpeed } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { useSubmit } from '../../../common/workspace/useSubmit.js'
import { Notice } from '../../components/Feedback.jsx'
import './StatusBar.css'

const connectionLabels = { connected: 'monitoring.connected', firewalled: 'monitoring.firewalled', disconnected: 'monitoring.disconnected' }
const connectionColors = { connected: 'success', firewalled: 'warning', disconnected: 'error' }

function FooterMetric({ label, children }) {
  return <div className="footer-metric"><dt>{label}</dt><dd>{children}</dd></div>
}

export default function StatusBar({ workspace, onSettings, onChange }) {
  const { t } = useTranslation()
  const { snapshot: { server }, connection, version } = workspace
  const { submit, busy, error } = useSubmit()
  const online = !connection.error && !connection.loading
  const status = online ? t(connectionLabels[server.connection_status] ?? 'monitoring.online') : connection.loading ? t('monitoring.connecting') : t('monitoring.connectionLost')
  const alt = server.use_alt_speed_limits
  const rates = [
    { key: 'down', label: t('monitoring.download'), icon: ArrowDownOutlined, speed: server.dl_info_speed, limit: server.dl_rate_limit, total: server.dl_info_data },
    { key: 'up', label: t('monitoring.upload'), icon: ArrowUpOutlined, speed: server.up_info_speed, limit: server.up_rate_limit, total: server.up_info_data },
  ]

  function toggle() {
    void submit(async () => {
      await post('transfer/toggleSpeedLimitsMode')
      onChange()
    })
  }

  return <Layout.Footer className="status-bar" aria-label={t('monitoring.serverStatus')}>
    <div className="status-metrics">
      <dl className="footer-group footer-metrics" title={status}>
        <FooterMetric label={t('monitoring.serverVersion')}>
          <Badge status={online ? connectionColors[server.connection_status] ?? 'default' : connection.loading ? 'processing' : 'error'} />
          {version || status}
        </FooterMetric>
      </dl>
      <dl className="footer-group footer-metrics" title={t('monitoring.defaultPathFreeSpace')}>
        <FooterMetric label={<><HddOutlined aria-hidden="true" />{t('monitoring.freeSpace')}</>}>{formatBytes(server.free_space_on_disk)}</FooterMetric>
      </dl>
      <dl className="footer-group footer-metrics"><FooterMetric label="DHT">{server.dht_nodes ?? '—'}</FooterMetric></dl>
      {rates.map(({ key, label, icon: Direction, speed, limit, total }) => {
        const formattedSpeed = formatSpeed(speed)
        return <div key={key} className={'footer-group footer-transfer footer-' + key}>
          <span className="footer-direction"><Direction aria-hidden="true" />{label}</span>
          <dl className="footer-metrics" aria-label={label}>
            <FooterMetric label={t('monitoring.live')}>
              <span className="footer-rate" data-active={Number.isFinite(speed) && speed > 0} title={formattedSpeed}>{formattedSpeed}</span>
              {limit > 0 && <small>{t('monitoring.rateLimitValue', { speed: formatSpeed(limit) })}</small>}
            </FooterMetric>
            <FooterMetric label={t('monitoring.session')}>{formatBytes(total)}</FooterMetric>
          </dl>
        </div>
      })}
    </div>
    <div className="status-actions">
      <Button size="small" type="text" icon={<DashboardOutlined aria-hidden="true" />} disabled={!online} onClick={onSettings}>{t('monitoring.speedLimits')}</Button>
      <Button size="small" type={alt ? 'primary' : 'text'} aria-pressed={!!alt}
        disabled={!online || busy} icon={<ThunderboltOutlined aria-hidden="true" />} onClick={toggle}>{t('monitoring.alternativeLimits')}</Button>
    </div>
    {error && <div className="footer-error"><Notice error>{error}</Notice></div>}
  </Layout.Footer>
}
