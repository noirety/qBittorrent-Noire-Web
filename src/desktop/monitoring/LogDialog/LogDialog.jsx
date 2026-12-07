import { ReloadOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import Checkbox from 'antd/es/checkbox'
import Pagination from 'antd/es/pagination'
import Tag from 'antd/es/tag'
import { useMemo, useRef, useState } from 'react'
import { redact } from '../../../common/api/client.js'
import { date } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { initialLogFilter, logLevels, logPageSizes, logSeverity, useLogStream } from '../../../common/workspace/useLogStream.js'
import { DataTable } from '../../components/DataTable.jsx'
import { Notice } from '../../components/Feedback.jsx'
import { Modal } from '../../components/Modal.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import './LogDialog.css'

const severityColor = { 2: 'processing', 4: 'warning', 8: 'error' }
const logColumns = (t, language) => {
  const timeColumn = { title: t('common.time'), dataIndex: 'timestamp', width: 175, render: (seconds) => date(seconds, language) }
  return {
    main: [timeColumn,
      { title: t('monitoring.level'), dataIndex: 'type', width: 84, render: (type) => <Tag color={severityColor[type]}>
        {logSeverity[type] ? t(logSeverity[type]) : type}
      </Tag> },
      { title: t('common.message'), dataIndex: 'message', className: 'log-message', render: redact },
    ],
    peers: [timeColumn,
      { title: 'IP', dataIndex: 'ip', width: 190 },
      { title: t('monitoring.banned'), dataIndex: 'blocked', width: 100, render: (blocked) => blocked ? t('common.yes') : t('common.no') },
      { title: t('common.reason'), dataIndex: 'reason', className: 'log-message', render: (reason) => redact(reason) || '—' },
    ],
  }
}

function LogStream({ type, filter, active, levelFilters, pageSize, setPageSize }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const scrollArea = useRef(null)
  const [follow, setFollow] = useState(true)
  const [position, setPosition] = useState({ filter, offset: 0 })
  const { data: entries, error, reload, reset } = useLogStream(type, filter, active && follow)
  const pageOffset = position.filter === filter ? position.offset : 0
  const count = entries?.length ?? 0
  const currentPage = Math.min(Math.floor(pageOffset / pageSize) + 1, Math.max(1, Math.ceil(count / pageSize)))
  const pageEnd = count - (currentPage - 1) * pageSize
  const loading = !entries && !error
  const table = useMemo(() => (
    <DataTable rowKey="id" dataSource={entries?.slice(Math.max(0, pageEnd - pageSize), pageEnd).reverse()}
      columns={logColumns(t, language)[type]} tableLayout="fixed" scroll={undefined}
      loading={{ spinning: loading, delay: 200 }} empty={t('monitoring.noLogEntries')} />
  ), [entries, pageEnd, pageSize, language, t, type, loading])

  function changePage(next, size = pageSize) {
    setPosition({ filter, offset: size === pageSize ? (next - 1) * size : 0 })
    if (size !== pageSize) setPageSize(size)
    scrollArea.current.scrollTop = 0
  }

  function reread() {
    changePage(1)
    reset()
  }

  return <div className="log-stream" hidden={!active}>
    <div className="log-toolbar">
      <div className="log-level-filters" role="group" aria-label={t('monitoring.logLevels')} aria-hidden={type === 'peers'}>
        {levelFilters}
      </div>
      <div className="log-refresh">
        <Checkbox checked={follow} onChange={(event) => setFollow(event.target.checked)}>{t('common.autoRefresh')}</Checkbox>
        <Button size="small" icon={<ReloadOutlined aria-hidden="true" />} onClick={reread}>{t('common.reload')}</Button>
      </div>
    </div>
    <div className="log-table-scroll" ref={scrollArea} tabIndex={0} role="region"
      aria-label={t(type === 'main' ? 'monitoring.mainLog' : 'monitoring.peerLog')}>
      {error && <Notice error action={<Button size="small" onClick={reload}>{t('common.retry')}</Button>}>{error}</Notice>}
      {table}
    </div>
    <div className="log-footer">
      <span className="muted">{t('monitoring.recentLogCount', { count })}</span>
      <nav aria-label={t('monitoring.logPagination')}>
        <Pagination size="small" current={currentPage} pageSize={pageSize} total={count}
          pageSizeOptions={logPageSizes} showSizeChanger={{ 'aria-label': t('monitoring.logEntriesPerPage'), showSearch: false, placement: 'topRight' }}
          showLessItems onChange={changePage} />
      </nav>
    </div>
  </div>
}

export default function LogDialog({ onClose }) {
  const { t } = useTranslation()
  const [type, setType] = useState('main')
  const [pageSize, setPageSize] = useState(20)
  const [filter, setFilter] = useState(initialLogFilter)
  const levelFilters = Object.entries(logLevels).map(([key, title]) => (
    <Checkbox key={key} checked={filter[key]}
      onChange={(event) => setFilter((previous) => ({ ...previous, [key]: event.target.checked }))}>{t(title)}</Checkbox>
  ))
  return <Modal title={t('monitoring.logs')} onClose={onClose} large>
    <div className="log-dialog">
      <Tabs className="log-tabs" label={t('monitoring.logType')} items={ [['main', t('monitoring.mainLog')], ['peers', t('monitoring.peerLog')]] } value={type} onChange={setType} />
      <LogStream type="main" filter={filter} active={type === 'main'}
        levelFilters={levelFilters} pageSize={pageSize} setPageSize={setPageSize} />
      <LogStream type="peers" active={type === 'peers'} levelFilters={levelFilters}
        pageSize={pageSize} setPageSize={setPageSize} />
    </div>
  </Modal>
}
