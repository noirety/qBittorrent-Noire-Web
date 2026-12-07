import { useState } from 'react'
import { useTranslation } from 'react-i18next'
import { useInspectorResources } from '../../../common/transfers/useInspectorResources.js'
import { Empty } from '../../components/DataTable.jsx'
import Files from './Files.jsx'
import Options from './Options.jsx'
import Overview from './Overview.jsx'
import Peers from './Peers.jsx'
import Trackers from './Trackers.jsx'
import WebSeeds from './WebSeeds.jsx'
import './Inspector.css'

function TorrentInspector({ row, tab, onChanged, onAction }) {
  const { t } = useTranslation()
  const { hash } = row
  const resources = useInspectorResources(hash, tab)
  const overview = resources.overview
  const requested = resources[tab]
  const waiting = requested?.data === null && !requested.error
  const [lastVisibleTab, setLastVisibleTab] = useState(null)
  const overviewWaiting = overview.data === null && !overview.error
  if (lastVisibleTab === null && (waiting || overviewWaiting)) return <span hidden data-inspector-loading />

  const visibleTab = waiting ? lastVisibleTab : tab
  if (!waiting && tab !== lastVisibleTab) setLastVisibleTab(tab)
  const switching = visibleTab !== tab
  const showOverview = visibleTab === 'overview'
  const keepOverviewHeight = !showOverview && Boolean(overview.data?.properties)

  const panels = {
    trackers: <Trackers hash={hash} resource={resources.trackers} onChanged={onChanged} />,
    peers: <Peers hash={hash} resource={resources.peers} />,
    webseeds: <WebSeeds resource={resources.webseeds} />,
    files: <Files hash={hash} resource={resources.files} onChanged={onChanged} />,
    options: <Options row={row} onAction={onAction} />,
  }

  return <section className="inspector inspector-content" aria-label={t('transfers.transferDetails')} aria-busy={waiting}>
    <div className="inspector-body">
      {(showOverview || keepOverviewHeight) && <div className="inspector-scroll" aria-hidden={keepOverviewHeight || undefined}
        inert={keepOverviewHeight || switching ? '' : undefined}>
        <Overview row={row} resource={overview} />
      </div>}
      {!showOverview && <div key={visibleTab} className={keepOverviewHeight ? 'inspector-scroll inspector-tab' : 'inspector-scroll'}
        inert={switching ? '' : undefined}>
        {panels[visibleTab]}
      </div>}
    </div>
  </section>
}

export default function Inspector({ row, tab, onChanged, onAction }) {
  const { t } = useTranslation()
  if (!row) return <div className="inspector"><div className="inspector-scroll"><Empty>{t('transfers.selectTransferForDetails')}</Empty></div></div>
  return <TorrentInspector row={row} tab={tab} onChanged={onChanged} onAction={onAction} />
}
