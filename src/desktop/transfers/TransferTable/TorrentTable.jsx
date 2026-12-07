import { MoreOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import ConfigProvider from 'antd/es/config-provider'
import Table from 'antd/es/table'
import { useRef, useState } from 'react'
import { useTranslation } from 'react-i18next'
import { Empty } from '../../components/DataTable.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import ColumnResize from './ColumnResize.jsx'
import VirtualTorrentBody from './VirtualTorrentBody.jsx'
import './TorrentTable.css'

const transferTableTheme = {
  components: {
    Table: {
      headerBorderRadius: 0,
      cellPaddingInlineSM: 6,
    },
  },
}

function TorrentHeaderCell({ resize, children, ...props }) {
  return <th {...props}>{children}{resize && <ColumnResize {...resize} />}</th>
}

const tableComponents = { header: { cell: TorrentHeaderCell } }
const virtualTableComponents = { ...tableComponents, body: { wrapper: VirtualTorrentBody } }
const selectionColumnWidth = 36
const sequenceColumnWidth = 38

export default function TorrentTable({ pageRows, sortedRows, pageOffset, selected, setSelected, focused, onFocus, sort, setSort,
  workspace, activeColumns, columnWidths, setColumnWidths, onMenu, narrow }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const locale = { t, language }
  const [preview, setPreview] = useState(null)
  const virtual = !narrow && pageRows.length > 100
  const widthDraft = useRef(null)
  const selectionAnchor = useRef(null)
  const fixedNameWidth = narrow || preview?.key === 'name' || Number.isFinite(columnWidths.name)
  const widthFor = (column) => {
    if (narrow && column.key === 'name') return 190
    if (preview?.key === column.key) return preview.width
    if (Number.isFinite(columnWidths[column.key])) return columnWidths[column.key]
    return language === 'en-US' ? column.englishWidth ?? column.width : column.width
  }

  function resizeColumn(column, width) {
    widthDraft.current = { key: column.key, width: Math.max(column.min ?? 48, Math.min(880, width)) }
    setPreview(widthDraft.current)
  }

  function finishResize(save) {
    const draft = widthDraft.current
    widthDraft.current = null
    setPreview(null)
    if (save && draft) setColumnWidths((old) => ({ ...old, [draft.key]: draft.width }))
  }

  function selectRow(event, row, openDetails) {
    const hash = row.hash
    if (!event.shiftKey) {
      selectionAnchor.current = hash
      setSelected(new Set([hash]))
      onFocus(hash, openDetails)
      return
    }

    event.preventDefault()
    const end = sortedRows.findIndex((item) => item.hash === hash)
    if (end < 0) return
    const anchor = sortedRows.findIndex((item) => item.hash === selectionAnchor.current)
    const start = anchor < 0 ? end : anchor
    if (anchor < 0) selectionAnchor.current = hash
    const range = sortedRows.slice(Math.min(start, end), Math.max(start, end) + 1)
    setSelected(new Set(range.map((item) => item.hash)))
    onFocus(hash, false)
  }

  let scrollWidth = selectionColumnWidth + sequenceColumnWidth
  const displayed = activeColumns.map((column) => {
    const name = column.key === 'name'
    const preferred = name ? 'ascend' : 'descend'
    const title = t(column.name)
    const width = widthFor(column)
    scrollWidth += width
    return {
      key: column.key,
      title: language === 'en-US' && column.shortLabel ? t(column.shortLabel) : title,
      width: name && !fixedNameWidth ? undefined : width,
      fixed: column.key === 'state' ? 'start' : undefined,
      onHeaderCell: () => ({
        title,
        resize: narrow ? undefined : {
          label: t('transfers.resizeColumn', { column: title }),
          onResize: (next) => resizeColumn(column, next),
          onResizeEnd: finishResize,
        },
      }),
      align: 'left',
      sorter: true,
      sortOrder: sort.key === column.key ? (sort.direction === 1 ? 'ascend' : 'descend') : null,
      sortDirections: [preferred, name ? 'descend' : 'ascend', preferred],
      render: (_, row) => name
        ? <Button type="text" className="torrent-name-button" title={row.name} onClick={(event) => {
          event.stopPropagation()
          selectRow(event, row, true)
        }}>{column.render(row, workspace.trackerIndex, locale)}</Button>
        : column.render ? column.render(row, workspace.trackerIndex, locale) : (row[column.key] || '—'),
    }
  })
  displayed.unshift({ key: 'sequence', title: '#', width: sequenceColumnWidth, align: 'left', fixed: 'start',
    className: 'sequence-cell', render: (_, row, index) => String(pageOffset + index + 1).padStart(2, '0') })
  const menuWidth = 36
  scrollWidth += menuWidth
  displayed.push({
    key: 'actions', title: <span className="sr-only">{t('common.actions')}</span>, width: menuWidth, align: 'center', fixed: 'right',
    className: 'torrent-action-cell',
    render: (_, row) => <IconButton icon={MoreOutlined} size="small" label={t('transfers.openActionsFor', { name: row.name })} onClick={(event) => {
      event.stopPropagation(); onMenu(event, row)
    }} />,
  })

  return <div className={fixedNameWidth ? 'table-scroll fixed-column-widths' : 'table-scroll'}>
    <ConfigProvider theme={transferTableTheme}>
      <Table className="torrent-table" size="small" rowKey="hash" dataSource={pageRows} columns={displayed}
        components={virtual ? virtualTableComponents : tableComponents} tableLayout="fixed" pagination={false} showSorterTooltip={false} scroll={{ x: scrollWidth }}
        loading={workspace.connection.loading}
        locale={{ emptyText: workspace.connection.loading ? null : <Empty>{t('transfers.noMatchingTransfers')}</Empty> }}
        rowSelection={{
          fixed: 'start',
          columnWidth: selectionColumnWidth,
          selectedRowKeys: [...selected], preserveSelectedRowKeys: true,
          getTitleCheckboxProps: () => ({ 'aria-label': t('transfers.selectTransfersOnThisPage') }),
          getCheckboxProps: (row) => ({
            'aria-label': t('transfers.selectName', { name: row.name }),
            onClick: (event) => { if (!event.shiftKey) selectionAnchor.current = row.hash },
          }),
          onChange: (keys) => setSelected(new Set(keys)),
        }}
        rowClassName={(row) => focused === row.hash ? 'row-focused' : ''}
        onRow={(row) => ({
          onMouseDown: (event) => { if (event.shiftKey && event.button === 0) event.preventDefault() },
          onClick: (event) => selectRow(event, row, false),
          onDoubleClick: (event) => { if (!event.shiftKey) onFocus(row.hash, true) },
          onContextMenu: (event) => { event.preventDefault(); onMenu(event, row) },
        })}
        onChange={(_, _filters, sorter) => {
          if (sorter.order) setSort({ key: sorter.columnKey, direction: sorter.order === 'ascend' ? 1 : -1 })
        }}
      />
    </ConfigProvider>
  </div>
}
