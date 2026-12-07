import Button from 'antd/es/button'
import { post } from '../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { useSubmit } from '../../common/workspace/useSubmit.js'
import { Notice } from '../components/Feedback.jsx'
import { Modal } from '../components/Modal.jsx'

export default function SessionDialog({ shutdown, onClose, onExpired }) {
  const { t } = useTranslation()
  const { busy, error, submit } = useSubmit()
  return <Modal title={shutdown ? t('auth.shutDownQbittorrent') : t('auth.signOut')} onClose={onClose} busy={busy}>
    <p>{shutdown ? t('auth.shutdownWarning') : t('auth.signOutWarning')}</p>
    {error && <Notice error>{error}</Notice>}
    <footer className="modal-actions"><Button disabled={busy} onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="primary" danger={shutdown} disabled={busy} onClick={() => void submit(async () => {
        await post(shutdown ? 'app/shutdown' : 'auth/logout')
        if (shutdown) window.location.reload()
        else window.location.replace('./')
        onExpired()
      })}>{t('common.confirm')}</Button></footer>
  </Modal>
}
