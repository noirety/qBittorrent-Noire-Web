import { LockOutlined, UserOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import Card from 'antd/es/card'
import Input from 'antd/es/input'
import { useEffect, useState } from 'react'
import { authenticate } from '../../common/api/client.js'
import { mobileDevice } from '../../common/browser/interface.js'
import { useTranslation } from 'react-i18next'
import { useSubmit } from '../../common/workspace/useSubmit.js'
import { Notice } from '../components/Feedback.jsx'
import { Field } from '../components/Field.jsx'
import LanguageButton from '../components/LanguageButton.jsx'
import './Login.css'

const loginTitle = 'qBittorrent Web UI'

export default function Login({ expired = false, initialError = '' }) {
  const { t } = useTranslation()
  const autofocusUsername = !mobileDevice(navigator, window.matchMedia('(max-width: 699px)').matches)
  useEffect(() => {
    document.title = loginTitle
    return () => { document.title = 'qBittorrent Noire' }
  }, [])
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const { submit, busy, error } = useSubmit()

  function login(event) {
    event.preventDefault()
    void submit(async () => {
      await authenticate(username, password)
      window.location.replace('./')
    })
  }

  return <main className="login-layout login-layout--form"><Card className="login-card" variant="borderless">
    <div className="login-brand">
      <img src="./qbittorrent-tray.svg" alt="" width="48" height="48" />
      <h1>{loginTitle}</h1>
      <LanguageButton />
    </div>
    {expired && <Notice>{t('auth.sessionExpired')}</Notice>}
    {(error || initialError) && <Notice error>{error || initialError}</Notice>}
    <form className="login-form" onSubmit={login}>
      <Field label={t('auth.username')}><Input size="large" prefix={<UserOutlined aria-hidden="true" />} autoFocus={autofocusUsername} required value={username}
        onChange={(event) => setUsername(event.target.value)} autoComplete="username" /></Field>
      <Field label={t('auth.password')}><Input.Password size="large" prefix={<LockOutlined aria-hidden="true" />} required value={password}
        onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" /></Field>
      <Button type="primary" htmlType="submit" size="large" block loading={busy} aria-label={t('auth.signIn')}>{t('auth.signIn')}</Button>
    </form>
  </Card></main>
}
