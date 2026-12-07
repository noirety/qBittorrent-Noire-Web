import { Checkbox, Selector, Toast } from 'antd-mobile'
import { useId, useState } from 'react'
import { setTorrentCategory } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { commands, runTorrentCommand, sharedContent, torrentHashesParam } from '../../../common/transfers/transferActions.js'
import { nameOrder, splitTags } from '../../../common/transfers/transferList.js'
import { MobileNotice } from '../../components/Feedback.jsx'
import { MobileChoice, MobileForm, MobileInput, MobileSubmitButton } from '../../components/Fields.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { PathField } from '../../components/PathField/PathField.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'

const fields = { location: 'transfers.destinationPath', name: 'transfers.torrentName', tags: 'transfers.tag', limit: 'transfers.limitInput' }

export default function MobileOperations({ operation: { key, ids }, close }) {
  const { t } = useTranslation()
  const { workspace, locations: { downloadLocations } } = useMobileWorkspace()
  const targets = ids.map((hash) => workspace.snapshot.torrents[hash]).filter(Boolean)
  const first = targets[0]
  const command = commands[key] ?? { name: 'transfers.setCategory', field: 'category' }
  const { field, danger } = command
  const [value, setValue] = useState(() => field === 'name' ? first?.name ?? ''
    : field === 'location' ? first?.save_path ?? '' : field === 'category' ? first?.category ?? '' : field === 'limit' ? '0' : [])
  const [share, setShare] = useState({ ratioLimit: '-2', seedingTimeLimit: '-2', inactiveSeedingTimeLimit: '-2' })
  const [deleteFiles, setDeleteFiles] = useState(false)
  const [acknowledged, setAcknowledged] = useState(false)
  const { busy, error, submit } = useMobileSubmit()
  const form = useId()
  const tagOptions = key === 'removeTags'
    ? [...new Set(targets.flatMap((row) => splitTags(row.tags)))].sort(nameOrder.compare) : workspace.tagNames
  const sharing = key === 'delete' ? sharedContent(workspace.rows, targets) : []
  const confirmFileDeletion = deleteFiles && ids.length > 1
  const showTargetCount = !field || ids.length !== 1 || targets.length !== 1
  const blocked = !targets.length || (confirmFileDeletion && !acknowledged) || (fields[field] && !value.length)
    || (field === 'share' && Object.values(share).some((limit) => limit === ''))

  function confirm() {
    if (blocked) return
    void submit(async () => {
      if (field === 'category') await setTorrentCategory(value, torrentHashesParam(targets))
      else await runTorrentCommand(key, targets, { value, share, deleteFiles })
      workspace.refresh()
      Toast.show(t('transfers.actionSubmitted', { action: t(command.name), count: targets.length }))
      close()
    })
  }

  return <MobilePage title={t(command.name)} close={close} busy={busy}
    footer={<MobileSubmitButton form={form} busy={busy} color={danger ? 'danger' : 'primary'} disabled={blocked}>
      {t(key === 'delete' && !deleteFiles ? 'transfers.removeTransferOnly' : command.name)}
    </MobileSubmitButton>}>
    <MobileForm id={form} submit={confirm} error={error}>
      {showTargetCount && <p className="muted">{t(targets.length === ids.length ? 'transfers.targetCount' : 'transfers.targetCountWithMissing',
        { count: ids.length, missing: ids.length - targets.length })}</p>}
      {targets.length > 0 && <ul className="mobile-target-list">{targets.map((row) => <li key={row.hash}>{row.name}</li>)}</ul>}
      {field === 'category' && <MobileChoice label={t('transfers.category')} value={value} onChange={setValue} disabled={busy}
        options={[[ '', t('transfers.uncategorized') ], ...workspace.categories.map((name) => [name, name])]} />}
      {field === 'tags' && <Selector multiple columns={2} value={value} onChange={setValue} disabled={busy}
        options={tagOptions.map((tag) => ({ value: tag, label: tag }))} />}
      {field === 'location' && <PathField label={t(fields[field])} value={value} change={setValue} paths={downloadLocations} disabled={busy} />}
      {['name', 'limit'].includes(field) && <MobileInput label={t(fields[field])} value={value} onChange={setValue}
        disabled={busy} type={field === 'limit' ? 'number' : 'text'} min={field === 'limit' ? 0 : undefined}
        max={field === 'limit' ? 2097151 : undefined} />}
      {field === 'share' && Object.entries({
        ratioLimit: 'transfers.shareRatioLimit', seedingTimeLimit: 'transfers.seedingTimeLimitMin', inactiveSeedingTimeLimit: 'transfers.inactiveSeedingLimitMin',
      }).map(([key, label]) => <MobileInput key={key} label={t(label)} hint={t('transfers.shareLimitSentinels')}
        type="number" min={-2} step={key === 'ratioLimit' ? 'any' : 1} value={share[key]} disabled={busy}
        onChange={(value) => setShare((old) => ({ ...old, [key]: value }))} />)}
      {key === 'delete' && <>
        <Checkbox checked={deleteFiles} disabled={busy} onChange={(checked) => { setDeleteFiles(checked); setAcknowledged(false) }}>
          {t('transfers.deleteContent')}
        </Checkbox>
        {sharing.length > 0 && <MobileNotice error={t('transfers.sharedContentWarning', { count: sharing.length, name: sharing[0].name })} />}
        {confirmFileDeletion && <Checkbox checked={acknowledged} disabled={busy} onChange={setAcknowledged}>{t('transfers.confirmDeleteContent')}</Checkbox>}
      </>}
    </MobileForm>
  </MobilePage>
}
