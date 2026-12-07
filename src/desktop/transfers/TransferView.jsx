import { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { defaultFilters, filterTorrents, sortTorrents } from '../../common/transfers/transferList.js'
import { useListPagination } from '../../common/workspace/useListPagination.js'
import { usePreference } from '../../common/workspace/usePreference.js'
import Sidebar from './Navigation/Sidebar.jsx'
import DetailsToolbar from './TransferDetails/DetailsToolbar.jsx'
import TorrentTable from './TransferTable/TorrentTable.jsx'
import TransferToolbar from './Workbench/TransferToolbar.jsx'

const MobileFilters = lazy(() => import('../responsive/NarrowNavigation.jsx').then((module) => ({ default: module.MobileFilters })))

export default function TransferView({ workspace, selected, setSelected, focused, onFocus, detailOpen, setDetailOpen,
  detailTab, onDetailTab, inspector, onAction, onMenu, onManage, onGroup, activeColumns, columnWidths, setColumnWidths,
  connectionNotice, onColumns, hidden, narrow, removedGroup }) {
  const { t } = useTranslation()
  const [filters, setFilters] = useState(defaultFilters)
  const [sort, setSort] = usePreference('sort', { key: 'added_on', direction: -1 })
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [trackerSearch, setTrackerSearch] = useState('')
  const { usesSubcategories } = workspace
  useEffect(() => {
    if (!removedGroup) return
    const { key, name } = removedGroup
    setFilters((old) => {
      const active = old[key]
      return active === name || (key === 'category' && usesSubcategories && active?.startsWith(name + '/'))
        ? { ...old, [key]: null } : old
    })
  }, [removedGroup, usesSubcategories])
  const query = useDeferredValue(filters.query)
  const viewFilters = useMemo(() => ({ ...filters, query }), [filters.state, filters.category, filters.tag, filters.tracker, query])
  const visible = useMemo(() => filterTorrents(workspace.rows, viewFilters, workspace.trackerIndex, workspace.usesSubcategories),
    [workspace.rows, viewFilters, workspace.trackerIndex, workspace.usesSubcategories])
  const sorted = useMemo(() => sortTorrents(visible, sort), [visible, sort])
  const { offset, ...pagination } = useListPagination(sorted.length, 'page-size')
  const pageRows = sorted.slice(offset, offset + pagination.pageSize)
  const selection = workspace.rows.filter((row) => selected.has(row.hash))
  const resetPage = (update) => { setFilters(update); pagination.setPage(1) }
  function groupMenu(event, key, value) {
    const targets = filterTorrents(workspace.rows, { ...defaultFilters, [key]: value }, workspace.trackerIndex, workspace.usesSubcategories)
    onGroup(event, { key, value }, targets)
  }

  const closeFilters = () => setSidebarOpen(false)
  const sidebar = <Sidebar {...{ workspace, filters, onManage, trackerSearch, setTrackerSearch, narrow }}
    setFilters={resetPage} onGroup={groupMenu} onClose={narrow ? closeFilters : undefined} />

  return <div className="workbench" hidden={hidden}>
    {narrow ? <Suspense fallback={null}>
      <MobileFilters open={sidebarOpen && !hidden} onClose={closeFilters}>{sidebar}</MobileFilters>
    </Suspense> : sidebar}
    <div className="work-area">
      {connectionNotice}
      <section className="work-panel" aria-label={t('transfers.transferListLabel')}>
        <TransferToolbar {...{ filters, selection, narrow, sidebarOpen, onColumns, onAction }} visibleCount={visible.length}
          rows={workspace.rows} queueing={workspace.snapshot.server.queueing} onOpenFilters={() => setSidebarOpen(true)}
          onClearSelection={() => setSelected(new Set())} onSearch={(query) => resetPage((old) => ({ ...old, query }))} />
        <TorrentTable sortedRows={sorted} {...{ pageRows, selected, setSelected, focused, onFocus, sort, setSort, workspace, activeColumns, columnWidths, setColumnWidths,
          pageOffset: offset, onMenu, narrow }} />
        <DetailsToolbar {...{ detailOpen, setDetailOpen, detailTab, onDetailTab, focused, narrow, pagination }} />
        {detailOpen && inspector}
      </section>
    </div>
  </div>
}
