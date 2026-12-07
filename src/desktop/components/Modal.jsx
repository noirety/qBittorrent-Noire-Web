import AntModal from 'antd/es/modal'
import { useTranslation } from 'react-i18next'

export function Modal({ title, children, onClose, large, busy, width = large ? 880 : 520 }) {
  const { t } = useTranslation()
  return <AntModal open centered title={title} width={width} onCancel={onClose} footer={null}
    closable={busy ? false : { 'aria-label': t('common.close') }} focusable={{ trap: true, focusTriggerAfterClose: true }}
    keyboard={!busy} mask={{ closable: false }} className="work-modal">
    {children}
  </AntModal>
}
