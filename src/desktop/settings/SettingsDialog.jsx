import { MessageError } from '../../common/i18n/MessageError.js'
import Button from 'antd/es/button'
import Input from 'antd/es/input'
import Select from 'antd/es/select'
import { Fragment, useEffect, useRef, useState } from 'react'
import { readPreferences, savePreferences } from '../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { languageOptions } from '../../common/i18n/i18n.js'
import { allFields, preferenceChanges } from '../../common/settings/preferenceChanges.js'
import { confirmedSettings, settings } from '../../common/settings/settingsSchema.js'
import { parseDownloadLocations } from '../../common/workspace/useDownloadLocations.js'
import { useResource } from '../../common/workspace/useResource.js'
import { useSubmit } from '../../common/workspace/useSubmit.js'
import { Field } from '../components/Field.jsx'
import { Notice } from '../components/Feedback.jsx'
import { Modal } from '../components/Modal.jsx'
import { Tabs } from '../components/Tabs.jsx'
import ResourceStatus from '../components/ResourceStatus.jsx'
import SettingField from './SettingField.jsx'
import './SettingsDialog.css'

const sections = Object.keys(settings)

function settingRows(fields, { logGroup = false, groupCheckboxes = false }) {
  const rows = []
  let row = null
  for (const field of fields) {
    const fullWidth = field.type === 'textarea' || field.type === 'watched-folders' || field.type === 'connection-limit'
    const checkbox = field.type === 'checkbox'
    const maxFields = logGroup || (groupCheckboxes && checkbox) ? 3 : 2
    const changesControl = groupCheckboxes && row && checkbox !== (row[0].type === 'checkbox')
    if (!row || row.length >= maxFields || fullWidth || (logGroup && checkbox) || changesControl) {
      row = []
      rows.push(row)
    }
    row.push(field)
    if (fullWidth) row = null
  }
  return rows
}

export default function SettingsDialog({ initial = 'behavior', focusDownloadLocations, downloadLocations, onSaveLocations, onClose, onChanged }) {
  const { t, i18n } = useTranslation()
  const [section, setSection] = useState(initial)
  const [draft, setDraft] = useState({})
  const [locationsText, setLocationsText] = useState(() => downloadLocations.join('\n'))
  const [confirmation, setConfirmation] = useState(null)
  const locationsGroup = useRef(null)
  const resource = useResource(readPreferences)
  const { data } = resource
  const { submit, busy, error, setError } = useSubmit()
  const locations = parseDownloadLocations(locationsText)
  const locationsChanged = locations.join('\n') !== downloadLocations.join('\n')
  const hasServerDraft = data && Object.keys(draft).length > 0
  const behavior = section === 'behavior' && !confirmation
  const setField = (key, value) => { setDraft((old) => ({ ...old, [key]: value })); setConfirmation(null) }

  useEffect(() => {
    if (focusDownloadLocations) locationsGroup.current?.scrollIntoView({ block: 'nearest' })
  }, [data, focusDownloadLocations, section])

  async function save(changes) {
    const serverChanged = Object.keys(changes).length > 0
    if (serverChanged) await savePreferences(changes)
    if (locationsChanged) onSaveLocations(locations)
    if (settings.webUi.alternateInterface.some(({ key }) => Object.hasOwn(changes, key))) {
      window.location.reload()
      return
    }
    onChanged(serverChanged)
    onClose()
  }
  function review(event) {
    event.preventDefault()
    if (confirmation) { void submit(() => save(confirmation)); return }
    let changes
    try {
      changes = hasServerDraft ? preferenceChanges(draft, data) : {}
    } catch (failure) {
      setError(failure)
      return
    }
    if (!locationsChanged && !Object.keys(changes).length) { setError(new MessageError('errors.noChanges')); return }
    if (Object.keys(changes).some((key) => confirmedSettings.has(key))) {
      setError('')
      setConfirmation(changes)
      return
    }
    void submit(() => save(changes))
  }

  return <Modal title={t('settings.serverSettings')} onClose={onClose} busy={busy} width={680}>
    <form onSubmit={review} className="settings-form">
      <Tabs label={t('settings.sectionNavigation')} items={sections.map((key) => [key, t('settings.sections.' + key)])} value={section} onChange={setSection} />
      <div className={behavior ? 'settings-fields behavior-settings' : 'settings-fields'} key={confirmation ? 'confirmation' : section}>
        {behavior && <fieldset className="settings-group"><legend>{t('interface.interface')}</legend>
          <div className="settings-row">
            <Field label={t('interface.interfaceLanguage')}>
              <Select value={i18n.resolvedLanguage} onChange={(value) => void i18n.changeLanguage(value)}
                options={languageOptions} optionRender={({ value, label }) => <span lang={value}>{label}</span>}
                labelRender={({ value, label }) => <span lang={value}>{label}</span>} />
            </Field>
          </div>
        </fieldset>}
        <ResourceStatus resource={resource} />
        {confirmation ? <>
          <Notice>{t('settings.confirmChangesWarning')}</Notice>
          <ul className="target-list">{allFields.filter((field) => Object.hasOwn(confirmation, field.key))
            .map((field) => <li key={field.key}>{t(field.label)}</li>)}</ul>
        </> : Object.entries(settings[section]).map(([title, fields]) => {
          const isSupported = ({ key }) => data && (Object.hasOwn(data, key) || key === 'web_ui_password')
          const logGroup = behavior && title === 'logging'
          const rows = logGroup
            ? settingRows(fields, { logGroup }).map((row) => row.filter(isSupported)).filter((row) => row.length)
            : settingRows(fields.filter(isSupported), { groupCheckboxes: !behavior })
          return <Fragment key={title}>
            {!!rows.length && <fieldset className={logGroup ? 'settings-group settings-log' : 'settings-group'}><legend>{t('settings.groups.' + title)}</legend>
              <div className="settings-group-fields">
                {rows.map((row) => <div className="settings-row" key={row[0].key}>
                  {row.map((field) => <SettingField key={field.key} field={field} original={data[field.key]}
                    value={draft[field.key]} onChange={(value) => setField(field.key, value)} />)}
                </div>)}
              </div>
            </fieldset>}
            {section === 'downloads' && title === 'paths' && <fieldset className="settings-group download-locations-settings" ref={locationsGroup}>
              <legend>{t('settings.downloadLocationPresets')}</legend>
              <Field label={t('settings.downloadLocations')} hint={t('settings.downloadLocationsHint')}>
                <Input.TextArea rows={5} autoFocus={focusDownloadLocations} value={locationsText}
                  onChange={(event) => setLocationsText(event.target.value)} />
              </Field>
            </fieldset>}
          </Fragment>
        })}
      </div>
      {error && <Notice error>{error}</Notice>}
      <footer className="modal-actions">
        <Button disabled={busy} onClick={confirmation ? () => setConfirmation(null) : onClose}>{confirmation ? t('settings.backToEditing') : t('common.cancel')}</Button>
        <Button htmlType="submit" type="primary" disabled={busy || (!hasServerDraft && !locationsChanged)}>{busy ? t('settings.saving') : confirmation ? t('settings.confirmAndSave') : t('common.save')}</Button>
      </footer>
    </form>
  </Modal>
}
