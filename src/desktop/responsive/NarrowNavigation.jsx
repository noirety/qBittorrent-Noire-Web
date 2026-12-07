import { CloseOutlined, ReadOutlined, SwapOutlined } from '@ant-design/icons'
import { ConfigProvider as MobileConfigProvider, Popup, TabBar } from 'antd-mobile'
import mobileEnUS from 'antd-mobile/es/locales/en-US'
import mobileZhCN from 'antd-mobile/es/locales/zh-CN'
import { useTranslation } from 'react-i18next'
import { IconButton } from '../components/IconButton.jsx'
import './NarrowNavigation.css'

const icons = { transfer: SwapOutlined, rss: ReadOutlined }

export function MobileNav({ items, tab, onChange }) {
  const { i18n, t } = useTranslation()
  const language = i18n.resolvedLanguage
  return <MobileConfigProvider locale={language === 'en-US' ? mobileEnUS : mobileZhCN}>
    <nav className="mobile-navigation" aria-label={t('interface.workspace')}>
      <TabBar activeKey={tab} onChange={onChange} safeArea>
        {items.map(([key, label]) => {
          const Icon = icons[key]
          return <TabBar.Item key={key} title={label} icon={<Icon />} />
        })}
      </TabBar>
    </nav>
  </MobileConfigProvider>
}

export function MobileFilters({ open, onClose, children }) {
  const { i18n, t } = useTranslation()
  const language = i18n.resolvedLanguage
  return <MobileConfigProvider locale={language === 'en-US' ? mobileEnUS : mobileZhCN}>
    <Popup visible={open} position="bottom" closeOnMaskClick onClose={onClose} style={{ touchAction: 'auto' }}
      bodyClassName="mobile-filters">
      <IconButton className="mobile-filter-close" icon={CloseOutlined} label={t('transfers.closeFilters')} onClick={onClose} />
      {children}
    </Popup>
  </MobileConfigProvider>
}
