import { RightOutlined } from '@ant-design/icons'
import { Button, Input, Picker, TextArea } from 'antd-mobile'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { MobileNotice } from './Feedback.jsx'

export function MobileField({ label, hint, children }) {
  const id = useId()
  const hintId = id + '-hint'
  return <div className="mobile-field" role="group" aria-labelledby={id} aria-describedby={hint ? hintId : undefined}>
    <span className="mobile-field-label" id={id}>{label}</span>
    {children}
    {hint && <small id={hintId}>{hint}</small>}
  </div>
}

export function MobileInput({ label, hint, multiline, hideLabel, ...props }) {
  const Control = multiline ? TextArea : Input
  const control = <Control aria-label={label} {...props} />
  return hideLabel ? control : <MobileField label={label} hint={hint}>{control}</MobileField>
}

export function MobileChoice({ label, options, value, onChange, disabled, displayValue }) {
  const { t } = useTranslation()
  const [open, setOpen] = useState(false)
  const selected = options.find(([key]) => key === value)
  return <MobileField label={label}>
    <Button disabled={disabled} fill="outline" onClick={() => setOpen(true)} aria-label={label}
      aria-haspopup="dialog" className="mobile-choice">
      <span>{displayValue ?? selected?.[1] ?? t('common.selectAnOption')}</span><RightOutlined aria-hidden="true" />
    </Button>
    <Picker title={label} visible={open} columns={[options.map(([key, text]) => ({ label: text, value: key }))]}
      value={selected ? [value] : undefined} onClose={() => setOpen(false)} onConfirm={([key]) => onChange(key)} />
  </MobileField>
}

export function MobileForm({ id, submit, children, error }) {
  return <form id={id} className="mobile-form" onSubmit={(event) => { event.preventDefault(); submit() }}>
    {children}
    {error && <MobileNotice error={error} />}
  </form>
}

export function MobileSubmitButton({ form, busy, disabled, children, color = 'primary' }) {
  const { t } = useTranslation()
  return <Button block color={color} type="submit" form={form} loading={busy} disabled={disabled}>
    {busy ? t('transfers.submitting') : children}
  </Button>
}
