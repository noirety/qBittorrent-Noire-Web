import { DownOutlined } from '@ant-design/icons'
import AutoComplete from 'antd/es/auto-complete'
import Checkbox from 'antd/es/checkbox'
import Input from 'antd/es/input'
import Select from 'antd/es/select'
import { useTranslation } from 'react-i18next'
import { displaySetting } from '../../common/settings/settingValues.js'
import { Field } from '../components/Field.jsx'
import WatchedFolders from './WatchedFolders.jsx'

export default function SettingField({ field, original, value, onChange }) {
  const { t } = useTranslation()
  const computed = value ?? displaySetting(field, original)
  const change = (event) => onChange(event.target.value)
  if (field.type === 'connection-limit') {
    const label = t(field.label)
    return <div className="connection-limit">
      <Checkbox checked={computed.enabled} onChange={(event) => onChange({ ...computed, enabled: event.target.checked })}>{label}</Checkbox>
      <Input type="number" inputMode="numeric" size="small" min={field.min} max={field.max} step={1} aria-label={label}
        disabled={!computed.enabled} value={computed.limit}
        onChange={(event) => onChange({ ...computed, limit: event.target.value })} />
    </div>
  }
  if (field.type === 'watched-folders') return <WatchedFolders rows={computed} onChange={onChange} />
  if (field.type === 'checkbox') return <Checkbox checked={Boolean(computed)} onChange={(event) => onChange(event.target.checked)}>{t(field.label)}</Checkbox>
  if (field.suggestions) return <Field label={t(field.label)}>
    <AutoComplete value={String(computed)} onChange={onChange} showSearch={{ filterOption: false }}
      options={field.suggestions.map((value) => ({ value: String(value) }))}
      suffix={<DownOutlined aria-hidden="true" />}>
      <Input inputMode="decimal" />
    </AutoComplete>
  </Field>
  if (field.type === 'select') {
    const selected = String(computed)
    const options = field.choices.map(([key, label]) => ({ value: String(key), label: label ? t(label) : key }))
    if (!options.some((option) => option.value === selected)) options.unshift({ value: selected, label: selected || '—' })
    return <Field label={t(field.label)}>
      <Select value={selected} onChange={onChange} options={options} />
    </Field>
  }
  return <Field label={t(field.label)}>
    {field.type === 'textarea'
      ? <Input.TextArea rows={3} value={computed} onChange={change} />
      : field.type === 'password' ? <Input.Password value={computed} autoComplete="new-password" onChange={change} />
        : <Input type={field.type} min={field.min} max={field.max} step={field.step} value={computed} onChange={change} />}
  </Field>
}
