import {
  BarChartOutlined, FileAddOutlined, FileTextOutlined, FullscreenExitOutlined,
  FullscreenOutlined, LinkOutlined, LogoutOutlined, MobileOutlined, MoonOutlined, MoreOutlined, PoweroffOutlined,
  SettingOutlined, SunOutlined,
} from '@ant-design/icons'
import AntApp from 'antd/es/app'
import Button from 'antd/es/button'
import Dropdown from 'antd/es/dropdown'
import Layout from 'antd/es/layout'
import { useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { IconButton } from '../../components/IconButton.jsx'
import LanguageButton from '../../components/LanguageButton.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import './WorkbenchHeader.css'

export default function WorkbenchHeader({ tab, tabs, setTab, narrow, openAdd, setDialog, mode, setMode, openMobile }) {
  const { t } = useTranslation()
  const { message } = AntApp.useApp()
  const [fullscreen, setFullscreen] = useState(false)

  useEffect(() => {
    const update = () => setFullscreen(Boolean(document.fullscreenElement))
    document.addEventListener('fullscreenchange', update)
    return () => document.removeEventListener('fullscreenchange', update)
  }, [])

  function toggleFullscreen() {
    const failure = () => void message.error(t('interface.fullScreenFailed'))
    const request = fullscreen ? document.exitFullscreen?.() : document.documentElement.requestFullscreen?.()
    if (request) request.catch(failure)
    else failure()
  }

  return <Layout.Header className="global-bar">
    <div className={tab === 'rss' ? 'global-brand global-brand-rss' : 'global-brand'}>
      <Button type="text" className="global-brand-button" aria-label={t('interface.reloadQbittorrentPage')}
        icon={<img src="./qbittorrent-tray.svg" width="32" height="32" alt="" />} onClick={() => window.location.reload()}>
        <strong>qBittorrent</strong>
      </Button>
    </div>
    {!narrow && <Tabs className="primary-tabs" label={t('interface.workspace')} items={tabs} value={tab} onChange={setTab} />}
    <div className="global-tools">
      <div className="global-add">
        <Button type="primary" icon={<LinkOutlined aria-hidden="true" />} onClick={() => openAdd('link')} aria-label={t('transfers.addLinks')}><span>{t('transfers.addLinks')}</span></Button>
        <Button icon={<FileAddOutlined aria-hidden="true" />} onClick={() => openAdd('file')} aria-label={t('transfers.addFiles')}><span>{t('transfers.addFiles')}</span></Button>
      </div>
      <IconButton icon={BarChartOutlined} label={t('monitoring.statistics')} onClick={() => setDialog({ kind: 'stats' })} />
      <IconButton icon={FileTextOutlined} label={t('monitoring.logs')} aria-haspopup="dialog"
        onClick={() => setDialog({ kind: 'log' })} />
      <IconButton icon={SettingOutlined} label={t('settings.serverSettings')} onClick={() => setDialog({ kind: 'settings' })} />
      <IconButton icon={MobileOutlined} label={t('interface.switchToMobile')}
        onClick={() => openMobile().catch(() => void message.error(t('interface.mobileLoadFailed')))} />
      <LanguageButton />
      <IconButton icon={mode === 'dark' ? SunOutlined : MoonOutlined} label={mode === 'dark' ? t('interface.lightTheme') : t('interface.darkTheme')}
        onClick={() => setMode(mode === 'dark' ? 'light' : 'dark')} />
      <Dropdown trigger={['click']} menu={{
        items: [
          { key: 'fullscreen', label: fullscreen ? t('interface.exitFullScreen') : t('interface.fullScreen'), icon: fullscreen ? <FullscreenExitOutlined aria-hidden="true" /> : <FullscreenOutlined aria-hidden="true" /> },
          { key: 'logout', label: t('auth.signOut'), icon: <LogoutOutlined aria-hidden="true" /> },
          { key: 'shutdown', label: t('auth.shutDownQbittorrent'), icon: <PoweroffOutlined aria-hidden="true" />, danger: true },
        ],
        onClick: ({ key }) => key === 'fullscreen' ? toggleFullscreen() : setDialog({ kind: key }),
      }}>
        <Button type="text" icon={<MoreOutlined aria-hidden="true" />} aria-label={t('interface.moreServerActions')} />
      </Dropdown>
    </div>
  </Layout.Header>
}
