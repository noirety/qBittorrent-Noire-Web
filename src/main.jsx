import './common/i18n/i18n.js'
import Button from 'antd/es/button'
import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { Loading, Notice } from './desktop/components/Feedback.jsx'
import ThemeProvider from './desktop/ThemeProvider.jsx'
import { isSessionExpired, readServerVersions } from './common/api/client.js'
import { watchInterface } from './common/browser/interface.js'
import { useTranslation } from 'react-i18next'
import { usePreference } from './common/workspace/usePreference.js'
import { useDownloadLocations } from './common/workspace/useDownloadLocations.js'
import { useWorkspace } from './common/workspace/useWorkspace.js'
import './desktop/theme.css'

const Login = lazy(() => import('./desktop/login/Login.jsx'))
const loadDesktop = () => import('./desktop/DesktopApp.jsx')
const loadMobile = () => import('./mobile/MobileApp.jsx')
const initialMobile = watchInterface()
const InitialApp = lazy(initialMobile ? loadMobile : loadDesktop)

function Workbench({ onExpired, mode, setMode }) {
  const [view, setView] = useState({ App: InitialApp, mobile: initialMobile })
  const workspace = useWorkspace(onExpired)
  const locations = useDownloadLocations()
  const { App, mobile } = view

  async function switchInterface() {
    const { default: NextApp } = await (mobile ? loadDesktop() : loadMobile())
    setView((current) => current === view ? { App: NextApp, mobile: !mobile } : current)
  }

  return <App {...{ onExpired, mode, setMode, workspace, locations }}
    openMobile={switchInterface} openDesktop={switchInterface} />
}

function Root({ mode, setMode }) {
  const { t } = useTranslation()
  const [screen, setScreen] = useState('loading')
  const [failure, setFailure] = useState('')
  const [attempt, setAttempt] = useState(0)
  const expire = useCallback(() => setScreen('expired'), [])
  useEffect(() => {
    const controller = new AbortController()
    void readServerVersions(controller.signal).then(() => setScreen('workbench'), (error) => {
      if (controller.signal.aborted) return
      if (isSessionExpired(error)) setScreen('login')
      else {
        setFailure(error)
        setScreen('error')
      }
    })
    return () => controller.abort()
  }, [attempt])

  if (screen === 'error') return <main className="login-layout"><Notice error action={
    <Button onClick={() => { setScreen('loading'); setAttempt((value) => value + 1) }}>{t('common.retry')}</Button>
  }>{failure}</Notice></main>

  return <Suspense fallback={<Loading />}>
    {screen === 'loading' && <main className="login-layout"><Loading /></main>}
    {(screen === 'login' || screen === 'expired') && <Login expired={screen === 'expired'} />}
    {screen === 'workbench' && <Workbench onExpired={expire} mode={mode} setMode={setMode} />}
  </Suspense>
}

function PrivatePage() {
  const [mode, setMode] = usePreference('theme', 'light')
  return <ThemeProvider mode={mode}><Root mode={mode} setMode={setMode} /></ThemeProvider>
}

createRoot(document.getElementById('root')).render(<PrivatePage />)
