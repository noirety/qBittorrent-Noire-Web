import { Button, NavBar, Popup } from 'antd-mobile'
import { useEffect, useId, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import styles from './MobilePage.module.css'

export function MobilePage({ title, children, close, footer, className = '', busy = false, visible = true }) {
  const { t } = useTranslation()
  const { writing } = useMobileWorkspace()
  const blocked = busy || writing
  const titleId = useId()
  const dialog = useRef(null)

  useEffect(() => {
    const trigger = document.activeElement
    return () => {
      if (trigger instanceof HTMLElement && trigger.isConnected) trigger.focus()
    }
  }, [])

  useEffect(() => {
    if (visible) dialog.current?.focus({ preventScroll: true })
  }, [visible])

  return <Popup visible={visible} position="bottom" style={{ touchAction: 'auto', visibility: visible ? undefined : 'hidden' }} closeOnMaskClick={!blocked}
    onClose={blocked ? undefined : close} bodyClassName={styles.popup}>
    <section data-mobile-page ref={dialog} tabIndex={-1} className={styles.page + ' ' + className}
      role="dialog" aria-modal="true" aria-labelledby={titleId} onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented) return
        event.stopPropagation()
        if (!blocked) close()
      }}>
      <NavBar back={null} right={<Button fill="none" disabled={blocked} onClick={close}>{t('common.close')}</Button>}>
        <span id={titleId}>{title}</span>
      </NavBar>
      <div data-page-scroll className={styles.pageScroll}>{children}</div>
      {footer && <div className={styles.pageFooter}>{footer}</div>}
    </section>
  </Popup>
}
