import { MessageError } from '../../common/i18n/MessageError.js'
import { PlusOutlined, RightOutlined } from '@ant-design/icons'
import { Button, Checkbox, Collapse, Switch, Tag, Toast } from 'antd-mobile'
import { useCallback, useId, useState } from 'react'
import { redact } from '../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { deleteRule, readRules, readRuleMatches, ruleConditions, ruleTorrentOptions, saveRule } from '../../common/rss/rules.js'
import { addContentLayouts, addStates } from '../../common/transfers/addOptions.js'
import { useResource } from '../../common/workspace/useResource.js'
import { MobileEmpty, MobileNotice, MobileResource } from '../components/Feedback.jsx'
import { MobileChoice, MobileForm, MobileInput, MobileSubmitButton } from '../components/Fields.jsx'
import { MobilePage } from '../components/MobilePage/MobilePage.jsx'
import { useMobileScreen } from '../navigation/MobileNavigation.jsx'
import { useMobileSubmit } from '../navigation/MobileWorkspace.jsx'
import styles from './MobileRss.module.css'

function RuleMatches({ name, close }) {
  const { t } = useTranslation()
  const load = useCallback((signal) => readRuleMatches(name, signal), [name])
  const resource = useResource(load)
  const matches = Object.entries(resource.data ?? {}).filter(([, articles]) => articles.length > 0)
  return <MobilePage title={t('rss.viewMatches')} close={close}>
    <div className={styles.rulePreview}>
      <h2>{t('rss.savedRuleMatches')}</h2>
      <MobileResource resource={resource}>
        {matches.length ? matches.map(([feed, articles]) => <section key={feed}>
          <h3>{redact(feed)}</h3>
          <ul>{articles.map((article, index) => <li key={index}>{article}</li>)}</ul>
        </section>) : <MobileEmpty>{t('rss.noRuleMatches')}</MobileEmpty>}
      </MobileResource>
    </div>
  </MobilePage>
}

function RuleEditor({ selected, allRules, feeds, close, reload }) {
  const { t } = useTranslation()
  const rule = selected ? allRules[selected] : undefined
  const [name, setName] = useState(selected)
  const [draft, setDraft] = useState(() => ruleConditions(rule))
  const [torrent, setTorrent] = useState(() => ruleTorrentOptions(rule))
  const [matches, openMatches, closeMatches] = useMobileScreen('rssRuleMatches')
  const [confirmDelete, setConfirmDelete] = useState(false)
  const { busy, error, submit, setError } = useMobileSubmit()
  const form = useId()
  const change = (key, value) => setDraft((old) => ({ ...old, [key]: value }))
  const input = (key) => ({ value: String(draft[key] ?? ''), onChange: (value) => change(key, value), disabled: busy })
  const toggle = (key) => ({ checked: Boolean(draft[key]), onChange: (value) => change(key, value), disabled: busy })
  const changeTorrent = (key, value) => setTorrent((old) => ({ ...old, [key]: value }))
  const torrentInput = (key) => ({ value: String(torrent[key] ?? ''), onChange: (value) => changeTorrent(key, value), disabled: busy })
  const affectedFeeds = draft.affectedFeeds ?? []
  const title = selected ? t('rss.editRule') : t('rss.newRule')

  function save() {
    if (!name.trim()) return
    void submit(async () => {
      if (draft.ignoreDays === '' || !Number.isInteger(Number(draft.ignoreDays)) || Number(draft.ignoreDays) < 0) {
        throw new MessageError('errors.invalidNumber', undefined, { field: 'rss.minimumMatchInterval' })
      }
      await saveRule({ name, selected, allRules, draft, torrent, onRefresh: reload })
      reload()
      Toast.show(t('common.saved'))
      close()
    })
  }

  function remove() {
    void submit(async () => {
      await deleteRule(selected)
      reload()
      Toast.show(t('transfers.removalSubmitted'))
      close()
    })
  }

  if (selected && !rule && !confirmDelete) return <MobilePage title={title} close={close}>
    <MobileEmpty>{t('rss.ruleRemoved')}</MobileEmpty>
  </MobilePage>

  if (confirmDelete) return <MobilePage title={t('rss.confirmRuleDeletion')} close={() => { setError(''); setConfirmDelete(false) }} busy={busy}
    footer={<Button block color="danger" onClick={remove} loading={busy}>{t('rss.confirmRuleDeletion')}</Button>}>
    <div className={styles.sheet}>
      <p>{t('rss.confirmDeleteRule', { name: selected })}</p>
      {error && <MobileNotice error={error} />}
    </div>
  </MobilePage>

  return <>
    <MobilePage title={title} busy={busy} close={close}
      footer={<MobileSubmitButton form={form} busy={busy} disabled={!name.trim()}>{t('rss.saveRule')}</MobileSubmitButton>}>
      <MobileForm id={form} submit={save} error={error}>
        <MobileInput label={t('rss.ruleName')} value={name} onChange={setName} disabled={busy} />
        <label className={styles.ruleOptionRow}>{t('rss.enableRule')}<Switch aria-label={t('rss.enableRule')} {...toggle('enabled')} /></label>
        <Collapse className="mobile-card" defaultActiveKey={['conditions']}>
          <Collapse.Panel key="conditions" title={t('rss.matchingCriteria')}>
            <div className="mobile-form">
              <MobileInput label={t('rss.mustContain')} {...input('mustContain')} />
              <MobileInput label={t('rss.mustNotContain')} {...input('mustNotContain')} />
              <Checkbox {...toggle('useRegex')}>{t('rss.useRegularExpressions')}</Checkbox>
              <Checkbox {...toggle('smartFilter')}>{t('rss.enableSmartEpisodeFiltering')}</Checkbox>
              <MobileInput label={t('rss.episodeFilter')} placeholder="1x01-;" {...input('episodeFilter')} />
              <MobileInput label={t('rss.minimumMatchInterval')} type="number" min={0} step={1} {...input('ignoreDays')} />
            </div>
          </Collapse.Panel>
          <Collapse.Panel key="torrent" title={t('transfers.torrentOptions')}>
            <div className="mobile-form">
              <MobileInput label={t('rss.assignCategory')} {...torrentInput('category')} />
              <MobileInput label={t('transfers.addTags')} placeholder={t('transfers.separateTagsWithCommas')} {...torrentInput('tags')} />
              <MobileInput label={t('transfers.savePath')} {...torrentInput('save_path')} />
              <MobileChoice label={t('transfers.initialState')} value={torrent.stopped == null ? '' : String(torrent.stopped)} disabled={busy}
                onChange={(value) => changeTorrent('stopped', value === '' ? null : value === 'true')}
                options={addStates.map(([key, label]) => [key, t(label)])} />
              <MobileChoice label={t('transfers.contentLayout')} value={torrent.content_layout ?? ''} disabled={busy}
                onChange={(value) => changeTorrent('content_layout', value || null)}
                options={addContentLayouts.map(([key, label]) => [key, t(label)])} />
            </div>
          </Collapse.Panel>
          <Collapse.Panel key="feeds" title={t('rss.applyToFeeds')}>
            <div className={styles.ruleFeeds}>
              {feeds.length ? feeds.map(({ path, node }) => <Checkbox key={path} checked={affectedFeeds.includes(node.url)}
                disabled={busy} onChange={(checked) => change('affectedFeeds', checked
                  ? [...affectedFeeds, node.url] : affectedFeeds.filter((url) => url !== node.url))}>{path}</Checkbox>)
                : <MobileEmpty>{t('rss.noFeedsYet')}</MobileEmpty>}
            </div>
          </Collapse.Panel>
        </Collapse>
        {selected && <div className="mobile-inline">
          <Button fill="outline" onClick={() => openMatches(true)} disabled={busy}>{t('rss.viewMatches')}</Button>
          <Button fill="outline" color="danger" disabled={busy} onClick={() => { setError(''); setConfirmDelete(true) }}>{t('common.delete')}</Button>
        </div>}
      </MobileForm>
    </MobilePage>
    {matches && <RuleMatches name={selected} close={closeMatches} />}
  </>
}

export default function MobileRssRules({ feeds, close }) {
  const { t } = useTranslation()
  const [editor, openEditor, closeEditor] = useMobileScreen('rssRule')
  const rules = useResource(readRules)
  const names = Object.keys(rules.data ?? {}).sort()
  return <>
    <MobilePage title={t('rss.rssAutoDownloadRules')} close={close}
      footer={<Button block color="primary" disabled={!rules.data} onClick={() => openEditor({ name: '' })}>
        <PlusOutlined aria-hidden="true" /> {t('rss.newRule')}
      </Button>}>
      <div className={styles.sheet}>
        <MobileResource resource={rules}>
          {names.length ? <div className={styles.feedRows}>
            {names.map((name) => <Button block fill="none" className={styles.feedRow} key={name}
              onClick={() => openEditor({ name })}>
              <span className={styles.ruleName}>{name}</span>
              <Tag color={rules.data[name].enabled ? 'success' : 'default'}>{t(rules.data[name].enabled ? 'common.enable' : 'common.disable')}</Tag>
              <RightOutlined aria-hidden="true" />
            </Button>)}
          </div> : <MobileEmpty>{t('rss.noRulesYet')}</MobileEmpty>}
        </MobileResource>
      </div>
    </MobilePage>
    {editor && rules.data && <RuleEditor key={editor.name} selected={editor.name} allRules={rules.data}
      feeds={feeds} reload={rules.reload} close={closeEditor} />}
  </>
}
