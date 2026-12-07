import { useTranslation } from 'react-i18next'
import { OptionInput } from '../OptionInput/OptionInput.jsx'

export function PathField({ label, value, change, paths, defaultPath, onSelect, openPresets, disabled }) {
  const { t } = useTranslation()
  const options = [
    ...(defaultPath ? [{ value: '', label: defaultPath, muted: true }] : []),
    ...paths.map((path) => ({ value: path })),
  ]
  return <OptionInput label={label} value={value} onChange={change} options={options} disabled={disabled}
    placeholder={defaultPath} dropdownLabel={t('settings.chooseAPath')} onSelect={onSelect}
    action={openPresets ? { label: t('settings.manageDownloadLocationPresets'), run: openPresets } : undefined} />
}
