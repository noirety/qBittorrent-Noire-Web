import {
  AppstoreOutlined, ArrowDownOutlined, ArrowUpOutlined, BarChartOutlined, FilterOutlined, PauseOutlined, PlayCircleOutlined,
  PlusOutlined, ReadOutlined, SettingOutlined, SyncOutlined,
} from '@ant-design/icons'
import { Button, InfiniteScroll, PullToRefresh, TabBar, Toast } from 'antd-mobile'
import { lazy, useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { isSessionExpired } from '../../../common/api/client.js'
import { formatSpeed } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../../common/i18n/MessageError.js'
import { canPause, canResume, commands, runTorrentCommand } from '../../../common/transfers/transferActions.js'
import { defaultFilters, filterCounts, filterTorrents, sortTorrents } from '../../../common/transfers/transferList.js'
import { usePreference } from '../../../common/workspace/usePreference.js'
import { MobileEmpty, MobileLazy, MobileLoading, MobileNotice } from '../../components/Feedback.jsx'
import { useMobileScreen } from '../../navigation/MobileNavigation.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import { TransferRow } from '../TransferRow/TransferRow.jsx'
import styles from './MobileHome.module.css'
import { useRangeSelection } from './useRangeSelection.js'

const Filters = lazy(() => import('../MobileFilters/MobileFilters.jsx'))
const Add = lazy(() => import('../MobileAdd/MobileAdd.jsx'))
const Details = lazy(() => import('../MobileDetails/MobileDetails.jsx'))
const Operations = lazy(() => import('../MobileOperations/MobileOperations.jsx'))
const Menu = lazy(() => import('../MobileMenu/MobileMenu.jsx'))
const Settings = lazy(() => import('../../settings/MobileSettings/MobileSettings.jsx'))
const Statistics = lazy(() => import('../../monitoring/MobileStatistics/MobileStatistics.jsx'))
const Rss = lazy(() => import('../../rss/MobileRss.jsx'))
const batchSize = 40
const statusFilters = ['all', 'downloading', 'seeding', 'paused', 'checking', 'errored']
const quickActions = [
  ['resume', PlayCircleOutlined, canResume],
  ['pause', PauseOutlined, canPause],
  ['reannounce', SyncOutlined, () => true],
]

function centerStatus(button) {
  if (!button) return
  const strip = button.parentElement
  const option = button.getBoundingClientRect()
  const viewport = strip.getBoundingClientRect()
  strip.scrollBy({ left: option.left - viewport.left + (option.width - viewport.width) / 2 })
}

export default function MobileHome() {
  const { t } = useTranslation()
  const { workspace, writing } = useMobileWorkspace()
  const { submit } = useMobileSubmit()
  const { rows, categories, trackerIndex, usesSubcategories, connection, refresh, snapshot } = workspace
  const ready = snapshot.rid > 0 && !connection.error
  const [filter, setFilter] = useState(defaultFilters)
  const [sort, saveSort] = usePreference('mobile-transfer-sort', { key: 'name', direction: 1 })
  const [limit, setLimit] = useState(batchSize)
  const [selection, setSelection] = useState(null)
  const [tab, openTab, closeTab] = useMobileScreen('tab')
  const [panel, openPanel, closePanel] = useMobileScreen('panel')
  const [menu, openMenu, closeMenu] = useMobileScreen('menu')
  const [operation, openOperation, closeOperation] = useMobileScreen('operation')
  const activeStatus = useRef(null)
  const list = useRef(null)
  const initialLink = useRef('')
  const query = useDeferredValue(filter.query)
  const { state, category, tag, tracker } = filter
  const counts = useMemo(() => filterCounts(rows, categories, trackerIndex, usesSubcategories),
    [rows, categories, trackerIndex, usesSubcategories])
  const ordered = useMemo(() => sortTorrents(filterTorrents(rows, { state, category, tag, tracker, query },
    trackerIndex, usesSubcategories), sort), [rows, state, category, tag, tracker, query, trackerIndex, usesSubcategories, sort])
  const selected = useMemo(() => selection ? ordered.filter((row) => selection.has(row.hash)) : [], [ordered, selection])
  const rowEvents = useRangeSelection(ordered, (hashes) => setSelection(new Set(hashes)))
  const targets = selection ? selected : rows
  const section = tab ?? 'list'
  const [rssVisited, setRssVisited] = useState(section === 'rss')
  const hasFilters = Boolean(filter.query.trim() || [category, tag, tracker].some((value) => value !== null))
  const { dl_info_speed, up_info_speed } = snapshot.server

  useEffect(() => { if (section === 'rss') setRssVisited(true) }, [section])
  useEffect(() => { if (section === 'list') centerStatus(activeStatus.current) }, [state, section])

  useEffect(() => {
    if (!ready) return
    const url = new URL(window.location.href)
    const magnet = url.searchParams.get('magnet')
    if (!magnet) return
    initialLink.current = magnet
    url.searchParams.delete('magnet')
    history.replaceState(history.state, '', url)
    openPanel({ kind: 'add' })
  }, [ready, openPanel])

  function openAdd(link = '') {
    initialLink.current = link
    openPanel({ kind: 'add' })
  }

  function resetList() {
    setLimit(batchSize)
    if (list.current) list.current.scrollTop = 0
  }

  function updateFilter(next) {
    setFilter((current) => ({ ...current, ...next }))
    setSelection((current) => current && new Set())
    resetList()
  }

  function toggle(hash) {
    setSelection((current) => {
      const next = new Set(current)
      if (!next.delete(hash)) next.add(hash)
      return next
    })
  }

  function switchSection(next) {
    if (next === section || writing) return
    if (next === 'list') closeTab()
    else openTab(next, section !== 'list')
  }

  function actOnTorrents(key, ids, scopeSize = ids.length, fromMenu = false) {
    if (writing || !ids.length) return
    const command = commands[key]
    if (scopeSize !== 1 || ids.length !== 1 || !command || command.field || command.danger) {
      const editsOptions = command?.field || key === 'setCategory'
      openOperation({ key, ids }, fromMenu && !editsOptions)
      return
    }
    const target = snapshot.torrents[ids[0]]
    if (!target) return

    void submit(async () => {
      try {
        await runTorrentCommand(key, [target])
      } catch (error) {
        if (isSessionExpired(error)) throw error
        Toast.show({ icon: 'fail', content: errorText(error, t) })
        return
      }
      refresh()
      if (fromMenu) closeMenu()
      Toast.show(t('transfers.actionSubmitted', { action: t(command.name), count: 1 }))
    })
  }

  const loading = connection.loading && !rows.length
  const panelTitles = { filters: 'transfers.filterAndSort', add: 'transfers.addTorrent', detail: 'transfers.transferDetails' }
  return <div className={styles.app}>
    <div className={styles.home}>
      <header className={styles.top} hidden={section === 'rss'}>
        <div>
          <h1><Button className={styles.brand} fill="none" aria-label={t('interface.reloadQbittorrentPage')} onClick={() => window.location.reload()}>
            <img src="./qbittorrent-tray.svg" width="28" height="28" alt="" />qBittorrent
          </Button></h1>
          {section === 'list' && <div className={styles.live} aria-label={t('monitoring.liveTransferRates')}>
            {[[dl_info_speed, ArrowDownOutlined, 'monitoring.download'], [up_info_speed, ArrowUpOutlined, 'monitoring.upload']].map(([rate, Icon, label]) =>
              <span key={label} aria-label={t(label)}><Icon aria-hidden="true" />{' '}
                <span data-rate-active={Number.isFinite(rate) && rate > 0}>{formatSpeed(rate)}</span>
              </span>)}
          </div>}
        </div>
        {section === 'list' && <Button color="primary" className={styles.add} disabled={!ready || writing}
          onClick={() => openAdd()}><PlusOutlined aria-hidden="true" /> {t('common.add')}</Button>}
      </header>
      <div className={styles.tabContent}>
        <div className={styles.torrentPage} hidden={section !== 'list'}>
          <div className={styles.statusRow}>
            <div className={styles.statusTabs} role="group" aria-label={t('transfers.filterByStatus')}>
              {statusFilters.map((status) => <button type="button" key={status} aria-pressed={state === status}
                ref={state === status ? activeStatus : null} onClick={(event) => {
                  if (state === status) centerStatus(event.currentTarget)
                  else updateFilter({ state: status })
                }}>{t('transfers.status.' + status)} <span>{counts.status[status]}</span></button>)}
            </div>
            <Button className={styles.filterTrigger} color="primary" fill={hasFilters ? 'solid' : 'outline'}
              aria-label={t('transfers.filterAndSort')} aria-haspopup="dialog" onClick={() => openPanel({ kind: 'filters' })}><FilterOutlined /></Button>
          </div>
          <div className={styles.listHead}>
            <div className={styles.listSummary} data-selecting={Boolean(selection)}>
              <span>{selection ? t('transfers.selectionSummary', { count: selected.length }) : t('transfers.visibleCount', { shown: ordered.length, total: rows.length })}</span>
              <div className={styles.listButtons} role="group" aria-label={t(selection ? 'transfers.actionsForSelection' : 'transfers.actionsForAllTransfers')}>
                {quickActions.map(([key, Icon, eligible]) => <Button key={key} fill="none" size="small"
                  aria-label={t(commands[key].name)} disabled={!ready || writing || !targets.some(eligible)}
                  onClick={() => actOnTorrents(key, targets.filter(eligible).map(({ hash }) => hash), targets.length)}><Icon /></Button>)}
              </div>
            </div>
            <div className={styles.listButtons}>
              {selection && <Button fill="none" size="small" onClick={() => setSelection(new Set(ordered.map(({ hash }) => hash)))}>{t('common.selectAll')}</Button>}
              {selected.length > 0 && <Button fill="none" size="small" onClick={() => setSelection(new Set())}>{t('common.cancel')}</Button>}
              <Button fill="none" size="small" onClick={() => setSelection(selection ? null : new Set())}>{t(selection ? 'common.done' : 'common.select')}</Button>
            </div>
          </div>
          {connection.error && <MobileNotice error={connection.error} retry={refresh} retryText={t('monitoring.reconnect')} />}
          <main className={styles.listScroll} ref={list}>
            <PullToRefresh onRefresh={refresh}>
              {loading ? <MobileLoading /> : ordered.length ? <ol className={styles.transfers} role="list">
                {ordered.slice(0, limit).map((row, index) => <TransferRow key={row.hash} row={row} position={index + 1}
                  selectionEvents={rowEvents(row.hash)} hosts={trackerIndex.byTorrent.get(row.hash)} selecting={Boolean(selection)} selected={Boolean(selection?.has(row.hash))}
                  toggle={() => toggle(row.hash)} open={() => openPanel({ kind: 'detail', id: row.hash })}
                  actions={() => openMenu([row.hash])} />)}
              </ol> : !connection.error && <MobileEmpty>{t(rows.length ? 'transfers.noMatchingTorrents' : 'transfers.noTorrentsYet')}</MobileEmpty>}
              {section === 'list' && ordered.length > limit && <InfiniteScroll hasMore threshold={120}
                loadMore={async () => setLimit((count) => count + batchSize)} aria-hidden="true">{null}</InfiniteScroll>}
            </PullToRefresh>
          </main>
          {selection && <div className={styles.selectionBar}><Button color="primary" block disabled={!selected.length || writing}
            onClick={() => openMenu(selected.map(({ hash }) => hash))}>{t('transfers.actionsForSelection')} ({selected.length})</Button></div>}
        </div>
        {(rssVisited || section === 'rss') && <div className={styles.tabContent} hidden={section !== 'rss'}>
          <MobileLazy><Rss active={section === 'rss'} onAdd={openAdd} /></MobileLazy>
        </div>}
        {section === 'stats' && <MobileLazy><Statistics /></MobileLazy>}
        {section === 'settings' && <MobileLazy><Settings /></MobileLazy>}
      </div>
      <TabBar activeKey={section} safeArea onChange={switchSection}>
        <TabBar.Item key="list" icon={<AppstoreOutlined />} title={t('transfers.torrents')} />
        <TabBar.Item key="rss" icon={<ReadOutlined />} title={t('rss.shortName')} />
        <TabBar.Item key="stats" icon={<BarChartOutlined aria-hidden="true" />} title={t('monitoring.statistics')} />
        <TabBar.Item key="settings" icon={<SettingOutlined />} title={t('common.settings')} />
      </TabBar>
    </div>
    {panel && <MobileLazy key={panel.kind} title={t(panelTitles[panel.kind])} close={closePanel}>
      {panel.kind === 'filters' && <Filters {...{ filter, counts, sort, updateFilter }} close={closePanel}
        setSort={(next) => { saveSort(next); resetList() }} />}
      {panel.kind === 'add' && <Add close={closePanel} initialLink={initialLink.current} />}
      {panel.kind === 'detail' && <Details row={snapshot.torrents[panel.id]} close={closePanel}
        openActions={() => openMenu([panel.id])} onAction={(key) => actOnTorrents(key, [panel.id])} />}
    </MobileLazy>}
    {menu && <MobileLazy title={t('transfers.transferActions')} close={closeMenu} visible={!operation}>
      <Menu ids={menu} close={closeMenu} visible={!operation} onAction={(key, ids) => actOnTorrents(key, ids, menu.length, true)} />
    </MobileLazy>}
    {operation && <MobileLazy title={t(commands[operation.key]?.name ?? 'transfers.setCategory')} close={closeOperation}>
      <Operations key={operation.key} operation={operation} close={closeOperation} />
    </MobileLazy>}
  </div>
}
