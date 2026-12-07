import Button from 'antd/es/button'
import Checkbox from 'antd/es/checkbox'
import Input from 'antd/es/input'
import Select from 'antd/es/select'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { commands, currentTargets, runTorrentCommand, sharedContent } from '../../../common/transfers/transferActions.js'
import { nameOrder, splitTags } from '../../../common/transfers/transferList.js'
import { useSubmit } from '../../../common/workspace/useSubmit.js'
import { Notice } from '../../components/Feedback.jsx'
import { Field } from '../../components/Field.jsx'
import { nameOptions } from '../../components/formOptions.js'
import { Modal } from '../../components/Modal.jsx'

const fields = { location: 'transfers.destinationPath', name: 'transfers.torrentName', tags: 'transfers.tag', limit: 'transfers.limitInput' }

export default function ActionDialog({ action, targets, rows, torrents, tags, onClose, onChanged }) {
  const { t } = useTranslation()
  const command = commands[action]
  const field = command.field
  const first = targets[0]
  const [value, setValue] = useState(field === 'name' ? first.name
    : field === 'location' ? (first.save_path ?? '') : field === 'limit' ? '0' : field === 'tags' ? [] : '')
  const [share, setShare] = useState({ ratioLimit: -2, seedingTimeLimit: -2, inactiveSeedingTimeLimit: -2 })
  const [deleteFiles, setDeleteFiles] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)
  const { busy, error, submit } = useSubmit()
  const present = currentTargets(targets, torrents)
  const tagOptions = action === 'removeTags'
    ? [...new Set(present.flatMap((row) => splitTags(row.tags)))].sort(nameOrder.compare) : tags
  const sharing = action === 'delete' ? sharedContent(rows, targets) : []

  function confirm(event) {
    event.preventDefault()
    if (!present.length || (deleteFiles && !acknowledged)) return
    void submit(async () => {
      await runTorrentCommand(action, present, { value, share, deleteFiles })
      onChanged(t('transfers.actionSubmitted', { action: t(command.name), count: present.length }))
      onClose()
    })
  }

  return <Modal title={t(command.name)} onClose={onClose} busy={busy}>
    <form onSubmit={confirm}>
      <p className="muted">{t(present.length === targets.length ? 'transfers.targetCount' : 'transfers.targetCountWithMissing', { count: targets.length, missing: targets.length - present.length })}</p>
      <ul className="target-list">{targets.map((row) => <li key={row.hash} title={row.name}>{row.name}</li>)}</ul>
      {field in fields && <Field label={t(fields[field])}>
        {field === 'limit' ? <Input required type="number" min="0" max="2097151" value={value} onChange={(event) => setValue(event.target.value)} />
          : field === 'tags'
            ? <Select autoFocus mode="multiple" placement="topLeft" showSearch value={value} onChange={setValue}
              options={nameOptions(tagOptions)} />
            : <Input autoFocus required value={value} onChange={(event) => setValue(event.target.value)} />}
      </Field>}
      {field === 'share' && <div className="form-grid">
        {Object.entries({ ratioLimit: t('transfers.shareRatioLimit'), seedingTimeLimit: t('transfers.seedingTimeLimitMin'), inactiveSeedingTimeLimit: t('transfers.inactiveSeedingLimitMin') }).map(([key, label]) =>
          <Field key={key} label={label} hint={t('transfers.shareLimitSentinels')}>
            <Input required type="number" min="-2" step={key === 'ratioLimit' ? 'any' : '1'} value={share[key]}
              onChange={(event) => setShare({ ...share, [key]: event.target.value })} />
          </Field>
        )}
      </div>}
      {action === 'delete' && <div className="form-gap">
        <Checkbox checked={deleteFiles} onChange={(event) => { setDeleteFiles(event.target.checked); setAcknowledged(false) }}>{t('transfers.deleteContent')}</Checkbox>
        {!!sharing.length && <Notice error>{t('transfers.sharedContentWarning', { count: sharing.length, name: sharing[0].name })}</Notice>}
        {deleteFiles && <Checkbox checked={acknowledged} onChange={(event) => setAcknowledged(event.target.checked)}>{t('transfers.confirmDeleteContent')}</Checkbox>}
      </div>}
      {error && <Notice error>{error}</Notice>}
      <footer className="modal-actions">
        <Button onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
        <Button htmlType="submit" type="primary" danger={command.danger}
          disabled={busy || !present.length || (deleteFiles && !acknowledged) || (field === 'tags' && !value.length)}>
          {busy ? t('transfers.submitting') : action === 'delete' && !deleteFiles ? t('transfers.removeTransferOnly') : t(command.name)}
        </Button>
      </footer>
    </form>
  </Modal>
}
