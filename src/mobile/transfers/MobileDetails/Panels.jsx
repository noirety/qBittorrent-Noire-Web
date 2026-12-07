import { MessageError } from '../../../common/i18n/MessageError.js'
import { CopyOutlined, FileOutlined, FolderOutlined, PlusOutlined } from '@ant-design/icons'
import { Button, InfiniteScroll, List, Tag } from 'antd-mobile'
import { useId, useMemo, useState } from 'react'
import { editTorrentTracker, post, redact } from '../../../common/api/client.js'
import { copyText } from '../../../common/browser/files.js'
import { date, duration, formatBytes, formatCount, formatSpeed, percent, ratio } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { fileTree } from '../../../common/transfers/fileTree.js'
import { commands } from '../../../common/transfers/transferActions.js'
import { MobileEmpty, MobileNotice, MobileResource } from '../../components/Feedback.jsx'
import { MobileChoice, MobileForm, MobileInput, MobileSubmitButton } from '../../components/Fields.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { useMobileScreen } from '../../navigation/MobileNavigation.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'

const priorities = [['0', 'transfers.doNotDownload'], ['1', 'transfers.normal'], ['6', 'transfers.high'], ['7', 'transfers.maximum']]
const trackerStatuses = [
  ['transfers.disabled', 'default'], ['transfers.notContacted', 'default'], ['transfers.working', 'success'], ['transfers.updating', 'primary'], ['transfers.announceFailed', 'danger'],
  ['transfers.trackerError', 'danger'], ['transfers.unreachable', 'danger'],
]
const batchSize = 50

function DataGroup({ titleKey, pairs }) {
  const { t } = useTranslation()
  return <section className="mobile-card"><h3 className="mobile-title">{t(titleKey)}</h3>
    <dl className="mobile-kv">{pairs.map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd>{value}</dd></div>)}</dl>
  </section>
}

function Editor({ editing, close, onSaved }) {
  const { t } = useTranslation()
  const { busy, error, submit } = useMobileSubmit()
  const [value, setValue] = useState(editing.value ?? '')
  const form = useId()
  return <MobilePage title={t(editing.title)} close={close} busy={busy}
    footer={<MobileSubmitButton form={form} busy={busy} color={editing.danger ? 'danger' : 'primary'}
      disabled={Boolean(editing.label && !value.trim())}>{t(editing.danger ? 'common.confirm' : 'common.save')}</MobileSubmitButton>}>
    <MobileForm id={form} error={error} submit={() => void submit(async () => {
      await editing.write(value.trim())
      onSaved()
      close()
    })}>
      {editing.description && <p>{editing.description}</p>}
      {editing.label && <MobileInput label={t(editing.label)} value={value} onChange={setValue} multiline={editing.multiline} rows={4} disabled={busy} />}
    </MobileForm>
  </MobilePage>
}

function useEditor(resource) {
  const [screen, open, close] = useMobileScreen('detailEditor')
  const [editing, setEditing] = useState(null)
  const { workspace } = useMobileWorkspace()
  return {
    edit: (next) => { setEditing(next); open(true) },
    editor: screen && editing ? <Editor editing={editing} close={close} onSaved={() => { resource.reload(); workspace.refresh() }} /> : null,
  }
}

function ScrollingList({ items, render, empty }) {
  const [limit, setLimit] = useState(batchSize)
  return items.length ? <>
    <List className="mobile-card">{items.slice(0, limit).map(render)}</List>
    {items.length > limit && <InfiniteScroll hasMore loadMore={async () => setLimit((old) => old + batchSize)} />}
  </> : <MobileEmpty>{empty}</MobileEmpty>
}

export function Overview({ row, resource }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const data = resource.data?.properties ?? {}
  const path = data.save_path || row.save_path
  return <div className="mobile-form">
    <MobileResource resource={resource} />
    <DataGroup titleKey="transfers.title" pairs={[
      ['monitoring.downloadSpeed', formatSpeed(row.dlspeed)], ['monitoring.uploadSpeed', formatSpeed(row.upspeed)],
      ['monitoring.downloaded', formatBytes(data.total_downloaded ?? row.downloaded)], ['monitoring.uploaded', formatBytes(data.total_uploaded ?? row.uploaded)],
      ['transfers.ratio', ratio(row.ratio)], ['transfers.seeds', formatCount(row.num_seeds)], ['transfers.swarmPeers', formatCount(row.num_leechs)],
      ['transfers.eta', duration(row.eta, t, true)], ['transfers.timeActive', duration(row.time_active, t)],
      ['transfers.lastSeenComplete', date(row.seen_complete, language)],
    ]} />
    <DataGroup titleKey="monitoring.info" pairs={[
      ['transfers.totalSize', formatBytes(data.total_size ?? row.total_size)], ['transfers.pieces', formatCount(data.pieces_num)],
      ['transfers.addedOn', date(row.added_on, language)], ['transfers.completedOn', date(row.completion_on, language)],
      ['transfers.createdOn', date(data.creation_date, language)], ['transfers.createdBy', data.created_by || '—'],
      ['transfers.savePath', path ? <>{path} <Button size="mini" fill="none" aria-label={t('transfers.copySavePath')}
        onClick={() => void copyText(path, t('transfers.copySavePath'))}><CopyOutlined /></Button></> : '—'],
      ['transfers.infoHashV1', row.infohash_v1 || data.infohash_v1 || '—'], ['transfers.infoHashV2', row.infohash_v2 || data.infohash_v2 || '—'],
      ['transfers.torrentHash', row.hash], ['transfers.comment', data.comment || '—'],
    ]} />
  </div>
}

export function Files({ row, resource }) {
  const { t } = useTranslation()
  const { workspace, writing } = useMobileWorkspace()
  const { submit, error } = useMobileSubmit()
  const { edit, editor } = useEditor(resource)
  const [folder, setFolder] = useState('')
  const root = useMemo(() => fileTree(resource.data ?? []), [resource.data])
  const folders = folder.split('/').filter(Boolean)
  let current = root
  for (const name of folders) current = current?.get(name)?.children
  const contents = [...(current ?? root).values()]
  function rename(node) {
    edit({
      title: node.children ? 'transfers.renameFolder' : 'transfers.renameFile', label: 'common.newName', value: node.name,
      write: (name) => {
        if (/[\\/]/.test(name) || name === '.' || name === '..') throw new MessageError('errors.invalidFileName')
        const newPath = node.path.slice(0, node.path.length - node.name.length) + name
        return post('torrents/' + (node.children ? 'renameFolder' : 'renameFile'), { hash: row.hash, oldPath: node.path, newPath })
      },
    })
  }
  return <div className="mobile-form">
    {folder && <Button fill="outline" onClick={() => setFolder(folders.slice(0, -1).join('/'))}>{t('common.parentFolder')} {' / ' + folder}</Button>}
    {error && <MobileNotice error={error} />}
    <MobileResource resource={resource}>
      <ScrollingList key={folder} items={contents} empty={t('transfers.waitingForMetadata')} render={(node) => <List.Item key={node.path}
        prefix={node.children ? <FolderOutlined /> : <FileOutlined />} clickable={Boolean(node.children)} arrow={Boolean(node.children)}
        onClick={node.children ? () => setFolder(node.path) : undefined} description={node.file && <>
          {formatBytes(node.file.size)} {' · '}{percent(node.file.progress)}
          <MobileChoice label={t('transfers.priority')} value={String(node.file.priority)} disabled={writing || !Number.isInteger(node.file.index)}
            options={priorities.map(([value, label]) => [value, t(label)])} onChange={(priority) => void submit(async () => {
              await post('torrents/filePrio', { hash: row.hash, id: node.file.index, priority })
              resource.reload()
              workspace.refresh()
            })} />
        </>} extra={<Button size="mini" fill="none" disabled={writing} onClick={(event) => {
          event.stopPropagation()
          rename(node)
        }}>{t('common.rename')}</Button>}>{node.name}</List.Item>} />
    </MobileResource>
    {editor}
  </div>
}

export function Trackers({ row, resource }) {
  const { t } = useTranslation()
  const { edit, editor } = useEditor(resource)
  const hash = row.hash
  return <div className="mobile-form">
    <Button fill="outline" onClick={() => edit({ title: 'transfers.addTracker', label: 'transfers.trackerUrlsOnePerLine', multiline: true,
      write: (urls) => post('torrents/addTrackers', { hash, urls }) })}><PlusOutlined /> {t('transfers.addTracker')}</Button>
    <MobileResource resource={resource}>
      <ScrollingList items={resource.data ?? []} empty={t('transfers.noTracker')} render={(item) => {
        const [label, color] = trackerStatuses[item.status] ?? ['common.unknown', 'default']
        return <List.Item key={item.url} description={<div className="mobile-details-stack">
          <span><Tag color={color}>{t(label)}</Tag> {t('transfers.peers')} {formatCount(item.num_peers)} {' · '}{t('transfers.seeds')} {formatCount(item.num_seeds)}</span>
          {item.msg && <span>{redact(item.msg)}</span>}
          {!item.url.startsWith('**') && <div className="mobile-inline">
            <Button size="mini" fill="outline" onClick={() => edit({ title: 'transfers.editTracker', label: 'transfers.trackerUrl', value: item.url,
              write: (newUrl) => editTorrentTracker(hash, item.url, newUrl) })}>{t('common.edit')}</Button>
            <Button size="mini" fill="outline" onClick={() => void copyText(item.url, t('transfers.copyTrackerUrl'))}>{t('common.copy')}</Button>
            <Button size="mini" fill="outline" color="danger" onClick={() => edit({
              title: 'transfers.removeTracker', description: redact(item.url), danger: true,
              write: () => post('torrents/removeTrackers', { hash, urls: item.url }),
            })}>{t('common.remove')}</Button>
          </div>}
        </div>}>{item.url}</List.Item>
      }} />
    </MobileResource>
    {editor}
  </div>
}

export function Peers({ row, resource }) {
  const { t } = useTranslation()
  const { edit, editor } = useEditor(resource)
  return <div className="mobile-form">
    <Button fill="outline" onClick={() => edit({ title: 'transfers.addPeers', label: 'transfers.peerAddressHint', multiline: true,
      write: (value) => post('torrents/addPeers', { hashes: row.hash, peers: value.split(/\s+/).join('|') }) })}>
      <PlusOutlined /> {t('transfers.addPeers')}
    </Button>
    <MobileResource resource={resource}>
      <ScrollingList items={resource.data ?? []} empty={t('transfers.noConnectedPeers')} render={(peer) =>
        <List.Item key={peer.id} description={<div className="mobile-details-stack">
          <span>{[peer.country, peer.client, percent(peer.progress)].filter(Boolean).join(' · ')}</span>
          <span>{t('monitoring.download')} {formatSpeed(peer.dl_speed)} {' · '}{t('monitoring.upload')} {formatSpeed(peer.up_speed)}</span>
          <div className="mobile-inline">
            <Button size="mini" fill="outline" onClick={() => void copyText(peer.id, t('transfers.copyPeerAddress'))}>{t('common.copy')}</Button>
            <Button size="mini" fill="outline" color="danger" onClick={() => edit({ title: 'transfers.permanentlyBanPeer', description: peer.id, danger: true,
              write: () => post('transfer/banPeers', { peers: peer.id }) })}>{t('transfers.ban')}</Button>
          </div>
        </div>}>{peer.id}</List.Item>} />
    </MobileResource>
    {editor}
  </div>
}

export function WebSeeds({ resource }) {
  const { t } = useTranslation()
  return <div className="mobile-form"><MobileResource resource={resource}>
    <ScrollingList items={resource.data ?? []} empty={t('transfers.noWebSeeds')} render={({ url }) => <List.Item key={url}
      extra={<Button size="mini" fill="none" onClick={() => void copyText(url, t('common.copyContent'))}>{t('common.copy')}</Button>}>{redact(url)}</List.Item>} />
  </MobileResource></div>
}

export function Options({ row, onAction }) {
  const { t } = useTranslation()
  const { writing } = useMobileWorkspace()
  const enabled = (value) => t(value ? 'common.on' : 'common.off')
  return <div className="mobile-form">
    <DataGroup titleKey="transfers.options" pairs={[
      ['transfers.torrentManagement', t(row.auto_tmm ? 'transfers.automatic' : 'transfers.manual')], ['transfers.superSeeding', enabled(row.super_seeding)],
      ['transfers.sequentialDownload', enabled(row.seq_dl)], ['transfers.firstAndLastPiecePriority', enabled(row.f_l_piece_prio)],
      ['transfers.downloadLimit', row.dl_limit <= 0 ? t('common.unlimited') : formatSpeed(row.dl_limit)],
      ['transfers.uploadLimit', row.up_limit <= 0 ? t('common.unlimited') : formatSpeed(row.up_limit)],
      ['transfers.shareRatioLimit', row.ratio_limit === -2 ? t('transfers.globalSetting') : row.ratio_limit === -1 ? t('common.unlimited') : ratio(row.ratio_limit)],
    ]} />
    {[
      row.auto_tmm ? 'manual' : 'automatic', row.super_seeding ? 'normalSeed' : 'superSeed',
      'setDownloadLimit', 'setUploadLimit', 'setShareLimits', 'sequential', 'firstLast',
    ].map((key) => <Button key={key} fill="outline" disabled={writing} onClick={() => onAction(key)}>{t(commands[key].name)}</Button>)}
  </div>
}
