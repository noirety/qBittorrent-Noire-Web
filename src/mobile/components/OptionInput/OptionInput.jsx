import { DownOutlined } from '@ant-design/icons'
import { Button, Popover } from 'antd-mobile'
import { useEffect, useId, useRef, useState } from 'react'
import { MobileField, MobileInput } from '../Fields.jsx'
import styles from './OptionInput.module.css'

export function OptionInput({ label, value, onChange, options, placeholder, dropdownLabel, onSelect, action, disabled }) {
  const id = useId()
  const field = useRef(null)
  const trigger = useRef(null)
  const menu = useRef(null)
  const [menuWidth, setMenuWidth] = useState(0)
  const hasOptions = options.length > 0 || Boolean(action)
  const open = Boolean(menuWidth) && !disabled && hasOptions

  useEffect(() => {
    if (open && trigger.current?.nativeElement?.matches(':focus-visible')) {
      menu.current?.querySelector('button')?.focus({ preventScroll: true })
    }
  }, [open])

  function closeMenu() {
    setMenuWidth(0)
    trigger.current?.nativeElement?.focus({ preventScroll: true })
  }

  function choose(optionValue) {
    onChange(optionValue)
    onSelect?.(optionValue)
    closeMenu()
  }

  return <MobileField label={label}>
    <div className={styles.field} ref={field} onKeyDown={(event) => {
      if (!open || event.key !== 'Escape') return
      event.stopPropagation()
      closeMenu()
    }}>
      <MobileInput hideLabel label={label} value={value} onChange={onChange} placeholder={placeholder}
        autoCapitalize="none" autoCorrect="off" disabled={disabled} />
      {hasOptions && <Popover className={styles.popover} placement="bottom-end" trigger="click"
        visible={open} onVisibleChange={(visible) => setMenuWidth(visible ? field.current?.getBoundingClientRect().width ?? 0 : 0)}
        destroyOnHide content={<div id={id} ref={menu} className={styles.options} style={{ width: menuWidth }}>
          <div className={styles.optionList}>
            {options.map((option) => <Button key={option.value} block fill="none"
              className={option.muted ? styles.mutedOption : undefined} aria-pressed={value === option.value}
              onClick={() => choose(option.value)}>{option.label ?? option.value}</Button>)}
          </div>
          {action && <Button block color="primary" onClick={() => {
            closeMenu()
            action.run()
          }}>{action.label}</Button>}
        </div>}>
        <Button ref={trigger} className={styles.trigger} fill="none" disabled={disabled}
          aria-label={dropdownLabel} aria-expanded={open} aria-controls={open ? id : undefined}>
          <DownOutlined aria-hidden="true" />
        </Button>
      </Popover>}
    </div>
  </MobileField>
}
