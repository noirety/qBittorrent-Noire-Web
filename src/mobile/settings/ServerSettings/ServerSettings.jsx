import { MessageError } from '../../../common/i18n/MessageError.js'
import { Button, Checkbox, Collapse, Picker, Toast } from 'antd-mobile'
import { Fragment, useId, useState } from 'react'
import { readPreferences, savePreferences } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { allFields, preferenceChanges } from '../../../common/settings/preferenceChanges.js'
import { confirmedSettings, settings } from '../../../common/settings/settingsSchema.js'
import { displaySetting } from '../../../common/settings/settingValues.js'
import { parseDownloadLocations } from '../../../common/workspace/useDownloadLocations.js'
import { useResource } from '../../../common/workspace/useResource.js'
import { MobileNotice, MobileResource } from '../../components/Feedback.jsx'
import { MobileChoice, MobileField, MobileForm, MobileInput, MobileSubmitButton } from '../../components/Fields.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import styles from '../settings.module.css'

function WatchedFolders({ rows, change, disabled }) {
  const { t } = useTranslation()
  const [nextId, setNextId] = useState(() => rows.reduce((max, row) => Math.max(max, row.id), -1) + 1)
  const choices = [['default', 'settings.useTheServerDefault'], ['watched', 'settings.watchedFolder'], ['custom', 'settings.customPath']]
  return <>
    {rows.map((row) => {
      const onChange = (key, value) => change(rows.map((item) => item.id === row.id ? { ...row, [key]: value } : item))
      return <div className="mobile-form mobile-card" key={row.id}>
        <MobileInput label={t('settings.watchedFolder')} value={row.directory} onChange={(value) => onChange('directory', value)} disabled={disabled} />
        <MobileChoice label={t('transfers.savePath')} value={row.destination} options={choices.map(([key, label]) => [key, t(label)])}
          onChange={(value) => onChange('destination', value)} disabled={disabled} />
        {row.destination === 'custom' && <MobileInput label={t('settings.customPath')} value={row.savePath}
          onChange={(value) => onChange('savePath', value)} disabled={disabled} />}
        <Button fill="outline" color="danger" disabled={disabled} onClick={() => change(rows.filter((item) => item.id !== row.id))}>{t('common.remove')}</Button>
      </div>
    })}
    <Button fill="outline" disabled={disabled} onClick={() => {
      change([...rows, { id: nextId, directory: '', destination: 'default', savePath: '' }])
      setNextId(nextId + 1)
    }}>{t('settings.addWatchedFolder')}</Button>
  </>
}

function SettingField({ field, original, draft, change, disabled }) {
  const { t } = useTranslation()
  const value = draft ?? displaySetting(field, original)
  const label = t(field.label)
  if (field.type === 'watched-folders') return <WatchedFolders rows={value} change={change} disabled={disabled} />
  if (field.type === 'checkbox') return <Checkbox checked={Boolean(value)} disabled={disabled} onChange={change}>{label}</Checkbox>
  if (field.type === 'connection-limit') return <div className="mobile-connection-limit">
    <Checkbox checked={value.enabled} disabled={disabled} onChange={(enabled) => change({ ...value, enabled })}>{label}</Checkbox>
    <MobileInput label={label} type="number" min={field.min} max={field.max} disabled={!value.enabled || disabled}
      value={String(value.limit)} onChange={(limit) => change({ ...value, limit })} />
  </div>
  if (field.type === 'select') {
    const choices = field.choices.map(([key, label]) => [String(key), label ? t(label) : key])
    const current = String(value)
    if (!choices.some(([key]) => key === current)) choices.unshift([current, current || '—'])
    return <MobileChoice label={label} value={current} options={choices} onChange={change} disabled={disabled} />
  }
  if (field.suggestions) return <MobileField label={label}>
    <div className="mobile-rate-input">
      <MobileInput label={label} hideLabel type="number" min={field.min} step="any" value={String(value)} onChange={change} disabled={disabled} />
      <Picker title={label} value={field.suggestions.includes(Number(value)) ? [String(value)] : undefined}
        columns={[field.suggestions.map((rate) => ({ value: String(rate), label: rate }))]} onConfirm={([rate]) => change(rate)}>
        {(_, actions) => <Button size="small" fill="outline" disabled={disabled} aria-haspopup="dialog"
          onClick={actions.open}>{t('monitoring.choosePreset')}</Button>}
      </Picker>
    </div>
  </MobileField>
  return <MobileInput label={label} multiline={field.type === 'textarea'} rows={3} type={field.type === 'textarea' ? undefined : field.type}
    min={field.min} max={field.max} step={field.step} value={String(value)} onChange={change} disabled={disabled} />
}

export default function ServerSettings({ section, close, onSaved }) {
  const { t } = useTranslation()
  const { workspace, locations: { downloadLocations, saveDownloadLocations } } = useMobileWorkspace()
  const [draft, setDraft] = useState({})
  const [locationsText, setLocationsText] = useState(() => downloadLocations.join('\n'))
  const [confirmation, setConfirmation] = useState(null)
  const resource = useResource(readPreferences)
  const { data } = resource
  const { submit, busy, error, setError } = useMobileSubmit()
  const form = useId()
  const locations = parseDownloadLocations(locationsText)
  const locationsChanged = section === 'downloads' && locations.join('\n') !== downloadLocations.join('\n')
  const changed = locationsChanged || Boolean(data && Object.keys(draft).length)

  async function save(changes) {
    if (Object.keys(changes).length) {
      await savePreferences(changes)
      if (settings.webUi.alternateInterface.some(({ key }) => Object.hasOwn(changes, key))) {
        window.location.reload()
        return
      }
      workspace.refresh()
      workspace.refreshPreferences()
    }
    if (locationsChanged) saveDownloadLocations(locations)
    onSaved?.()
    Toast.show(t('settings.settingsSaved'))
    close()
  }

  function review() {
    void submit(async () => {
      if (confirmation) { await save(confirmation); return }
      const changes = data ? preferenceChanges(draft, data) : {}
      if (!locationsChanged && !Object.keys(changes).length) throw new MessageError('errors.noChanges')
      if (Object.keys(changes).some((key) => confirmedSettings.has(key))) {
        setConfirmation(changes)
        return
      }
      await save(changes)
    })
  }

  const groups = Object.entries(settings[section])
  const openGroups = groups.filter(([, fields]) => fields.some(({ key }) => data && (Object.hasOwn(data, key) || key === 'web_ui_password')))
  const renderFields = (fields) => fields.filter(({ key }) => Object.hasOwn(data, key) || key === 'web_ui_password').map((field) =>
    <SettingField key={field.key} {...{ field }} original={data[field.key]} draft={draft[field.key]} disabled={busy}
      change={(value) => setDraft((old) => ({ ...old, [field.key]: value }))} />)

  return <MobilePage className={styles.settingsPage} title={t(section === 'speed' ? 'monitoring.speedLimits' : 'settings.sections.' + section)} close={close} busy={busy} footer={<div className="mobile-inline">
    {confirmation && <Button fill="outline" disabled={busy} onClick={() => { setConfirmation(null); setError('') }}>{t('settings.backToEditing')}</Button>}
    <MobileSubmitButton form={form} busy={busy} disabled={!changed}>{t(confirmation ? 'settings.confirmAndSave' : 'common.save')}</MobileSubmitButton>
  </div>}>
    <MobileForm id={form} submit={review} error={error}>
      {confirmation ? <>
        <MobileNotice>{t('settings.confirmChangesWarning')}</MobileNotice>
        <ul className="mobile-target-list">{allFields.filter(({ key }) => Object.hasOwn(confirmation, key)).map(({ key, label }) => <li key={key}>{t(label)}</li>)}</ul>
      </> : <>
        <MobileResource resource={resource} />
        <Collapse className="mobile-card" defaultActiveKey={groups.map(([key]) => key).slice(0, section === 'downloads' ? 2 : 1)}>
          {(section === 'downloads' ? groups : openGroups).map(([title, fields]) => <Fragment key={title}>
            {openGroups.some(([group]) => group === title) && <Collapse.Panel key={title} title={t('settings.groups.' + title)}>
              <div className="mobile-form">{renderFields(fields)}</div>
            </Collapse.Panel>}
            {section === 'downloads' && title === 'paths' && <Collapse.Panel key="presets" title={t('settings.downloadLocationPresets')}>
              <div className="mobile-form"><MobileInput label={t('settings.downloadLocations')} multiline rows={5} value={locationsText} disabled={busy}
                hint={t('settings.downloadLocationsHint')} onChange={setLocationsText} /></div>
            </Collapse.Panel>}
          </Fragment>)}
        </Collapse>
      </>}
    </MobileForm>
  </MobilePage>
}
