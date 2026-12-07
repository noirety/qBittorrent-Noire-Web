import {
  CloudServerOutlined, DashboardOutlined, DesktopOutlined, FileTextOutlined, FolderOutlined, GlobalOutlined, LinkOutlined,
  LogoutOutlined, MoonOutlined, PoweroffOutlined, RightOutlined, SettingOutlined, UnorderedListOutlined,
} from '@ant-design/icons'

import { Button, List, Switch, Toast } from 'antd-mobile'
import { lazy } from 'react'
import { post } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { languageOptions } from '../../../common/i18n/i18n.js'
import { settings } from '../../../common/settings/settingsSchema.js'
import { MobileLazy, MobileNotice } from '../../components/Feedback.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { TabPage } from '../../components/TabPage/TabPage.jsx'
import { useMobileScreen } from '../../navigation/MobileNavigation.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import styles from './MobileSettings.module.css'

const ServerSettings = lazy(() => import('../ServerSettings/ServerSettings.jsx'))
const Log = lazy(() => import('../../monitoring/MobileLog/MobileLog.jsx'))
const sectionIcons = {
  downloads: FolderOutlined, connection: LinkOutlined, bittorrent: UnorderedListOutlined,
  behavior: SettingOutlined, webUi: GlobalOutlined, advanced: CloudServerOutlined,
}

function SettingsRow({ icon: Icon, label, onClick, extra, disabled }) {
  const content = <span className={styles.settingsLabel}>
    <span className={styles.settingsIcon} aria-hidden="true"><Icon /></span>{label}
  </span>
  if (!onClick) return <List.Item extra={extra}>{content}</List.Item>
  return <List.Item className={styles.settingsAction}>
    <Button block fill="none" onClick={onClick} disabled={disabled}>
      {content}
      <span className={styles.settingsDetail}>{extra}<RightOutlined aria-hidden="true" /></span>
    </Button>
  </List.Item>
}

export default function MobileSettings() {
  const { t, i18n } = useTranslation()
  const target = languageOptions.find(({ value }) => value !== i18n.resolvedLanguage)
  const { mode, setMode, openDesktop, workspace, writing } = useMobileWorkspace()
  const [page, open, close, goHome] = useMobileScreen('settingsPage')
  const { snapshot: { server }, connection, refresh } = workspace
  const { submit, busy, error } = useMobileSubmit()
  const dark = mode === 'dark'
  const ready = !connection.loading && !connection.error

  function toggleLimits() {
    void submit(async () => {
      await post('transfer/toggleSpeedLimitsMode')
      refresh()
    })
  }

  function switchDesktop() {
    goHome(() => openDesktop().catch(() => Toast.show({ icon: 'fail', content: t('interface.desktopLoadFailed') })))
  }

  function endSession() {
    void submit(async () => {
      await post(page === 'shutdown' ? 'app/shutdown' : 'auth/logout')
      goHome(() => window.location.replace('./'))
    })
  }

  return <>
    <TabPage><div className={styles.settings}>
      <section className={styles.settingsGroup}>
        <h2>{t('interface.interface')}</h2>
        <List className={styles.settingsRows}>
          <SettingsRow icon={MoonOutlined} label={t('interface.darkTheme')} extra={<Switch checked={dark} aria-label={t('interface.darkTheme')}
            onChange={(checked) => setMode(checked ? 'dark' : 'light')} />} />
          <SettingsRow icon={GlobalOutlined} label={t('interface.switchLanguage')} extra={<span lang={target.value}>{target.label}</span>}
            onClick={() => void i18n.changeLanguage(target.value)} />
          <SettingsRow icon={DesktopOutlined} label={t('interface.switchToDesktop')} disabled={writing} onClick={switchDesktop} />
        </List>
      </section>
      <section className={styles.settingsGroup}>
        <h2>{t('settings.speedControls')}</h2>
        <List className={styles.settingsRows}>
          <SettingsRow icon={DashboardOutlined} label={t('monitoring.alternativeLimits')} extra={<Switch checked={Boolean(server.use_alt_speed_limits)}
            aria-label={t('monitoring.alternativeLimits')} disabled={!ready || writing} onChange={toggleLimits} />} />
          <SettingsRow icon={DashboardOutlined} label={t('monitoring.speedLimits')} onClick={() => open('speed')} />
        </List>
        {error && !page && <MobileNotice error={error} />}
      </section>
      <section className={styles.settingsGroup}>
        <h2>{t('settings.serverAndStorage')}</h2>
        <List className={styles.settingsRows}>
          {Object.keys(settings).filter((section) => Object.hasOwn(sectionIcons, section)).map((section) =>
            <SettingsRow key={section} icon={sectionIcons[section]} label={t('settings.sections.' + section)} onClick={() => open(section)} />)}
          <SettingsRow icon={FileTextOutlined} label={t('monitoring.logs')} onClick={() => open('log')} />
        </List>
      </section>
      <List className={styles.settingsRows}>
        <SettingsRow icon={LogoutOutlined} label={t('auth.signOut')} onClick={() => open('logout')} />
        <SettingsRow icon={PoweroffOutlined} label={t('auth.shutDownQbittorrent')} disabled={!ready || writing} onClick={() => open('shutdown')} />
      </List>
    </div></TabPage>
    {Object.hasOwn(settings, page) && <MobileLazy title={t(page === 'speed' ? 'monitoring.speedLimits' : 'settings.sections.' + page)} close={close}><ServerSettings key={page} section={page} close={close} /></MobileLazy>}
    {page === 'log' && <MobileLazy title={t('monitoring.logs')} close={close}><Log close={close} /></MobileLazy>}
    {(page === 'logout' || page === 'shutdown') && <MobilePage title={t(page === 'shutdown' ? 'auth.shutDownQbittorrent' : 'auth.signOut')}
      close={close} busy={busy} footer={<Button block color={page === 'shutdown' ? 'danger' : 'primary'} loading={busy} onClick={endSession}>{t('common.confirm')}</Button>}>
      <div className="mobile-form">
        <p>{t(page === 'shutdown' ? 'auth.shutdownWarning' : 'auth.signOutWarning')}</p>
        {error && <MobileNotice error={error} />}
      </div>
    </MobilePage>}
  </>
}
