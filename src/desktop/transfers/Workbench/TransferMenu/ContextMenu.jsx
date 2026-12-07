import ConfigProvider from 'antd/es/config-provider'
import Dropdown from 'antd/es/dropdown'
import { useTranslation } from 'react-i18next'
import './ContextMenu.css'

const contextMenuTheme = { components: { Dropdown: { paddingBlock: 3 } } }

export default function ContextMenu({ menu, entries, narrow, onClose }) {
  const { t } = useTranslation()
  const actions = new Map()
  function toItems(entries, prefix = '') {
    return entries.map((entry, index) => {
      const key = prefix + index
      if (entry === null) return { type: 'divider', key }
      const { label, disabled, danger, children, action, icon: Icon } = entry
      const icon = Icon && <Icon aria-hidden="true" />
      if (children) return { key, label, icon, disabled, popupClassName: 'task-menu-submenu', children: toItems(children, key + '-') }
      actions.set(key, action)
      return { key, label, icon, disabled, danger }
    })
  }
  const items = toItems(entries)
  return <ConfigProvider theme={contextMenuTheme}>
    <Dropdown open autoFocus trigger={['click']} classNames={{ root: 'task-menu' }}
      onOpenChange={(open) => { if (!open) onClose() }}
      menu={{ 'aria-label': t(menu.group ? 'common.actions' : 'transfers.transferActions'), items, triggerSubMenuAction: narrow ? 'click' : 'hover', onClick: ({ key, domEvent }) => {
        domEvent.stopPropagation()
        menu.trigger.focus({ preventScroll: true })
        onClose()
        actions.get(key)?.()
      } }}>
      <span className="menu-anchor" tabIndex={-1} style={{ left: menu.x, top: menu.y }}
        onFocus={() => menu.trigger.focus({ preventScroll: true })} />
    </Dropdown>
  </ConfigProvider>
}

export function menuAnchor(event) {
  const trigger = event.currentTarget
  if (event.type === 'click' && event.detail === 0) {
    const { right, bottom } = trigger.getBoundingClientRect()
    return { trigger, x: right, y: bottom }
  }
  return { trigger, x: event.clientX, y: event.clientY }
}
