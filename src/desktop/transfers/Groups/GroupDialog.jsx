import { MessageError } from '../../../common/i18n/MessageError.js'
import Button from 'antd/es/button'
import Checkbox from 'antd/es/checkbox'
import Input from 'antd/es/input'
import Select from 'antd/es/select'
import { useState } from 'react'
import { post, setTorrentCategory } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { currentTargets, torrentHashesParam } from '../../../common/transfers/transferActions.js'
import { useSubmit } from '../../../common/workspace/useSubmit.js'
import { Notice } from '../../components/Feedback.jsx'
import { Field } from '../../components/Field.jsx'
import { nameOptions } from '../../components/formOptions.js'
import { Modal } from '../../components/Modal.jsx'

export default function GroupDialog({ type, initialName, targets, workspace, onClose, onChanged }) {
  const { t } = useTranslation()
  const { snapshot, categories } = workspace
  const isCategory = type === 'category'
  const [selected, setSelected] = useState(initialName || '')
  const [name, setName] = useState('')
  const [path, setPath] = useState(snapshot.categories[initialName]?.savePath ?? '')
  const [downloadPath, setDownloadPath] = useState(snapshot.categories[initialName]?.downloadPath ?? '')
  const [downloadPathEnabled, setDownloadPathEnabled] = useState(Boolean(snapshot.categories[initialName]?.downloadPathEnabled))
  const [createdCategory, setCreatedCategory] = useState('')
  const { busy, error, submit } = useSubmit()
  const present = targets && currentTargets(targets, snapshot.torrents)

  function choose(value) {
    setSelected(value)
    setPath(snapshot.categories[value]?.savePath ?? '')
    setDownloadPath(snapshot.categories[value]?.downloadPath ?? '')
    setDownloadPathEnabled(Boolean(snapshot.categories[value]?.downloadPathEnabled))
  }
  function commit(event) {
    event.preventDefault()
    if (present?.length === 0) return
    void submit(async () => {
      const groupName = selected || name.trim()
      if (isCategory) {
        if (!selected && /[\r\n]/.test(name)) throw new MessageError('errors.invalidCategoryName')
        if (!createdCategory) {
          await post('torrents/' + (selected ? 'editCategory' : 'createCategory'),
            { category: groupName, savePath: path.trim(), downloadPath: downloadPath.trim(), downloadPathEnabled })
          if (present) setCreatedCategory(groupName)
        }
      } else {
        await post('torrents/createTags', { tags: groupName })
      }
      if (present) {
        const hashes = torrentHashesParam(present)
        try {
          if (isCategory) await setTorrentCategory(groupName, hashes)
          else await post('torrents/addTags', { tags: groupName, hashes })
        } catch (failure) {
          onChanged()
          throw failure
        }
      }
      onChanged(t('common.saved'))
      onClose()
    })
  }
  return <Modal title={isCategory ? t(targets ? 'transfers.newCategory' : 'transfers.manageCategories') : t('transfers.newTag')} onClose={onClose} busy={busy}>
    <form onSubmit={commit} className="form-gap">
      {isCategory && !targets && <Field label={t('transfers.category')}><Select value={selected} onChange={choose}
        options={[{ value: '', label: t('transfers.newCategory') }, ...nameOptions(categories)]} /></Field>}
      {!selected && <Field label={t('common.name')} hint={isCategory && workspace.usesSubcategories ? t('transfers.subcategoryHint') : undefined}>
        <Input required disabled={busy || Boolean(createdCategory)} value={name} onChange={(event) => setName(event.target.value)} />
      </Field>}
      {isCategory && <>
        <Field label={t('transfers.savePath')}><Input disabled={busy || Boolean(createdCategory)} value={path} placeholder={t('settings.useTheServerDefault')} onChange={(event) => setPath(event.target.value)} /></Field>
        <Checkbox disabled={busy || Boolean(createdCategory)} checked={downloadPathEnabled} onChange={(event) => setDownloadPathEnabled(event.target.checked)}>{t('transfers.separateIncompletePath')}</Checkbox>
        {downloadPathEnabled && <Field label={t('transfers.incompletePath')}><Input disabled={busy || Boolean(createdCategory)} value={downloadPath} onChange={(event) => setDownloadPath(event.target.value)} /></Field>}
      </>}
      {error && <Notice error>{error}</Notice>}
      <footer className="modal-actions">
        <Button disabled={busy} onClick={onClose}>{t('common.cancel')}</Button>
        <Button htmlType="submit" type="primary" disabled={busy || present?.length === 0 || (!selected && !name.trim())}>{t('common.save')}</Button>
      </footer>
    </form>
  </Modal>
}
