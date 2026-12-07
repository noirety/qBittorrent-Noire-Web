import { FileAddOutlined, LinkOutlined } from '@ant-design/icons'
import { Button, Checkbox, List, Tabs, Tag } from 'antd-mobile'
import { useId, useMemo, useRef, useState } from 'react'
import { apiAtLeast, isSessionExpired, read, readPreferences } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../../common/i18n/MessageError.js'
import { addContentLayouts, addStates } from '../../../common/transfers/addOptions.js'
import { buildAddEntries, submitAddBatch } from '../../../common/transfers/addTorrent.js'
import { findTorrent } from '../../../common/transfers/torrentIdentity.js'
import { useResource } from '../../../common/workspace/useResource.js'
import { MobileEmpty, MobileNotice } from '../../components/Feedback.jsx'
import { MobileChoice, MobileForm, MobileInput, MobileSubmitButton } from '../../components/Fields.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { OptionInput } from '../../components/OptionInput/OptionInput.jsx'
import { PathField } from '../../components/PathField/PathField.jsx'
import { useMobileScreen } from '../../navigation/MobileNavigation.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import Presets from '../../settings/Presets/Presets.jsx'
import styles from './MobileAdd.module.css'

const statusNames = { duplicate: 'transfers.alreadyExists', added: 'transfers.added', failed: 'common.failed', pending: 'transfers.acceptedAwaitingConfirmation', uncertain: 'transfers.connectionLostAwaitingConfirmation', running: 'transfers.submissionInProgress' }
const resultColors = { added: 'success', failed: 'danger', pending: 'warning', uncertain: 'warning', running: 'primary' }
const stopConditions = [['', 'transfers.serverDefault'], ['None', 'common.none'], ['MetadataReceived', 'transfers.metadataReceived'], ['FilesChecked', 'transfers.filesChecked']]
const pendingStates = ['pending', 'uncertain']

export default function MobileAdd({ close, initialLink = '' }) {
  const { t } = useTranslation()
  const { workspace, onExpired, locations } = useMobileWorkspace()
  const { downloadLocations, lastSavePath, setLastSavePath } = locations
  const [presets, openPresets, closePresets] = useMobileScreen('addPresets')
  const [resultsOpen, openResults, closeResults] = useMobileScreen('addResults')
  const [mode, setMode] = useState('link')
  const [links, setLinks] = useState(initialLink)
  const [files, setFiles] = useState([])
  const [results, setResults] = useState(new Map())
  const [submitted, setSubmitted] = useState([])
  const [options, setOptions] = useState(() => ({ skip_checking: 'false', savepath: typeof lastSavePath === 'string' ? lastSavePath : '' }))
  const chooseFiles = useRef(null)
  const form = useId()
  const preferences = useResource(readPreferences)
  const defaults = preferences.data
  const { busy, error, submit } = useMobileSubmit()
  const entries = useMemo(() => buildAddEntries(mode === 'link' ? links : '', mode === 'file' ? files : []), [mode, links, files])
  const waiting = entries.filter((item) => !['added', 'duplicate', ...pendingStates].includes(results.get(item.id)?.state))
  const hadPending = submitted.some((item) => pendingStates.includes(results.get(item.id)?.state))
  const showResults = Boolean(resultsOpen)
  const update = (key, value) => setOptions((old) => ({ ...old, [key]: value }))
  const bind = (key) => ({ value: options[key] ?? '', onChange: (value) => update(key, value), disabled: busy })
  const record = (id, result) => setResults((old) => new Map(old).set(id, result))

  function choice(key, values, serverDefault) {
    const defaultLabel = values.find(([value]) => value !== '' && value === String(serverDefault))?.[1]
    return {
      ...bind(key),
      options: values.map(([value, label]) => [value, value === '' && defaultLabel
        ? t('transfers.withServerDefault', { value: t(defaultLabel) }) : t(label)]),
      displayValue: !options[key] && defaultLabel ? t(defaultLabel) : undefined,
    }
  }

  function add() {
    if (!waiting.length) return
    void submit(async () => {
      setSubmitted(entries)
      setResults((old) => {
        const next = new Map(old)
        for (const item of waiting) next.delete(item.id)
        return next
      })
      openResults(true)
      await submitAddBatch(waiting, mode === 'file' ? { ...options, cookie: '' } : options, entries.length, (id, result) => {
        record(id, result)
        if (result.detail && isSessionExpired(result.detail)) onExpired()
        if (result.state === 'added' || result.state === 'pending') setLastSavePath(options.savepath.trim())
      })
      workspace.refresh()
    })
  }

  function checkResults() {
    void submit(async () => {
      const known = await read('torrents/info')
      for (const item of submitted) {
        const result = results.get(item.id)
        if (!pendingStates.includes(result?.state)) continue
        const confirmed = findTorrent(result.hashes, known)
        if (confirmed) record(item.id, { state: 'added', hashes: result.hashes, confirmed })
      }
      workspace.refresh()
    })
  }

  return <>
    <MobilePage title={t('transfers.addTorrent')} close={close} busy={busy} visible={!showResults}
      className={mode === 'file' ? `${styles.addPage} ${styles.filePage}` : styles.addPage} footer={<div className="mobile-inline">
      {submitted.length > 0 && <Button fill="outline" disabled={busy} onClick={() => openResults(true)}>{t('transfers.submissionResults')}</Button>}
      <MobileSubmitButton form={form} busy={busy} disabled={!waiting.length}>{t('transfers.submitCount', { count: waiting.length })}</MobileSubmitButton>
    </div>}>
      <Tabs className={styles.sourceTabs} activeKey={mode} onChange={(next) => { if (!busy) setMode(next) }}>
        <Tabs.Tab key="link" title={t('transfers.magnetUrl')} />
        <Tabs.Tab key="file" title={t('transfers.torrent')} />
      </Tabs>
      <MobileForm id={form} submit={add}>
        <div className={styles.sources}>
          <div className={styles.linkSource} aria-hidden={mode !== 'link'}>
            <MobileInput label={t('transfers.torrentLinks')} multiline rows={4} value={links} onChange={setLinks} disabled={busy}
              placeholder={t('transfers.oneLinkPerLine')} />
          </div>
          <div className={styles.fileSource} aria-hidden={mode !== 'file'}>
            <input type="file" ref={chooseFiles} accept=".torrent,application/x-bittorrent" multiple hidden onChange={(event) => {
              setFiles((old) => [...old, ...Array.from(event.target.files)])
              event.target.value = ''
            }} />
            <Button block className={styles.chooseFileButton} disabled={busy} fill="outline" onClick={() => chooseFiles.current?.click()}>
              <FileAddOutlined aria-hidden="true" /> {t('transfers.chooseTorrentFiles')}
            </Button>
            <div className={styles.fileSummary} data-empty={!files.length}>
              <span role="status">{t('transfers.selectedFileCount', { count: files.length })}</span>
              <Button size="small" fill="none" color="primary" disabled={busy || !files.length} onClick={() => setFiles([])}>
                {t('common.clearAll')}
              </Button>
            </div>
          </div>
        </div>
        {preferences.error && <MobileNotice error={preferences.error} retry={preferences.reload} />}
        <PathField label={t('transfers.savePath')} value={options.savepath} change={(value) => update('savepath', value)}
          paths={downloadLocations} defaultPath={defaults?.save_path ?? ''} onSelect={setLastSavePath}
          openPresets={() => openPresets(true)} disabled={busy} />
        <div className={styles.options}>
          <OptionInput label={t('transfers.category')} {...bind('category')} placeholder={t('transfers.uncategorized')} dropdownLabel={t('transfers.chooseACategory')}
            options={[{ value: '', label: t('transfers.uncategorized'), muted: true }, ...workspace.categories.map((name) => ({ value: name }))]} />
          <MobileChoice label={t('transfers.contentLayout')} {...choice('contentLayout', addContentLayouts, defaults?.torrent_content_layout)} />
          <MobileChoice label={t('transfers.initialState')} {...choice('paused', addStates, defaults?.start_paused_enabled)} />
          <MobileChoice label={t('transfers.stopCondition')} {...choice('stopCondition', stopConditions, defaults?.torrent_stop_condition)} />
          <MobileInput label={t('transfers.downloadLimitKibS')} type="number" min={0} max={2097151} {...bind('dlLimit')} />
          <MobileInput label={t('transfers.uploadLimitKibS')} type="number" min={0} max={2097151} {...bind('upLimit')} />
        </div>
        <div>
          <div className={styles.flags}>{[
            ['skip_checking', 'transfers.skipHashCheck'], ['addToTopOfQueue', 'transfers.addToTopOfQueue', defaults?.add_to_top_of_queue],
            ['sequentialDownload', 'transfers.sequentialDownload'], ['firstLastPiecePrio', 'transfers.downloadFirstAndLastPiecesFirst'],
          ].map(([key, label, defaultValue]) => <Checkbox key={key} disabled={busy}
            checked={(options[key] ?? String(defaultValue)) === 'true'} onChange={(checked) => update(key, String(checked))}>{t(label)}</Checkbox>)}</div>
          {mode === 'link' && !apiAtLeast('2.11.3', workspace.apiVersion) && <div className={styles.legacyCookie}>
            <MobileInput label={t('transfers.cookieForFetchingTheTorrent')} type="password" autoComplete="off" {...bind('cookie')} />
          </div>}
        </div>
      </MobileForm>
    </MobilePage>
    {showResults && <MobilePage title={t('transfers.submissionResults')} close={closeResults} busy={busy} footer={hadPending &&
      <Button block fill="outline" disabled={busy} onClick={checkResults}>{t('transfers.checkTransfers')}</Button>}>
      <div className={styles.results}>
        {error && <MobileNotice error={error} />}
        {submitted.length > 0 ? <List>
          {submitted.map((item, index) => {
            const result = results.get(item.id)
            const Icon = item.file ? FileAddOutlined : LinkOutlined
            return <List.Item key={index} prefix={<Icon aria-hidden="true" />} description={<>
              <Tag color={resultColors[result?.state]}>{t(result ? statusNames[result.state] : busy ? 'transfers.waitingToSubmit' : 'transfers.notSubmitted')}</Tag>
              {result?.detail && <> {errorText(result.detail, t)}</>}
            </>}>
              {result?.confirmed?.name ?? item.label}
            </List.Item>
          })}
        </List> : <MobileEmpty>{t('transfers.noSubmissionResultsYet')}</MobileEmpty>}
        {hadPending && <MobileNotice>{t('transfers.verifyAddedTorrentHint')}</MobileNotice>}
      </div>
    </MobilePage>}
    {presets && <Presets close={closePresets} />}
  </>
}
