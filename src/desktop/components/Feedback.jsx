import Alert from 'antd/es/alert'
import Spin from 'antd/es/spin'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../common/i18n/MessageError.js'

export function Notice({ children, error = false, action }) {
  const { t } = useTranslation()
  return <Alert className="notice" type={error ? 'error' : 'info'} showIcon title={children instanceof Error ? errorText(children, t) : children} action={action} />
}

export function Loading({ children }) {
  const { t } = useTranslation()
  return <div className="loading" role="status"><Spin size="small" />{children ?? t('common.loading')}</div>
}
