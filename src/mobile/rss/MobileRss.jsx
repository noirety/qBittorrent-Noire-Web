import { DownOutlined, EllipsisOutlined, FolderOutlined, PlusOutlined, ReadOutlined } from '@ant-design/icons'
import { Button, InfiniteScroll, List, SearchBar, Tag } from 'antd-mobile'
import { lazy, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { post } from '../../common/api/client.js'
import { safeExternal } from '../../common/browser/files.js'
import { date } from '../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { feedEditorTitles } from '../../common/rss/feedEditor.js'
import { feedArticles, flattenFeeds, readFeeds } from '../../common/rss/feeds.js'
import { useResource } from '../../common/workspace/useResource.js'
import { MobileEmpty, MobileLazy, MobileNotice, MobileResource } from '../components/Feedback.jsx'
import { MobilePage } from '../components/MobilePage/MobilePage.jsx'
import { useMobileScreen } from '../navigation/MobileNavigation.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../navigation/MobileWorkspace.jsx'
import styles from './MobileRss.module.css'

const FeedEditor = lazy(() => import('./MobileFeedEditor.jsx'))
const Rules = lazy(() => import('./MobileRssRules.jsx'))
const ServerSettings = lazy(() => import('../settings/ServerSettings/ServerSettings.jsx'))
const articleBatchSize = 50

function FeedPicker({ all, selected, choose, close, hasFeeds }) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const text = query.trim().toLowerCase()
  const items = text ? all.filter(({ path }) => path.toLowerCase().includes(text)) : all
  return <MobilePage title={t(hasFeeds ? 'rss.chooseAFeed' : 'rss.selectFeedGroup')} close={close}>
    <div className={styles.sheet}>
      <SearchBar placeholder={t('rss.searchFeeds')} value={query} onChange={setQuery} />
      <Button block fill={selected ? 'none' : 'outline'} color={selected ? 'default' : 'primary'}
        aria-pressed={!selected} onClick={() => choose('')}>{t('rss.allFeeds')}</Button>
      {items.length ? <div className={styles.feedRows}>
        {items.map(({ path, depth, name, folder, node }) => {
          const Icon = folder ? FolderOutlined : ReadOutlined
          const unreadCount = folder ? 0 : (node.articles ?? []).filter((article) => !article.isRead).length
          return <Button block fill="none" key={path} aria-pressed={selected === path} onClick={() => choose(path)}
            className={styles.feedRow}
            style={{ paddingInlineStart: 10 + (text ? 0 : Math.min(depth, 3) * 12) }}>
            <Icon aria-hidden="true" />
            <span className={styles.feedName}>{text ? path : name}</span>
            {unreadCount > 0 && <Tag color="primary" aria-label={t('rss.unreadCount', { count: unreadCount })}>{unreadCount}</Tag>}
          </Button>
        })}
      </div> : <MobileEmpty>{t(text ? 'rss.noMatchingFeeds' : 'rss.noFeedsYet')}</MobileEmpty>}
    </div>
  </MobilePage>
}

function RssActions({ item, open, close, run, refresh, data, busy, chooseFolder }) {
  const { t } = useTranslation()
  return <MobilePage title={t('rss.rssActions')} close={close}>
    <div className={styles.sheet}>
      {item && <section className={styles.actionGroup}>
        <h3>{item.path}</h3>
        <Button block fill="outline" disabled={busy} onClick={() => run('refreshItem')}>{t('rss.refreshFeed')}</Button>
        <Button block fill="outline" disabled={busy} onClick={() => run('markAsRead')}>{t('rss.markAsRead')}</Button>
        {!item.folder && <Button block fill="outline" onClick={() => open('url')}>{t('rss.changeFeedUrl')}</Button>}
        <Button block fill="outline" onClick={() => open('move')}>{t('rss.moveOrRename')}</Button>
        <Button block fill="outline" color="danger" onClick={() => open('remove')}>{t('rss.deleteFeedItem')}</Button>
      </section>}
      <div className={styles.actionGroup}>
        <Button block fill="outline" onClick={refresh}>{t('rss.refreshList')}</Button>
        {chooseFolder && <Button block fill="outline" onClick={() => open('feeds')}>{t('rss.selectFeedGroup')}</Button>}
        <Button block fill="outline" disabled={!data} onClick={() => open('folder')}>{t('rss.addFeedGroup')}</Button>
        <Button block fill="outline" disabled={!data} onClick={() => open('rules')}>{t('rss.autoDownloadRules')}</Button>
        <Button block fill="outline" onClick={() => open('settings')}>{t('rss.rssSettings')}</Button>
      </div>
    </div>
  </MobilePage>
}

function ArticleList({ articles, active, busy, onAdd, onRead }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const [limit, setLimit] = useState(articleBatchSize)
  return <>
    <List className={styles.articles}>
      {articles.slice(0, limit).map((entry) => {
        const link = safeExternal(entry.link)
        const download = safeExternal(entry.torrentURL || entry.link, true)
        return <List.Item key={entry.path + ':' + entry.id} className={styles.article} data-read={Boolean(entry.isRead)}
          description={<div className={styles.articleDetails}>
            <span className={styles.articleFeed}>{entry.path}</span>
            {entry.publishedAt && <time dateTime={new Date(entry.publishedAt * 1000).toISOString()}>{date(entry.publishedAt, language)}</time>}
            {(!entry.isRead || download) && <div className={styles.articleActions}>
              {!entry.isRead && <Button size="small" fill="none" color="primary" disabled={busy}
                onClick={() => onRead(entry)}>{t('rss.markAsRead')}</Button>}
              {download && <Button size="small" fill="outline" color="primary" disabled={busy}
                onClick={() => onAdd(download)}>{t('transfers.addTorrent')}</Button>}
            </div>}
          </div>}>
          <div className={styles.articleHeading}>
            {link ? <a href={link} target="_blank" rel="noreferrer">{entry.title}</a> : <span>{entry.title}</span>}
            {!entry.isRead && <Tag color="primary" fill="outline">{t('rss.unread')}</Tag>}
          </div>
        </List.Item>
      })}
    </List>
    {active && articles.length > limit && <InfiniteScroll hasMore threshold={120}
      loadMore={async () => setLimit((count) => count + articleBatchSize)} aria-hidden="true">{null}</InfiniteScroll>}
  </>
}

export default function MobileRss({ active, onAdd }) {
  const { t } = useTranslation()
  const { writing } = useMobileWorkspace()
  const [selected, setSelected] = useState('')
  const [unread, setUnread] = useState(false)
  const [panel, openPanel, closePanel] = useMobileScreen('rssPanel')
  const resource = useResource(readFeeds, 8000, active)
  const all = useMemo(() => flattenFeeds(resource.data), [resource.data])
  const feeds = useMemo(() => all.filter(({ folder }) => !folder), [all])
  const folders = useMemo(() => all.filter(({ folder }) => folder).map(({ path }) => path), [all])
  const item = all.find(({ path }) => path === selected)
  const path = item?.path ?? ''
  const editorItem = all.find((item) => item.path === panel?.path)
  const articles = useMemo(() => feedArticles(feeds, path, item?.folder, unread), [feeds, path, item?.folder, unread])
  const { busy, error, submit, setError } = useMobileSubmit()
  const scroll = useRef(null)
  const kind = panel?.kind

  useLayoutEffect(() => { scroll.current.scrollTop = 0 }, [path, unread])

  function show(kind, replace = false) {
    openPanel({ kind, path }, replace)
  }

  function action(method, params) {
    void submit(async () => {
      await post('rss/' + method, params)
      resource.reload()
    })
  }

  function fromMenu(method) {
    closePanel()
    action(method, { itemPath: path })
  }

  function onChanged(next) {
    if (next !== undefined) setSelected(next)
    resource.reload()
  }

  const ready = resource.data !== null
  const hasFeeds = feeds.length > 0
  const addFeedButton = <Button color="primary" onClick={() => show('feed')} disabled={writing}>
    <PlusOutlined aria-hidden="true" /> {t('rss.addFeed')}
  </Button>
  return <>
    <main className={styles.page} aria-labelledby="mobile-rss-heading">
      <header className={styles.header}>
        <h1 id="mobile-rss-heading">RSS</h1>
        <div className={styles.headerActions}>
          {hasFeeds && addFeedButton}
          <Button className={styles.iconButton} fill="outline" onClick={() => show('menu')} disabled={writing}
            aria-label={t('rss.rssActions')} aria-haspopup="dialog"><EllipsisOutlined aria-hidden="true" /></Button>
        </div>
      </header>
      {hasFeeds && <div className={styles.filters}>
        <Button className={styles.feedTrigger} fill="outline" onClick={() => show('feeds')} disabled={!ready || writing}
          aria-label={t('rss.chooseAFeed')} aria-haspopup="dialog">
          {item?.folder ? <FolderOutlined aria-hidden="true" /> : <ReadOutlined aria-hidden="true" />}
          <span>{item?.path ?? t('rss.allFeeds')}</span><DownOutlined aria-hidden="true" />
        </Button>
        <Button fill={unread ? 'solid' : 'outline'} color={unread ? 'primary' : 'default'}
          aria-pressed={unread} onClick={() => setUnread((value) => !value)}>{t('rss.unreadOnly')}</Button>
      </div>}
      <section className={styles.scroll} ref={scroll} tabIndex={0} aria-label={t('rss.articleList')}>
        {error && <MobileNotice error={error} retry={() => setError('')} retryText={t('common.close')} />}
        {item?.node.hasError && <MobileNotice error={t('rss.feedRefreshFailed')} />}
        <MobileResource resource={resource}>
          {!hasFeeds ? <div className={styles.emptyFeeds}>
            <MobileEmpty>{t('rss.noFeedsYet')}</MobileEmpty>
            {addFeedButton}
          </div> : articles.length ? <ArticleList key={`${unread}:${path}`} articles={articles} active={active} busy={writing} onAdd={onAdd}
            onRead={(entry) => action('markAsRead', { itemPath: entry.path, articleId: entry.id })} />
            : <MobileEmpty>{t('rss.noMatchingArticles')}</MobileEmpty>}
        </MobileResource>
      </section>
    </main>
    {active && kind === 'feeds' && <FeedPicker all={all} selected={path} close={closePanel} hasFeeds={hasFeeds}
      choose={(value) => { setSelected(value); closePanel() }} />}
    {active && kind === 'menu' && <RssActions item={item} open={(kind) => show(kind, true)} close={closePanel}
      run={fromMenu} refresh={() => { resource.reload(); closePanel() }} data={ready} busy={busy} chooseFolder={!hasFeeds && folders.length > 0} />}
    {active && kind === 'settings' && <MobileLazy title={t('rss.rssSettings')} close={closePanel}>
      <ServerSettings section="rss" close={closePanel} onSaved={resource.reload} />
    </MobileLazy>}
    {active && kind === 'rules' && <MobileLazy title={t('rss.rssAutoDownloadRules')} close={closePanel}>
      <Rules feeds={feeds} close={closePanel} />
    </MobileLazy>}
    {active && Object.hasOwn(feedEditorTitles, kind) && (editorItem || ['feed', 'folder'].includes(kind)) &&
      <MobileLazy title={t(feedEditorTitles[kind])} close={closePanel}>
        <FeedEditor key={kind} item={editorItem} kind={kind} folders={folders} onChanged={onChanged} close={closePanel} />
      </MobileLazy>}
    {active && Object.hasOwn(feedEditorTitles, kind) && !editorItem && !['feed', 'folder'].includes(kind) &&
      <MobilePage title={t(feedEditorTitles[kind])} close={closePanel}>
        <MobileResource resource={resource}><MobileEmpty>{t('rss.feedRemoved')}</MobileEmpty></MobileResource>
      </MobilePage>}
  </>
}
