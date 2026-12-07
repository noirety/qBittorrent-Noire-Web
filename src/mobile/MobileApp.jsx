import { ConfigProvider } from 'antd-mobile'
import enUS from 'antd-mobile/es/locales/en-US'
import zhCN from 'antd-mobile/es/locales/zh-CN'
import { useLayoutEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MobileNavigation } from './navigation/MobileNavigation.jsx'
import { MobileWorkspace } from './navigation/MobileWorkspace.jsx'
import MobileHome from './transfers/MobileHome/MobileHome.jsx'
import './theme.css'

export default function MobileApp({ workspace, locations, mode, setMode, openDesktop, onExpired }) {
  const { i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const [writing, setWriting] = useState(false)
  useLayoutEffect(() => {
    document.documentElement.dataset.interface = 'mobile'
    return () => { delete document.documentElement.dataset.interface }
  }, [])

  return <ConfigProvider locale={language === 'en-US' ? enUS : zhCN}>
    <MobileWorkspace.Provider value={{ workspace, locations, mode, setMode, openDesktop, onExpired, writing, setWriting }}>
      <MobileNavigation busy={writing}><MobileHome /></MobileNavigation>
    </MobileWorkspace.Provider>
  </ConfigProvider>
}
