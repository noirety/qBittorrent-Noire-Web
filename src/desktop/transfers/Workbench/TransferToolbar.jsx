import {
  CloseOutlined, FilterOutlined, MoreOutlined, PauseOutlined, PlayCircleOutlined, ReloadOutlined,
  SearchOutlined, SettingOutlined,
} from '@ant-design/icons'
import Button from 'antd/es/button'
import Dropdown from 'antd/es/dropdown'
import Input from 'antd/es/input'
import { useTranslation } from 'react-i18next'
import { canPause, canQueue, canResume, commands, queue } from '../../../common/transfers/transferActions.js'
import { IconButton } from '../../components/IconButton.jsx'
import './TransferToolbar.css'

export default function TransferToolbar({ filters, visibleCount, rows, selection, queueing, narrow, sidebarOpen,
  onOpenFilters, onClearSelection, onSearch, onColumns, onAction }) {
  const { t } = useTranslation()
  const scope = selection.length ? selection : rows
  const pauseLabel = t(selection.length ? 'transfers.pauseSelected' : 'transfers.pauseAll')
  const resumeLabel = t(selection.length ? 'transfers.resumeSelected' : 'transfers.resumeAll')
  const reannounceLabel = t(commands.reannounce.name)
  const queued = selection.filter(canQueue)
  const moreActions = queue.map((key) => ({
    key, label: t(commands[key].name), disabled: !queueing || !queued.length,
  }))

  return <header className="transfer-toolbar">
    <div className="transfer-title">
      {narrow && <IconButton icon={FilterOutlined} label={t('transfers.filters')} aria-expanded={sidebarOpen} onClick={onOpenFilters} />}
      <h1>{filters.state === 'all' ? t('transfers.allTransfers') : t('transfers.status.' + filters.state)}</h1>
      <span className="transfer-count" title={t('transfers.resultsAndTotal')}>{visibleCount} / {rows.length}</span>
    </div>
    <div className="transfer-actions">
      <Button size="small" icon={<PauseOutlined aria-hidden="true" />} aria-label={pauseLabel} title={pauseLabel}
        disabled={!scope.some(canPause)} onClick={() => onAction('pause', scope)}>
        <span className="transfer-bulk-label">{pauseLabel}</span>
      </Button>
      <Button size="small" icon={<PlayCircleOutlined aria-hidden="true" />} aria-label={resumeLabel} title={resumeLabel}
        disabled={!scope.some(canResume)} onClick={() => onAction('resume', scope)}>
        <span className="transfer-bulk-label">{resumeLabel}</span>
      </Button>
      <Button size="small" icon={<ReloadOutlined aria-hidden="true" />} aria-label={reannounceLabel} title={reannounceLabel}
        disabled={!selection.length} onClick={() => onAction('reannounce', selection)}>
        <span className="transfer-bulk-label">{reannounceLabel}</span>
      </Button>
      <Dropdown trigger={['click']} menu={{ items: moreActions, onClick: ({ key }) => onAction(key, queued, selection.length) }}>
        <Button size="small" icon={<MoreOutlined aria-hidden="true" />} aria-label={t('transfers.moreBulkActions')} />
      </Dropdown>
      {!!selection.length && <div className="transfer-selection">
        <span className="transfer-selection-count">{t('transfers.selectionSummary', { count: selection.length })}</span>
        <span className="transfer-selection-number" aria-hidden="true">{selection.length}</span>
        <IconButton icon={CloseOutlined} size="small" label={t('transfers.clearSelection')} onClick={onClearSelection} />
      </div>}
    </div>
    <div className="transfer-search">
      <Input className="main-search" type="search" prefix={<SearchOutlined aria-hidden="true" />} allowClear
        placeholder={t('transfers.searchTorrents')} aria-label={t('transfers.searchTransferNames')} value={filters.query}
        onChange={(event) => onSearch(event.target.value)} />
      <IconButton icon={SettingOutlined} label={t('transfers.configureColumns')} onClick={onColumns} />
    </div>
  </header>
}
