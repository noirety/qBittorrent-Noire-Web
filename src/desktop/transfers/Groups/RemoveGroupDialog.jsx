import Button from 'antd/es/button'
import Flex from 'antd/es/flex'
import Select from 'antd/es/select'
import { useState } from 'react'
import { post } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { useSubmit } from '../../../common/workspace/useSubmit.js'
import { Notice } from '../../components/Feedback.jsx'
import { Field } from '../../components/Field.jsx'
import { nameOptions } from '../../components/formOptions.js'
import { Modal } from '../../components/Modal.jsx'

export default function RemoveGroupDialog({ group, names, usesSubcategories, onClose, onRemoved }) {
  const { t } = useTranslation()
  const { busy, error, submit } = useSubmit()
  const isCategory = group.key === 'category'
  const [selected, setSelected] = useState()
  const name = group.value ?? selected
  const hasSubcategories = isCategory && usesSubcategories && names.some((item) => item.startsWith(name + '/'))
  return <Modal title={t(group.value ? 'transfers.confirmRemoval' : isCategory ? 'transfers.deleteCategory' : 'transfers.deleteTag')} onClose={onClose} busy={busy}>
    <Flex vertical gap={4}>
      {!group.value && <Field label={t(isCategory ? 'transfers.category' : 'transfers.tag')}><Select showSearch disabled={busy}
        value={selected} onChange={setSelected} options={nameOptions(names)} /></Field>}
      {name && <span>{t(isCategory ? 'transfers.confirmRemoveCategory' : 'transfers.confirmRemoveTag', { name })}</span>}
      {hasSubcategories && <span>{t('transfers.removeSubcategoriesWarning')}</span>}
    </Flex>
    {error && <Notice error>{error}</Notice>}
    <footer className="modal-actions">
      <Button disabled={busy} onClick={onClose}>{t('common.cancel')}</Button>
      <Button type="primary" danger loading={busy} disabled={!name} onClick={() => void submit(async () => {
        await post(isCategory ? 'torrents/removeCategories' : 'torrents/deleteTags', isCategory ? { categories: name } : { tags: name })
        onRemoved(group.key, name)
        onClose()
      })}>{t('transfers.confirmRemoval')}</Button>
    </footer>
  </Modal>
}
