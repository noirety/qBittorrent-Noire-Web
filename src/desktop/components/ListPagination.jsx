import Pagination from 'antd/es/pagination'
import Select from 'antd/es/select'
import { useTranslation } from 'react-i18next'
import { pageSizes } from '../../common/workspace/useListPagination.js'
import './ListPagination.css'

export function ListPagination({ label, narrow, current, setPage, pageSize, total, changePageSize }) {
  const { t } = useTranslation()
  return <nav className="list-pagination" aria-label={label}>
    <div className="list-page-controls">
      <Pagination size="small" current={current} pageSize={pageSize} total={total} showSizeChanger={false}
        showLessItems showTotal={narrow ? undefined : (total) => t('common.totalEntries', { total })} onChange={(next) => setPage(next)} />
    </div>
    <Select className="list-page-size" size="small" placement="topRight" aria-label={t('transfers.transfersPerPage')} value={pageSize}
      popupMatchSelectWidth={false} styles={{ root: { paddingInline: 4 } }}
      options={pageSizes.map((value) => ({ value, label: t('common.entriesPerPage', { count: value }) }))} onChange={changePageSize} />
  </nav>
}
