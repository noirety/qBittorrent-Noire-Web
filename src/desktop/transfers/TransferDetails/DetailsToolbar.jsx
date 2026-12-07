import { CaretDownFilled, CaretUpFilled } from '@ant-design/icons'
import Spin from 'antd/es/spin'
import { useTranslation } from 'react-i18next'
import { IconButton } from '../../components/IconButton.jsx'
import { ListPagination } from '../../components/ListPagination.jsx'
import { Tabs } from '../../components/Tabs.jsx'
import './DetailsToolbar.css'

const detailTabs = [
  ['overview', 'transfers.overview'], ['trackers', 'transfers.tracker'], ['peers', 'transfers.peers'],
  ['webseeds', 'transfers.webSeeds'], ['files', 'transfers.content'], ['options', 'transfers.options'],
]
export default function DetailsToolbar({ detailOpen, setDetailOpen, detailTab, onDetailTab, focused, narrow, pagination }) {
  const { t } = useTranslation()
  return <div className="detail-toolbar">
    <div className="detail-toggle-wrap">
      <IconButton className="detail-toggle" icon={detailOpen ? CaretDownFilled : CaretUpFilled}
        label={detailOpen ? t('transfers.collapseDetails') : t('transfers.expandDetails')} disabled={!focused && !detailOpen}
        aria-expanded={detailOpen} onClick={() => setDetailOpen(!detailOpen)} />
      {detailOpen && <span className="detail-loading" role="status" aria-label={t('common.loading')}><Spin size="small" /></span>}
    </div>
    <Tabs items={detailTabs.map(([key, label]) => [key, t(label)])} value={detailOpen ? detailTab : ''}
      onChange={onDetailTab} label={t('transfers.transferDetails')} />
    <ListPagination label={t('transfers.transferListPagination')} narrow={narrow} {...pagination} />
  </div>
}
