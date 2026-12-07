import { redact } from '../../../common/api/client.js'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../components/DataTable.jsx'
import ResourceStatus from '../../components/ResourceStatus.jsx'

export default function WebSeeds({ resource }) {
  const { t } = useTranslation()
  return <>
    <ResourceStatus resource={resource} />
    {resource.data && <DataTable rowKey="url" dataSource={resource.data} empty={t('transfers.noWebSeeds')}
      columns={[{ title: t('transfers.webSeeds'), dataIndex: 'url', render: redact }]} />}
  </>
}
