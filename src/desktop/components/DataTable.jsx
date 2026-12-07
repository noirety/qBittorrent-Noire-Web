import AntEmpty from 'antd/es/empty'
import Table from 'antd/es/table'
import { useTranslation } from 'react-i18next'

export function Empty({ children }) {
  const { t } = useTranslation()
  return <AntEmpty image={AntEmpty.PRESENTED_IMAGE_SIMPLE} description={children ?? t('common.noDataToDisplay')} />
}

export function DataTable({ empty, ...props }) {
  return <Table size="small" className="data-table" pagination={false} scroll={{ x: 'max-content' }}
    locale={{ emptyText: <Empty>{empty}</Empty> }} {...props} />
}
