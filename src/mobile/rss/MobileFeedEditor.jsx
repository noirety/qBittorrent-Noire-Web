import { DownOutlined } from '@ant-design/icons'
import { Button, Picker } from 'antd-mobile'
import { useId, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { feedEditorTitles, submitFeedEdit } from '../../common/rss/feedEditor.js'
import { MobileField, MobileForm, MobileInput, MobileSubmitButton } from '../components/Fields.jsx'
import { MobilePage } from '../components/MobilePage/MobilePage.jsx'
import { useMobileSubmit } from '../navigation/MobileWorkspace.jsx'

export default function MobileFeedEditor({ item, kind, folders, onChanged, close }) {
  const { t } = useTranslation()
  const [value, setValue] = useState(kind === 'move' ? item.path : kind === 'url' ? item.node.url : '')
  const [path, setPath] = useState(() => {
    if (item?.folder && kind === 'feed') return item.path
    if (item?.folder && kind === 'folder') return item.path + '\\'
    return ''
  })
  const { busy, error, submit } = useMobileSubmit()
  const form = useId()
  const removing = kind === 'remove'
  const disabled = kind === 'folder' ? !path.trim() : !removing && !value.trim()

  function save() {
    if (disabled) return
    void submit(async () => {
      const next = await submitFeedEdit(kind, { item, value, path, folders, onChanged })
      onChanged(next)
      close()
    })
  }

  return <MobilePage title={t(feedEditorTitles[kind])} busy={busy} close={close}
    footer={<MobileSubmitButton form={form} busy={busy} color={removing ? 'danger' : 'primary'} disabled={disabled}>
      {t(removing ? 'common.delete' : 'common.confirm')}
    </MobileSubmitButton>}>
    <MobileForm id={form} submit={save} error={error}>
      {(kind === 'feed' || kind === 'url') && <MobileInput label={t('rss.feedUrl')} type="url" autoCapitalize="none"
        autoCorrect="off" value={value} onChange={setValue} disabled={busy} />}
      {kind === 'feed' && <MobileField label={t('rss.feedGroupOptional')}
        hint={t('rss.feedGroupHint')}>
        <MobileInput hideLabel label={t('rss.feedGroupOptional')} placeholder={t('rss.root')} value={path} onChange={setPath}
          autoCapitalize="none" disabled={busy} />
        {folders.length > 0 && <Picker title={t('rss.feedGroupOptional')}
          value={folders.includes(path) ? [path] : ['']} columns={[[{ label: t('rss.root'), value: '' },
            ...folders.map((name) => ({ label: name, value: name }))]]} onConfirm={([name]) => setPath(name)}>
          {(_, picker) => <Button size="small" fill="outline" onClick={picker.open} disabled={busy}>
            {t('rss.chooseExistingGroup')} <DownOutlined aria-hidden="true" />
          </Button>}
        </Picker>}
      </MobileField>}
      {kind === 'folder' && <MobileInput label={t('rss.folderPath')} hint={t('rss.folderPathHint')}
        value={path} onChange={setPath} disabled={busy} />}
      {kind === 'move' && <MobileInput label={t('rss.newFullPath')} value={value} onChange={setValue} disabled={busy} />}
      {removing && <p>{t(item.folder ? 'rss.confirmDeleteGroup' : 'rss.confirmDeleteFeed', { name: item.path })}</p>}
    </MobileForm>
  </MobilePage>
}
