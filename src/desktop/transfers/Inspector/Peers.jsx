import { CopyOutlined, PlusOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import { useState } from 'react'
import { post } from '../../../common/api/client.js'
import { copyText } from '../../../common/browser/files.js'
import { formatSpeed, percent } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { DataTable } from '../../components/DataTable.jsx'
import { IconButton } from '../../components/IconButton.jsx'
import ResourceStatus from '../../components/ResourceStatus.jsx'
import InspectorDialog from './InspectorDialog.jsx'

export default function Peers({ hash, resource }) {
  const { t } = useTranslation()
  const [dialog, setDialog] = useState(null)
  return <>
    <div className="inline-toolbar"><Button icon={<PlusOutlined aria-hidden="true" />} onClick={() => setDialog({
      title: t('transfers.addPeers'), field: t('transfers.peerAddressHint'), multiline: true,
      write: (input) => post('torrents/addPeers', { hashes: hash, peers: input.split(/\s+/).join('|') }),
    })}>{t('transfers.addPeers')}</Button></div>
    <ResourceStatus resource={resource} />
    {resource.data && <DataTable rowKey="id" dataSource={resource.data} empty={t('transfers.noConnectedPeers')} columns={[
      { title: t('common.address'), dataIndex: 'id' },
      { title: t('transfers.country'), dataIndex: 'country', render: (country) => country || '—' },
      { title: t('transfers.client'), dataIndex: 'client', render: (client) => client || '—' },
      { title: t('common.progress'), dataIndex: 'progress', align: 'right', render: percent },
      { title: t('monitoring.downloadSpeed'), dataIndex: 'dl_speed', align: 'right', render: formatSpeed },
      { title: t('monitoring.uploadSpeed'), dataIndex: 'up_speed', align: 'right', render: formatSpeed },
      { title: t('common.actions'), key: 'actions', render: (_, { id }) => <div className="inline-actions">
        <IconButton icon={CopyOutlined} size="small" label={t('transfers.copyPeerAddress')}
          onClick={() => void copyText(id, t('transfers.copyPeerAddress'))} />
        <Button type="link" size="small" danger onClick={() => setDialog({
          title: t('transfers.permanentlyBanPeer'), description: id, danger: true,
          write: () => post('transfer/banPeers', { peers: id }),
        })}>{t('transfers.ban')}</Button>
      </div> },
    ]} />}
    {dialog && <InspectorDialog dialog={dialog} onClose={() => setDialog(null)} onDone={resource.reload} />}
  </>
}
