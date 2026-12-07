import { CopyOutlined, DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import Flex from 'antd/es/flex'
import Tag from 'antd/es/tag'
import Typography from 'antd/es/typography'
import { useState } from 'react'
import { editTorrentTracker, post, redact } from '../../../common/api/client.js'
import { copyText } from '../../../common/browser/files.js'
import { formatCount } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../components/DataTable.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import ResourceStatus from '../../components/ResourceStatus.jsx'
import InspectorDialog from './InspectorDialog.jsx'

const trackerStatuses = [
  ['transfers.disabled', 'idle'], ['transfers.notContacted', 'idle'], ['transfers.working', 'seeding'],
  ['transfers.updating', 'downloading'], ['transfers.announceFailed', 'errored'], ['transfers.trackerError', 'errored'], ['transfers.unreachable', 'errored'],
]

function TrackerStatus({ status }) {
  const { t } = useTranslation()
  const [label, tone] = trackerStatuses[status] ?? ['common.unknown', 'idle']
  return <Tag className="status-tag" data-status={tone}>{t(label)}</Tag>
}

export default function Trackers({ hash, resource, onChanged }) {
  const { t } = useTranslation()
  const [dialog, setDialog] = useState(null)
  const counts = [['num_peers', t('transfers.peers')], ['num_seeds', t('transfers.seeds')], ['num_leeches', t('transfers.leechers')]]
  return <>
    <div className="inline-toolbar"><Button icon={<PlusOutlined aria-hidden="true" />} onClick={() => setDialog({
      title: t('transfers.addTracker'), field: t('transfers.trackerUrlsOnePerLine'), multiline: true,
      write: (urls) => post('torrents/addTrackers', { hash, urls }),
    })}>{t('transfers.addTracker')}</Button></div>
    <ResourceStatus resource={resource} />
    {resource.data && <DataTable className="data-table tracker-table" rowKey="url" dataSource={resource.data}
      scroll={undefined} columns={[
      { title: t('transfers.tracker'), dataIndex: 'url', className: 'tracker-address', render: (url, item) => <>
        {url}
        <div className="tracker-compact-details">
          <Flex wrap="wrap" align="center" gap="4px 8px">
            <TrackerStatus status={item.status} />
            {counts.map(([key, label]) => <Typography.Text key={key} type="secondary">{label} {formatCount(item[key])}</Typography.Text>)}
          </Flex>
          {item.msg && <Typography.Text type="secondary">{redact(item.msg)}</Typography.Text>}
        </div>
      </> },
      { title: t('common.status'), dataIndex: 'status', className: 'tracker-detail-column tracker-status',
        render: (status) => <TrackerStatus status={status} /> },
      ...counts.map(([dataIndex, title]) => ({
        title, dataIndex, align: 'end', className: 'tracker-detail-column tracker-count', render: formatCount,
      })),
      { title: t('common.message'), dataIndex: 'msg', className: 'tracker-detail-column tracker-message', render: (msg) => redact(msg) || '—' },
      { title: t('common.actions'), key: 'actions', className: 'tracker-actions', render: (_, item) => !item.url.startsWith('**') && <Flex gap={2}>
        <IconButton icon={EditOutlined} size="small" label={t('transfers.editTracker')} onClick={() => setDialog({
          title: t('transfers.editTracker'), field: t('transfers.trackerUrl'), value: item.url,
          write: (newUrl) => editTorrentTracker(hash, item.url, newUrl),
        })} />
        <IconButton icon={CopyOutlined} size="small" label={t('transfers.copyTrackerUrl')} onClick={() => void copyText(item.url, t('transfers.copyTrackerUrl'))} />
        <IconButton icon={DeleteOutlined} size="small" label={t('transfers.removeTracker')} danger onClick={() => setDialog({
          title: t('transfers.removeTracker'), description: redact(item.url), danger: true,
          write: () => post('torrents/removeTrackers', { hash, urls: item.url }),
        })} />
      </Flex> },
    ]} />}
    {dialog && <InspectorDialog dialog={dialog} onClose={() => setDialog(null)} onDone={() => { resource.reload(); onChanged() }} />}
  </>
}
