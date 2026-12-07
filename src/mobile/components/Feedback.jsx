import { Button, DotLoading, Empty, NoticeBar } from 'antd-mobile'
import { Suspense } from 'react'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../common/i18n/MessageError.js'
import { MobilePage } from './MobilePage/MobilePage.jsx'

export function MobileLoading() {
  const { t } = useTranslation()
  return <div className="mobile-loading" role="status">{t('common.loading')} <DotLoading /></div>
}

export function MobileEmpty({ children }) {
  return <Empty description={children} />
}

export function MobileNotice({ children, error, retry, retryText }) {
  const { t } = useTranslation()
  return <NoticeBar wrap color={error ? 'alert' : 'info'} content={error ? errorText(error, t) : children}
    extra={retry && <Button size="mini" fill="none" onClick={retry}>{retryText ?? t('common.retry')}</Button>} />
}

export function MobileResource({ resource, children }) {
  return <>
    {resource.error && <MobileNotice error={resource.error} retry={resource.reload} />}
    {resource.data == null ? !resource.error && <MobileLoading /> : children}
  </>
}

export function MobileLazy({ children, title, close, visible = true }) {
  const loading = close ? <MobilePage title={title} close={close}><MobileLoading /></MobilePage> : <MobileLoading />
  return <Suspense fallback={visible ? loading : null}>
    {children}
  </Suspense>
}
