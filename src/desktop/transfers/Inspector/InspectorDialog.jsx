import Button from 'antd/es/button'
import Input from 'antd/es/input'
import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useSubmit } from '../../../common/workspace/useSubmit.js'
import { Notice } from '../../components/Feedback.jsx'
import { Field } from '../../components/Field.jsx'
import { Modal } from '../../components/Modal.jsx'

export default function InspectorDialog({ dialog, onClose, onDone }) {
  const { t } = useTranslation()
  const { submit, busy, error } = useSubmit()
  const [value, setValue] = useState(dialog.value ?? '')
  return <Modal title={dialog.title} onClose={onClose} busy={busy}>
    <form onSubmit={(event) => {
      event.preventDefault()
      void submit(async () => { await dialog.write(value.trim()); onDone(); onClose() })
    }}>
      {dialog.description && <p>{dialog.description}</p>}
      {dialog.field && <Field label={dialog.field}>
        {dialog.multiline
          ? <Input.TextArea rows={5} required autoFocus value={value} onChange={(event) => setValue(event.target.value)} />
          : <Input required autoFocus value={value} onChange={(event) => setValue(event.target.value)} />}
      </Field>}
      {error && <Notice error>{error}</Notice>}
      <footer className="modal-actions">
        <Button onClick={onClose} disabled={busy}>{t('common.cancel')}</Button>
        <Button type="primary" danger={dialog.danger} htmlType="submit" disabled={busy || (dialog.field && !value.trim())}>
          {busy ? t('transfers.submitting') : t('common.confirm')}
        </Button>
      </footer>
    </form>
  </Modal>
}
