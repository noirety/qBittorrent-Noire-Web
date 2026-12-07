import { DeleteOutlined, PlusOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import Input from 'antd/es/input'
import Select from 'antd/es/select'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Field } from '../components/Field.jsx'
import { choiceOptions } from '../components/formOptions.js'

const watchedDestinations = [
  ['default', 'settings.fields.save_path'],
  ['watched', 'settings.watchedFolder'],
  ['custom', 'settings.customSavePath'],
]

export default function WatchedFolders({ rows, onChange }) {
  const { t } = useTranslation()
  const [newRowId, setNewRowId] = useState(null)
  const options = choiceOptions(watchedDestinations, t)
  const edit = (id, changes) => onChange(rows.map((row) => row.id === id ? { ...row, ...changes } : row))
  const add = () => {
    const id = rows.reduce((next, row) => Math.max(next, row.id + 1), 0)
    setNewRowId(id)
    onChange([...rows, { id, directory: '', destination: 'default', savePath: '' }])
  }

  return <div className="settings-watch-folders">
    {rows.map(({ id, directory, destination, savePath }) => <div className="settings-watch-folder" key={id}>
      <Field label={t('settings.watchedFolder')}>
        <Input value={directory} onChange={(event) => edit(id, { directory: event.target.value })} autoFocus={id === newRowId} />
      </Field>
      <Field label={t('settings.saveTo')}>
        <Select value={destination} options={options} onChange={(value) => edit(id, { destination: value })} />
      </Field>
      <Button className="settings-watch-remove" danger icon={<DeleteOutlined aria-hidden="true" />} aria-label={t('settings.removeThisWatchedFolder')}
        title={t('settings.removeThisWatchedFolder')} onClick={() => onChange(rows.filter((row) => row.id !== id))} />
      {destination === 'custom' && <Field label={t('settings.customSavePath')} wide>
        <Input value={savePath} onChange={(event) => edit(id, { savePath: event.target.value })} />
      </Field>}
    </div>)}
    <div><Button icon={<PlusOutlined aria-hidden="true" />} onClick={add}>{t('settings.addWatchedFolder')}</Button></div>
  </div>
}
