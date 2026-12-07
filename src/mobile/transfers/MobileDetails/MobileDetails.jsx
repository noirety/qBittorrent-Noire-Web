import { Button, ProgressBar, Tabs, Tag } from 'antd-mobile'
import { useState } from 'react'
import { formatBytes } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { torrentStatus } from '../../../common/transfers/transferStatus.js'
import { useInspectorResources } from '../../../common/transfers/useInspectorResources.js'
import { MobileEmpty, MobileLoading } from '../../components/Feedback.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import { Files, Options, Overview, Peers, Trackers, WebSeeds } from './Panels.jsx'
import styles from './MobileDetails.module.css'

const detailTabs = [
  ['overview', 'transfers.overview', Overview], ['files', 'transfers.files', Files], ['peers', 'transfers.peers', Peers],
  ['trackers', 'transfers.tracker', Trackers], ['webseeds', 'transfers.webSeeds', WebSeeds], ['options', 'transfers.options', Options],
]

function DetailsContent({ row, openActions, onAction }) {
  const { t } = useTranslation()
  const { workspace, writing } = useMobileWorkspace()
  const [tab, setTab] = useState('overview')

  const resources = useInspectorResources(row.hash, tab, { includePieces: false })
  const status = torrentStatus(row)
  const Panel = detailTabs.find(([key]) => key === tab)[2]

  return <>
    <header className={styles.detailHeader}>
      <h2>{row.name}</h2>
      <div><Tag color={status === 'errored' ? 'danger' : status === 'seeding' ? 'success' : 'primary'}>
        {t('transfers.status.' + status)}
      </Tag><span>{formatBytes(row.size ?? row.total_size)}</span>
        <Button fill="outline" size="small" disabled={writing || Boolean(workspace.connection.error)} onClick={openActions}>{t('transfers.transferActions')}</Button>
      </div>
      <div role="progressbar" aria-label={t(status === 'checking' ? 'transfers.verificationProgress' : 'transfers.progress')} aria-valuenow={(row.progress || 0) * 100}>
        <ProgressBar percent={(row.progress || 0) * 100} text />
      </div>
    </header>
    <Tabs activeKey={tab} onChange={setTab}>
      {detailTabs.map(([key, title]) => <Tabs.Tab key={key} title={t(title)} />)}
    </Tabs>
    <div className={styles.detailContent} key={tab}>
      <Panel {...{ row, onAction }} resource={resources[tab]} />
    </div>
  </>
}

export default function MobileDetails({ row, close, openActions, onAction }) {
  const { t } = useTranslation()
  const { workspace } = useMobileWorkspace()
  return <MobilePage title={t('transfers.transferDetails')} close={close} className={styles.detailPage}>
    {row ? <DetailsContent key={row.hash} {...{ row, openActions, onAction }} />
      : workspace.connection.loading ? <MobileLoading /> : <MobileEmpty>{t('transfers.torrentRemoved')}</MobileEmpty>}
  </MobilePage>
}
