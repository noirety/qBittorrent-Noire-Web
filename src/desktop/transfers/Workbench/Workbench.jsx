import AntApp from 'antd/es/app'
import Button from 'antd/es/button'
import Grid from 'antd/es/grid'
import Layout from 'antd/es/layout'
import { Suspense, lazy, useCallback, useEffect, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../../common/i18n/MessageError.js'
import { usePreference } from '../../../common/workspace/usePreference.js'

import { Loading, Notice } from '../../components/Feedback.jsx'
import StatusBar from '../../monitoring/Footer/StatusBar.jsx'
import { columns, defaultColumns } from '../TransferTable/columns.jsx'
import TransferView from '../TransferView.jsx'
import ContextMenu, { menuAnchor } from './TransferMenu/ContextMenu.jsx'
import { menuEntries } from './TransferMenu/menuEntries.js'
import { useTransferActions } from './useTransferActions.js'
import WorkbenchDialogs from './WorkbenchDialogs.jsx'
import WorkbenchHeader from './WorkbenchHeader.jsx'
import './Workbench.css'

const Inspector = lazy(() => import('../Inspector/Inspector.jsx'))
const RssPage = lazy(() => import('../../rss/RssPage.jsx'))
const MobileNav = lazy(() => import('../../responsive/NarrowNavigation.jsx').then((module) => ({ default: module.MobileNav })))
const tabs = [['transfer', 'transfers.title'], ['rss', 'rss.shortName']]

export default function Workbench({ onExpired, mode, setMode, workspace, locations, openMobile }) {
  const { t } = useTranslation()
  const localizedTabs = tabs.map(([key, label]) => [key, t(label)])
  const { message } = AntApp.useApp()
  const narrow = Grid.useBreakpoint().md === false
  const [tab, setTab] = useState('transfer')
  const [columnPreferences, setColumnPreferences] = usePreference('columns', { visible: defaultColumns })
  const shownColumns = Array.isArray(columnPreferences)
    ? [...columnPreferences, 'save_path'] : columnPreferences.visible
  const [columnWidths, setColumnWidths] = usePreference('column-widths', {})
  const [selected, setSelected] = useState(new Set())
  const [focus, setFocus] = useState(null)
  const [detailOpen, setDetailOpen] = useState(false)
  const [detailTab, setDetailTab] = useState('overview')
  const [dialog, setDialog] = useState(null)
  const [removedGroup, setRemovedGroup] = useState(null)
  const [menu, setMenu] = useState(null)

  useEffect(() => {
    setSelected((old) => {
      const remaining = Array.from(old).filter((hash) => Object.hasOwn(workspace.snapshot.torrents, hash))
      return remaining.length === old.size ? old : new Set(remaining)
    })
  }, [workspace.snapshot.torrents])

  const closeDialog = useCallback(() => setDialog(null), [])
  const closeMenu = useCallback(() => setMenu(null), [])
  const change = (text) => { workspace.refresh(); if (text) void message.success(text) }
  const openAdd = (mode, initialLink) => setDialog({ kind: 'add', mode, initialLink })
  const row = workspace.snapshot.torrents[focus]
  const { categories, tagNames } = workspace
  const enabledColumns = columns.filter((column) => column.key === 'name' || shownColumns.includes(column.key))
  const setFocused = (hash, open) => { setFocus(hash); if (open) setDetailOpen(true) }

  const { action, exportTorrents, assignCategory } = useTransferActions(workspace.snapshot.torrents, setDialog, change)

  function openMenu(event, current) {
    const targets = selected.has(current.hash) ? workspace.rows.filter((item) => selected.has(item.hash)) : [current]
    setFocused(current.hash, false)
    setMenu({ ...menuAnchor(event), targets, row: current })
  }

  function groups(event, group, targets) {
    setMenu({ ...menuAnchor(event), group, targets })
  }

  const connectionNotice = workspace.connection.error && <div className="connection-banner"><Notice error action={
    <Button onClick={workspace.refresh}>{t('monitoring.reconnect')}</Button>
  }>{t('monitoring.staleData', { error: errorText(workspace.connection.error, t) })}</Notice></div>

  return <Layout className="app">
    <WorkbenchHeader {...{ tab, setTab, narrow, openAdd, setDialog, mode, setMode, openMobile }} tabs={localizedTabs} />
    <Layout.Content className="main-view">
      {tab !== 'transfer' && connectionNotice}
      <TransferView {...{ workspace, selected, setSelected, detailOpen, setDetailOpen, detailTab, removedGroup }} focused={row?.hash}
        activeColumns={enabledColumns} columnWidths={columnWidths} setColumnWidths={setColumnWidths}
        connectionNotice={connectionNotice} onColumns={() => setDialog({ kind: 'columns' })} hidden={tab !== 'transfer'} narrow={narrow}
        onFocus={setFocused} onDetailTab={(key) => { if (row) { setDetailTab(key); setDetailOpen(true) } }}
        onAction={action} onMenu={openMenu} onGroup={groups} onManage={(kind) => setDialog({ kind })}
        inspector={tab === 'transfer' && <Suspense fallback={<span hidden data-inspector-loading />}><Inspector key={row?.hash} row={row} tab={detailTab}
          onChanged={change} onAction={action} /></Suspense>} />
      <Suspense fallback={<Loading />}>
        {tab === 'rss' && <RssPage narrow={narrow} onAdd={(link) => openAdd('link', link)}
          onSettings={() => setDialog({ kind: 'settings', section: 'rss' })} />}
      </Suspense>
    </Layout.Content>
    <StatusBar workspace={workspace} onSettings={() => setDialog({ kind: 'settings', section: 'speed' })} onChange={change} />
    {narrow && <Suspense fallback={null}><MobileNav items={localizedTabs} tab={tab} onChange={setTab} /></Suspense>}
    {menu && <ContextMenu menu={menu} narrow={narrow} onClose={closeMenu} entries={menuEntries(menu, {
      t, action, setDialog, assignCategory, exportTorrents, categories, tagNames, queueing: workspace.snapshot.server.queueing,
    })} />}
    <WorkbenchDialogs {...{ dialog, setDialog, workspace, categories, tagNames, closeDialog, change, setRemovedGroup,
      shownColumns, setColumnPreferences, setColumnWidths, onExpired, locations }} />
  </Layout>
}
