import {
  DeleteOutlined, FolderAddOutlined, FolderOutlined, PlusOutlined, ReadOutlined, ReloadOutlined,
  SettingOutlined,
} from '@ant-design/icons'
import Button from 'antd/es/button'
import Card from 'antd/es/card'
import Checkbox from 'antd/es/checkbox'
import Dropdown from 'antd/es/dropdown'
import Menu from 'antd/es/menu'
import Select from 'antd/es/select'
import Tag from 'antd/es/tag'
import { lazy, Suspense, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { post } from '../../common/api/client.js'
import { safeExternal } from '../../common/browser/files.js'
import { date } from '../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { feedArticles, flattenFeeds, readFeeds } from '../../common/rss/feeds.js'
import { useListPagination } from '../../common/workspace/useListPagination.js'
import { useResource } from '../../common/workspace/useResource.js'
import { useSubmit } from '../../common/workspace/useSubmit.js'
import { DataTable } from '../components/DataTable.jsx'
import { Loading, Notice } from '../components/Feedback.jsx'
import { ListPagination } from '../components/ListPagination.jsx'
import './RssPage.css'

const FeedDialog = lazy(() => import('./FeedDialog.jsx'))
const RulesDialog = lazy(() => import('./RulesDialog.jsx'))

export default function RssPage({ onAdd, onSettings, narrow }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const resource = useResource(readFeeds, 8000)
  const all = useMemo(() => flattenFeeds(resource.data), [resource.data])
  const [selected, setSelected] = useState('')
  const [unread, setUnread] = useState(false)
  const [dialog, setDialog] = useState('')
  const [contextFolder, setContextFolder] = useState(null)
  const [rules, setRules] = useState(false)
  const { busy, error, submit } = useSubmit()
  const item = all.find((entry) => entry.path === selected)
  const feeds = useMemo(() => all.filter(({ folder }) => !folder), [all])
  const folders = all.filter(({ folder }) => folder).map(({ path }) => path)
  const articles = useMemo(() => feedArticles(feeds, selected, item?.folder, unread), [feeds, selected, item?.folder, unread])
  const { offset, ...pagination } = useListPagination(articles.length, 'rss-page-size')
  const pageArticles = articles.slice(offset, offset + pagination.pageSize)
  const articleScroll = useRef(null)
  useLayoutEffect(() => {
    articleScroll.current.scrollTop = 0
  }, [pagination.current, pagination.pageSize, selected, unread])

  function selectFeed(path) {
    if (path === selected) return
    setSelected(path)
    pagination.setPage(1)
  }
  function action(method, data) {
    void submit(async () => { await post('rss/' + method, data); resource.reload() })
  }
  return <section className="secondary-page" aria-labelledby="rss-heading">
    <header className="page-heading"><h1 id="rss-heading">RSS</h1>
      <div className="inline-actions">
        <Button icon={<FolderAddOutlined aria-hidden="true" />} onClick={() => setDialog('folder')}>{t('rss.addFeedGroup')}</Button>
        <Button type="primary" icon={<PlusOutlined aria-hidden="true" />} onClick={() => setDialog('feed')}>{t('rss.addFeed')}</Button>
        <Button onClick={() => setRules(true)}>{t('rss.autoDownloadRules')}</Button>
        <Button icon={<SettingOutlined aria-hidden="true" />} aria-haspopup="dialog" onClick={onSettings}>{t('rss.rssSettings')}</Button>
      </div>
    </header>
    {(error || resource.error) && <Notice error action={<Button onClick={resource.reload}>{t('rss.refreshList')}</Button>}>{error || resource.error}</Notice>}
    <div className="rss-layout">
      {narrow ? <Select className="rss-select" aria-label={t('rss.feeds')} value={selected} onChange={selectFeed}
        options={[{ value: '', label: t('rss.allFeeds') }, ...all.map(({ path }) => ({ value: path, label: path }))]} />
        : <Dropdown trigger={['contextMenu']} open={contextFolder !== null}
          onOpenChange={(open) => { if (!open) setContextFolder(null) }}
          menu={{ items: [{ key: 'remove', label: t('common.delete'), icon: <DeleteOutlined aria-hidden="true" />, danger: true }],
            onClick: () => { selectFeed(contextFolder); setDialog('remove'); setContextFolder(null) } }}>
          <Card className="section-card rss-feeds" styles={{ body: { padding: 6 } }}
            onContextMenu={(event) => setContextFolder(event.target.closest('[data-folder-path]')?.dataset.folderPath ?? null)}>
            <Menu mode="inline" inlineIndent={12} aria-label={t('rss.feeds')} selectedKeys={[selected ? 'feed:' + selected : 'all']}
              onClick={({ key }) => selectFeed(key === 'all' ? '' : key.slice(5))}
              items={[
                { key: 'all', label: t('rss.allFeeds'), icon: <FolderOutlined aria-hidden="true" /> },
                ...all.map(({ name, path, depth, folder, node }) => ({
                  key: 'feed:' + path, title: path, icon: folder ? <FolderOutlined aria-hidden="true" /> : <ReadOutlined aria-hidden="true" />,
                  style: { paddingInlineStart: 12 + depth * 14 },
                  'data-folder-path': folder ? path : undefined,
                  label: <span className="rss-feed-label">{name}{!folder && <Tag>{node.articles?.filter((article) => !article.isRead).length ?? 0}</Tag>}</span>,
                })),
              ]} />
          </Card>
        </Dropdown>}
      <Card className="section-card" classNames={{ body: 'rss-articles-body' }} styles={{ body: { padding: 0 } }}>
        <div className="page-toolbar">
          <strong>{item?.name ?? t('rss.allFeeds')}</strong>
          <Checkbox checked={unread} onChange={(event) => { setUnread(event.target.checked); pagination.setPage(1) }}>{t('rss.unreadOnly')}</Checkbox>
          {item && <>
            <Button icon={<ReloadOutlined aria-hidden="true" />} disabled={busy} onClick={() => action('refreshItem', { itemPath: item.path })}>{t('rss.refreshFeed')}</Button>
            <Button disabled={busy} onClick={() => action('markAsRead', { itemPath: item.path })}>{t('rss.markAsRead')}</Button>
            {!item.folder && <Button onClick={() => setDialog('url')}>{t('rss.changeUrl')}</Button>}
            <Button onClick={() => setDialog('move')}>{t('rss.moveOrRename')}</Button>
            <Button onClick={() => setDialog('remove')}>{t('common.delete')}</Button>
          </>}
        </div>
        <div className="rss-article-scroll" ref={articleScroll} tabIndex={0} role="region" aria-label={t('rss.articleList')}>
          {!resource.data && !resource.error && <Loading />}
          {resource.data && <DataTable rowKey={(article) => article.path + ':' + article.id} dataSource={pageArticles} scroll={undefined}
            empty={feeds.length ? t('rss.noMatchingArticles') : t('rss.addFeedToViewArticles')} columns={[
              { title: t('rss.article'), dataIndex: 'title', className: 'article-title', render: (title, article) => {
                const link = safeExternal(article.link)
                return <span className={article.isRead ? 'muted' : undefined}>
                  {link ? <a href={link} target="_blank" rel="noreferrer">{title}</a> : title}
                </span>
              } },
              { title: t('rss.feeds'), dataIndex: 'path' },
              { title: t('rss.published'), dataIndex: 'publishedAt', className: 'article-date', render: (value) => value
                ? <time dateTime={new Date(value * 1000).toISOString()}>{date(value, language)}</time> : '—' },
              { title: t('common.actions'), key: 'actions', render: (_, article) => {
                const download = safeExternal(article.torrentURL || article.link, true)
                return <div className="inline-actions">
                  {!article.isRead && <Button type="link" size="small" disabled={busy}
                    onClick={() => action('markAsRead', { itemPath: article.path, articleId: article.id })}>{t('rss.markAsRead')}</Button>}
                  {download && <Button size="small" onClick={() => onAdd(download)}>{t('transfers.addTorrent')}</Button>}
                </div>
              } },
            ]} />}
        </div>
        {item?.node.hasError && <Notice error>{t('rss.feedRefreshFailed')}</Notice>}
        {resource.data && <footer className="rss-article-pagination">
          <ListPagination label={t('rss.articleListPagination')} narrow={narrow} {...pagination} />
        </footer>}
      </Card>
    </div>
    <Suspense fallback={null}>
      {dialog && (item || dialog === 'feed' || dialog === 'folder') && <FeedDialog item={item} kind={dialog} folders={folders} onClose={() => setDialog('')}
        onChanged={(next) => { if (next !== undefined) selectFeed(next); resource.reload() }} />}
      {rules && <RulesDialog feeds={feeds} onClose={() => setRules(false)} />}
    </Suspense>
  </section>
}
