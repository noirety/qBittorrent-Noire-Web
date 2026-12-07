import { DownOutlined, FileAddOutlined, LinkOutlined } from '@ant-design/icons'
import AutoComplete from 'antd/es/auto-complete'
import Button from 'antd/es/button'
import Checkbox from 'antd/es/checkbox'
import Input from 'antd/es/input'
import Select from 'antd/es/select'
import Tag from 'antd/es/tag'
import Upload from 'antd/es/upload'
import { useMemo, useState } from 'react'
import { apiAtLeast, read, readPreferences } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../../common/i18n/MessageError.js'
import { addContentLayouts, addStates } from '../../../common/transfers/addOptions.js'
import { buildAddEntries, submitAddBatch } from '../../../common/transfers/addTorrent.js'
import { findTorrent } from '../../../common/transfers/torrentIdentity.js'
import { useResource } from '../../../common/workspace/useResource.js'
import { useSubmit } from '../../../common/workspace/useSubmit.js'
import { Notice } from '../../components/Feedback.jsx'
import { Field } from '../../components/Field.jsx'
import { choiceOptions, nameOptions } from '../../components/formOptions.js'
import { Modal } from '../../components/Modal.jsx'
import './AddDialog.css'

const statusNames = { duplicate: 'transfers.alreadyExists', added: 'transfers.added', failed: 'common.failed', pending: 'transfers.acceptedAwaitingConfirmation', uncertain: 'transfers.connectionLostAwaitingConfirmation', running: 'transfers.submissionInProgress' }
const resultColors = { added: 'success', failed: 'error', pending: 'warning', uncertain: 'warning', running: 'processing' }
const managementModes = [['', 'transfers.serverDefault'], ['true', 'transfers.automatic'], ['false', 'transfers.manual']]
const stopConditions = [['', 'transfers.serverDefault'], ['None', 'common.none'], ['MetadataReceived', 'transfers.metadataReceived'], ['FilesChecked', 'transfers.filesChecked']]
const configurePathsOption = 0

export default function AddDialog({ mode, initialLink, apiVersion, categories, downloadLocations, lastSavePath, onRememberPath,
  open, onEditLocations, onClose, onChanged }) {
  const { t } = useTranslation()
  const [links, setLinks] = useState(initialLink ?? '')
  const [files, setFiles] = useState([])
  const [entriesStatus, setEntriesStatus] = useState(new Map())
  const [options, setOptions] = useState(() => ({ skip_checking: 'false', savepath: typeof lastSavePath === 'string' ? lastSavePath : '' }))
  const { data: preferences } = useResource(readPreferences)
  const { busy, error, submit } = useSubmit()
  const entries = useMemo(() => buildAddEntries(links, files), [links, files])
  const hadPending = entries.some((item) => ['pending', 'uncertain'].includes(entriesStatus.get(item.id)?.state))
  const waiting = entries.filter((item) => !['added', 'duplicate', 'pending', 'uncertain'].includes(entriesStatus.get(item.id)?.state))
  const change = (key, value) => setOptions((previous) => ({ ...previous, [key]: value }))
  const bind = (key) => ({ value: options[key] ?? '', onChange: (event) => change(key, event.target.value) })
  const choose = (key) => ({ value: options[key] ?? '', onChange: (value) => change(key, value) })
  const record = (id, result) => setEntriesStatus((old) => new Map(old).set(id, result))
  const defaultPaused = preferences?.start_paused_enabled
  const defaultSavePath = preferences?.save_path
  const addToQueueTop = (options.addToTopOfQueue ?? String(preferences?.add_to_top_of_queue)) === 'true'
  const pathOptions = [
    ...(defaultSavePath ? [{ value: '', label: <span className="add-path-default">{defaultSavePath}</span> }] : []),
    ...downloadLocations.map((path) => ({ value: path, title: path })),
    { value: configurePathsOption, label: <span className="add-path-manage">{t('settings.manageDownloadLocationPresets')}</span> },
  ]

  function selectPath(path) {
    if (path === configurePathsOption) {
      onEditLocations()
      return
    }
    onRememberPath(path)
  }

  function withDefault(choices, value) {
    const defaultLabel = choices.find(([key]) => key !== '' && key === String(value))?.[1]
    return {
      options: choiceOptions(choices, (label) => label === 'transfers.serverDefault' && defaultLabel
        ? t('transfers.withServerDefault', { value: t(defaultLabel) }) : t(label)),
      labelRender: ({ value, label }) => value === '' && defaultLabel ? t(defaultLabel) : label,
      popupMatchSelectWidth: false,
    }
  }

  function add(event) {
    event.preventDefault()
    void submit(async () => {
      await submitAddBatch(waiting, options, entries.length, (id, result) => {
        record(id, result)
        if (result.state === 'added' || result.state === 'pending') onRememberPath(options.savepath.trim())
      })
      onChanged()
    })
  }

  function checkResults() {
    void submit(async () => {
      const known = await read('torrents/info')
      for (const item of entries) {
        const result = entriesStatus.get(item.id)
        if (!['pending', 'uncertain'].includes(result?.state)) continue
        const match = findTorrent(result.hashes, known)
        if (match) record(item.id, { state: 'added', hashes: result.hashes, confirmed: match })
      }
      onChanged()
    })
  }

  if (!open) return null
  return <Modal title={mode === 'file' ? t('transfers.addTorrentFiles') : t('transfers.addTorrentLinks')} onClose={onClose} busy={busy} large>
    <form className="add-form" onSubmit={add}>
      <div className="add-form-body">
        <div className="add-sources">
          {mode === 'file'
            ? <Upload.Dragger accept=".torrent,application/x-bittorrent" multiple disabled={busy} showUploadList={false}
              beforeUpload={(file) => { setFiles((previous) => [...previous, file]); return Upload.LIST_IGNORE }}>
              <span className="add-upload-label"><FileAddOutlined aria-hidden="true" />{t('transfers.dropOrSelectTorrentFiles')}</span>
            </Upload.Dragger>
            : <Field label={t('transfers.torrentLinks')}>
              <Input.TextArea autoSize={{ minRows: 3, maxRows: 4 }} value={links} disabled={busy} autoFocus
                placeholder={t('transfers.oneLinkPerLine')} onChange={(event) => setLinks(event.target.value)} />
            </Field>}
        </div>
        {!!entries.length && <ul className="add-results">
          {entries.map((item, index) => {
            const result = entriesStatus.get(item.id)
            return <li key={index}>
              {item.file ? <FileAddOutlined aria-hidden="true" /> : <LinkOutlined aria-hidden="true" />}
              <span title={result?.confirmed?.name ?? item.label}>{result?.confirmed?.name ?? item.label}</span>
              {result && <Tag className={'result-' + result.state} color={resultColors[result.state]} title={errorText(result.detail, t)}>
                {t(statusNames[result.state])}{result.detail ? ' · ' + errorText(result.detail, t) : ''}
              </Tag>}
              {item.file && !busy && !result && <Button type="text" size="small" onClick={() => setFiles(files.filter((file) => file !== item.file))}>{t('common.remove')}</Button>}
            </li>
          })}
        </ul>}
        <div className="add-fields">
          <Field label={t('transfers.savePath')} hint={t('transfers.serverPathHint')} wide>
            <AutoComplete disabled={busy} placeholder={defaultSavePath}
              title={options.savepath || defaultSavePath} value={options.savepath} options={pathOptions}
              suffix={<DownOutlined aria-hidden="true" />}
              showAction={['focus', 'click']} showSearch={{ filterOption: false }}
              onChange={(value) => { if (value !== configurePathsOption) change('savepath', value ?? '') }}
              onSelect={selectPath} />
          </Field>
          <Field label={t('transfers.category')}><AutoComplete {...choose('category')} placeholder={t('transfers.uncategorized')} disabled={busy}
            suffix={<DownOutlined aria-hidden="true" />}
            showAction={['focus', 'click']} showSearch={{ filterOption: false }}
            options={[{ value: '', label: t('transfers.uncategorized') }, ...nameOptions(categories)]} /></Field>
          <Field label={t('common.rename')}><Input {...bind('rename')} disabled={entries.length > 1} /></Field>
          <Field label={t('transfers.contentLayout')}><Select {...choose('contentLayout')}
            {...withDefault(addContentLayouts, preferences?.torrent_content_layout)} /></Field>
          <Field label={t('transfers.automaticTorrentManagement')}><Select {...choose('autoTMM')}
            {...withDefault(managementModes, preferences?.auto_tmm_enabled)} /></Field>
          <Field label={t('transfers.initialState')}><Select {...choose('paused')}
            {...withDefault(addStates, defaultPaused)} /></Field>
          <Field label={t('transfers.stopCondition')}><Select {...choose('stopCondition')}
            {...withDefault(stopConditions, preferences?.torrent_stop_condition)} /></Field>
          <Field label={t('transfers.downloadLimitKibS')}><Input type="number" min="0" max="2097151" {...bind('dlLimit')} /></Field>
          <Field label={t('transfers.uploadLimitKibS')}><Input type="number" min="0" max="2097151" {...bind('upLimit')} /></Field>
          {mode !== 'file' && !apiAtLeast('2.11.3', apiVersion) && <Field label={t('transfers.cookieForFetchingTheTorrent')} wide>
            <Input.Password autoComplete="off" {...bind('cookie')} />
          </Field>}
        </div>
        <div className="add-flags">
          <Checkbox checked={options.skip_checking === 'true'} onChange={(event) => change('skip_checking', String(event.target.checked))}>{t('transfers.skipHashCheck')}</Checkbox>
          <Checkbox checked={addToQueueTop} onChange={(event) => change('addToTopOfQueue', String(event.target.checked))}>{t('transfers.addToTopOfQueue')}</Checkbox>
          <Checkbox checked={options.sequentialDownload === 'true'} onChange={(event) => change('sequentialDownload', String(event.target.checked))}>{t('transfers.sequentialDownload')}</Checkbox>
          <Checkbox checked={options.firstLastPiecePrio === 'true'} onChange={(event) => change('firstLastPiecePrio', String(event.target.checked))}>{t('transfers.downloadFirstAndLastPiecesFirst')}</Checkbox>
        </div>
      </div>
      {(error || hadPending) && <div className="add-feedback">
        {error && <Notice error>{error}</Notice>}
        {hadPending && <Notice>{t('transfers.verifyAddedTorrentHint')}</Notice>}
      </div>}
      <footer className="modal-actions">
        <Button disabled={busy} onClick={onClose}>{t('common.close')}</Button>
        {hadPending && <Button disabled={busy} onClick={checkResults}>{t('transfers.checkTransfers')}</Button>}
        <Button type="primary" htmlType="submit" disabled={!waiting.length || busy}>{busy ? t('transfers.submitting') : t('transfers.submitCount', { count: waiting.length })}</Button>
      </footer>
    </form>
  </Modal>
}
