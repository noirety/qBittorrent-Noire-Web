import { DownOutlined } from '@ant-design/icons'
import AutoComplete from 'antd/es/auto-complete'
import Button from 'antd/es/button'
import Input from 'antd/es/input'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { feedEditorTitles, submitFeedEdit } from '../../common/rss/feedEditor.js'
import { useSubmit } from '../../common/workspace/useSubmit.js'
import { Notice } from '../components/Feedback.jsx'
import { Field } from '../components/Field.jsx'
import { nameOptions } from '../components/formOptions.js'
import { Modal } from '../components/Modal.jsx'

export default function FeedDialog({ item, kind, folders, onClose, onChanged }) {
  const { t } = useTranslation()
  const [value, setValue] = useState(kind === 'move' ? item.path : kind === 'url' ? item.node.url : '')
  const [path, setPath] = useState(kind === 'folder' && item?.folder ? item.path + '\\' : '')
  const { busy, error, submit } = useSubmit()
  const group = path.trim()
  const groupOptions = [
    { value: '', label: t('rss.root') },
    ...nameOptions(folders),
    ...(group && !folders.includes(group) ? [{ value: group, label: t('rss.createGroupName', { name: group }) }] : []),
  ]
  return <Modal title={t(feedEditorTitles[kind])} onClose={onClose} busy={busy}>
    <form className="form-gap" onSubmit={(event) => {
      event.preventDefault()
      void submit(async () => {
        const next = await submitFeedEdit(kind, { item, value, path, folders, onChanged })
        onChanged(next)
        onClose()
      })
    }}>
      {(kind === 'feed' || kind === 'url') && <Field label={t('rss.feedUrl')}><Input autoFocus required type="url" value={value} onChange={(event) => setValue(event.target.value)} /></Field>}
      {kind === 'feed' && <Field label={t('rss.feedGroupOptional')} hint={t('rss.feedGroupHint')}>
        <AutoComplete value={path} onChange={setPath} options={groupOptions} allowClear disabled={busy} placeholder={t('rss.root')}
          suffix={<DownOutlined aria-hidden="true" />} showSearch={{ filterOption: (search, option) =>
            option.value.toLowerCase().includes(search.trim().toLowerCase()) }} />
      </Field>}
      {kind === 'folder' && <Field label={t('rss.folderPath')} hint={t('rss.folderPathHint')}>
        <Input required autoFocus value={path} onChange={(event) => setPath(event.target.value)} />
      </Field>}
      {kind === 'move' && <Field label={t('rss.newFullPath')}><Input required autoFocus value={value} onChange={(event) => setValue(event.target.value)} /></Field>}
      {kind === 'remove' && <p>{t(item.folder ? 'rss.confirmDeleteGroup' : 'rss.confirmDeleteFeed', { name: item.path })}</p>}
      {error && <Notice error>{error}</Notice>}
      <footer className="modal-actions">
        <Button onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
        <Button htmlType="submit" type="primary" danger={kind === 'remove'} disabled={busy}>{busy ? t('transfers.submitting') : t('common.confirm')}</Button>
      </footer>
    </form>
  </Modal>
}
