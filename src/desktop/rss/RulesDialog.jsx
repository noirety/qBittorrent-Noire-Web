import Button from 'antd/es/button'
import Checkbox from 'antd/es/checkbox'
import Input from 'antd/es/input'
import Select from 'antd/es/select'
import { useState } from 'react'
import { redact } from '../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { addContentLayouts, addStates } from '../../common/transfers/addOptions.js'
import { deleteRule, readRules, readRuleMatches, ruleConditions, ruleTorrentOptions, saveRule } from '../../common/rss/rules.js'
import { useResource } from '../../common/workspace/useResource.js'
import { useSubmit } from '../../common/workspace/useSubmit.js'
import { Notice } from '../components/Feedback.jsx'
import { Field } from '../components/Field.jsx'
import { choiceOptions, nameOptions } from '../components/formOptions.js'
import ResourceStatus from '../components/ResourceStatus.jsx'
import { Modal } from '../components/Modal.jsx'

function RuleEditor({ selected, rule, allRules, feeds, onSaved, onRefresh }) {
  const { t } = useTranslation()
  const [name, setName] = useState(selected)
  const [draft, setDraft] = useState(() => ruleConditions(rule))
  const [torrent, setTorrent] = useState(() => ruleTorrentOptions(rule))
  const [preview, setPreview] = useState(null)
  const [confirm, setConfirm] = useState('')
  const { busy, error, submit } = useSubmit()
  const change = (key, value) => setDraft((old) => ({ ...old, [key]: value }))
  const bind = (key) => ({ value: draft[key], onChange: (event) => change(key, event.target.value) })
  const setTorrentField = (key, value) => setTorrent((old) => ({ ...old, [key]: value }))
  const torrentField = (key) => ({ value: torrent[key] ?? '', onChange: (event) => setTorrentField(key, event.target.value) })
  function save(event) {
    event.preventDefault()
    void submit(async () => {
      onSaved(await saveRule({ name, selected, allRules, draft, torrent, onRefresh }))
    })
  }
  return <form className="form-gap" onSubmit={save}>
    <div className="form-grid">
      <Field label={t('rss.ruleName')}><Input required value={name} onChange={(event) => setName(event.target.value)} /></Field>
      <Checkbox checked={draft.enabled} onChange={(event) => change('enabled', event.target.checked)}>{t('rss.enableRule')}</Checkbox>
      <Field label={t('rss.mustContain')}><Input {...bind('mustContain')} /></Field>
      <Field label={t('rss.mustNotContain')}><Input {...bind('mustNotContain')} /></Field>
      <Checkbox checked={draft.useRegex} onChange={(event) => change('useRegex', event.target.checked)}>{t('rss.useRegularExpressions')}</Checkbox>
      <Checkbox checked={draft.smartFilter} onChange={(event) => change('smartFilter', event.target.checked)}>{t('rss.enableSmartEpisodeFiltering')}</Checkbox>
      <Field label={t('rss.episodeFilter')}><Input placeholder="1x01-;" {...bind('episodeFilter')} /></Field>
      <Field label={t('rss.minimumMatchInterval')}><Input type="number" min="0" required {...bind('ignoreDays')} /></Field>
      <Field label={t('rss.assignCategory')}><Input {...torrentField('category')} /></Field>
      <Field label={t('transfers.addTags')}><Input {...torrentField('tags')} placeholder={t('transfers.separateTagsWithCommas')} /></Field>
      <Field label={t('transfers.savePath')}><Input {...torrentField('save_path')} /></Field>
      <Field label={t('transfers.initialState')}><Select value={torrent.stopped === null ? '' : String(torrent.stopped)}
        onChange={(value) => setTorrentField('stopped', value === '' ? null : value === 'true')}
        options={choiceOptions(addStates, t)} /></Field>
      <Field label={t('transfers.contentLayout')}><Select value={torrent.content_layout ?? ''}
        onChange={(value) => setTorrentField('content_layout', value || null)}
        options={choiceOptions(addContentLayouts, t)} /></Field>
    </div>
    <fieldset className="settings-group"><legend>{t('rss.applyToFeeds')}</legend>
      {feeds.length ? <div className="form-grid">{feeds.map(({ path, node }) => <Checkbox key={path} checked={draft.affectedFeeds.includes(node.url)}
        onChange={(event) => change('affectedFeeds', event.target.checked ? [...draft.affectedFeeds, node.url] : draft.affectedFeeds.filter((url) => url !== node.url))}>
        {path}</Checkbox>)}</div> : <p className="muted">{t('rss.noFeedsYet')}</p>}
    </fieldset>
    {error && <Notice error>{error}</Notice>}
    {preview && <div className="rule-preview"><strong>{t('rss.savedRuleMatches')}</strong>
      {Object.entries(preview).length ? Object.entries(preview).map(([feed, articles]) =>
        <div key={feed}><h4>{redact(feed)}</h4><ul>{articles.map((article, index) => <li key={index}>{article}</li>)}</ul></div>)
        : <p>{t('rss.noRuleMatches')}</p>}</div>}
    {confirm && <Notice action={<div className="inline-actions">
      <Button disabled={busy} onClick={() => setConfirm('')}>{t('common.cancel')}</Button>
      <Button type="primary" danger disabled={busy} onClick={() => void submit(async () => {
        await deleteRule(selected); onSaved('')
      })}>{t('rss.confirmRuleDeletion')}</Button>
    </div>}>{t('rss.confirmDeleteRule', { name: selected })}</Notice>}
    <footer className="modal-actions">
      {selected && <Button disabled={busy} onClick={() => setConfirm('delete')}>{t('common.delete')}</Button>}
      {selected && <Button disabled={busy} onClick={() => void submit(async () =>
        setPreview(await readRuleMatches(selected)))}>{t('rss.viewMatches')}</Button>}
      <Button type="primary" htmlType="submit" disabled={busy || !name.trim()}>{t('rss.saveRule')}</Button>
    </footer>
  </form>
}

export default function RulesDialog({ feeds, onClose }) {
  const { t } = useTranslation()
  const [selected, setSelected] = useState('')
  const [revision, setRevision] = useState(0)
  const rules = useResource(readRules)
  const names = Object.keys(rules.data ?? {}).sort()
  if (selected && !names.includes(selected)) names.push(selected)
  return <Modal title={t('rss.rssAutoDownloadRules')} onClose={onClose} large>
    <ResourceStatus resource={rules} />
    {rules.data && <div className="form-gap">
      <Field label={t('rss.rule')}><Select value={selected} onChange={setSelected}
        options={[{ value: '', label: t('rss.newRule') }, ...nameOptions(names)]} /></Field>
      {(!selected || Object.hasOwn(rules.data, selected)) && <RuleEditor key={selected + ':' + revision} selected={selected} rule={rules.data[selected]}
        allRules={rules.data} feeds={feeds} onRefresh={rules.reload} onSaved={(value) => {
          rules.reload(); setSelected(value); setRevision((old) => old + 1)
        }} />}
    </div>}
  </Modal>
}
