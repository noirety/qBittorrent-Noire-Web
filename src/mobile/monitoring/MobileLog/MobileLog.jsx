import { ReloadOutlined } from '@ant-design/icons'
import { Button, Checkbox, List, Tabs, Tag } from 'antd-mobile'
import { useRef, useState } from 'react'
import { redact } from '../../../common/api/client.js'
import { date } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { initialLogFilter, logLevels, logSeverity, useLogStream } from '../../../common/workspace/useLogStream.js'
import { MobileEmpty, MobileResource } from '../../components/Feedback.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import styles from './MobileLog.module.css'

const severityColor = { 2: 'primary', 4: 'warning', 8: 'danger' }
const pageSize = 10

function LogStream({ type, filter }) {
  const { t, i18n } = useTranslation()
  const language = i18n.resolvedLanguage
  const [follow, setFollow] = useState(true)
  const [page, setPage] = useState(1)
  const list = useRef(null)
  const resource = useLogStream(type, filter, follow)
  const entries = resource.data ?? []
  const last = Math.max(1, Math.ceil(entries.length / pageSize))
  const current = Math.min(page, last)
  const end = entries.length - (current - 1) * pageSize

  function changePage(next) {
    setPage(next)
    list.current.scrollTop = 0
  }

  return <>
    <div className={styles.refresh}>
      <Checkbox checked={follow} onChange={setFollow}>{t('common.autoRefresh')}</Checkbox>
      <Button fill="none" size="small" onClick={() => { changePage(1); resource.reset() }}>
        <ReloadOutlined aria-hidden="true" /> {t('common.reload')}
      </Button>
    </div>
    <section className={styles.logList} ref={list} tabIndex={0} aria-label={t(type === 'main' ? 'monitoring.mainLog' : 'monitoring.peerLog')}>
      <MobileResource resource={resource}>
        {entries.length ? <List className="mobile-card">
          {entries.slice(Math.max(0, end - pageSize), end).reverse().map((entry) => <List.Item key={entry.id}
            description={<div className="mobile-details-stack">
              <time>{date(entry.timestamp, language)}</time>
              {type === 'peers' && entry.reason && <span>{redact(entry.reason)}</span>}
            </div>}>
            {type === 'main'
              ? <><Tag color={severityColor[entry.type]}>{logSeverity[entry.type] ? t(logSeverity[entry.type]) : entry.type}</Tag> {redact(entry.message)}</>
              : <>{entry.ip}{entry.blocked && <> <Tag color="danger">{t('transfers.ban')}</Tag></>}</>}
          </List.Item>)}
        </List> : <MobileEmpty>{t('monitoring.noLogEntries')}</MobileEmpty>}
      </MobileResource>
    </section>
    {entries.length > 0 && <nav className={styles.pagination} aria-label={t('monitoring.logPagination')}>
      <Button fill="outline" size="small" disabled={current === 1} onClick={() => changePage(current - 1)}>{t('common.previousPage')}</Button>
      <span>{t('monitoring.recentLogCount', { count: entries.length })}</span>
      <Button fill="outline" size="small" disabled={current === last} onClick={() => changePage(current + 1)}>{t('common.nextPage')}</Button>
    </nav>}
  </>
}

export default function MobileLog({ close }) {
  const { t } = useTranslation()
  const [type, setType] = useState('main')
  const [filter, setFilter] = useState(initialLogFilter)
  return <MobilePage title={t('monitoring.logs')} close={close} className={styles.logPage}>
    <Tabs activeKey={type} onChange={setType}>
      <Tabs.Tab key="main" title={t('monitoring.mainLog')} />
      <Tabs.Tab key="peers" title={t('monitoring.peerLog')} />
    </Tabs>
    <div className={styles.logBody}>
      {type === 'main' && <div className={styles.levels} role="group" aria-label={t('monitoring.logLevels')}>
        {Object.entries(logLevels).map(([key, label]) => <Button key={key} className={styles.level} fill="outline"
          color={filter[key] ? 'primary' : 'default'} aria-pressed={filter[key]}
          onClick={() => setFilter((previous) => ({ ...previous, [key]: !previous[key] }))}>{t(label)}</Button>)}
      </div>}
      <LogStream key={type === 'main' ? JSON.stringify(filter) : type} type={type} filter={type === 'main' ? filter : undefined} />
    </div>
  </MobilePage>
}
