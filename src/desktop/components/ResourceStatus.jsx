import Button from 'antd/es/button'
import { useTranslation } from 'react-i18next'
import { Loading, Notice } from './Feedback.jsx'

export default function ResourceStatus({ resource }) {
  const { t } = useTranslation()
  if (resource.error) return <Notice error action={<Button onClick={resource.reload}>{t('common.retry')}</Button>}>{resource.error}</Notice>
  return resource.data === null ? <Loading /> : null
}
