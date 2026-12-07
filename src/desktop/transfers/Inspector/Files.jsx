import { MessageError } from '../../../common/i18n/MessageError.js'
import { DownOutlined, FileOutlined, FolderOutlined, RightOutlined } from '@ant-design/icons'
import Button from 'antd/es/button'
import Select from 'antd/es/select'
import { useMemo, useState } from 'react'
import { post } from '../../../common/api/client.js'
import { formatBytes, percent } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { fileTree, visibleFiles } from '../../../common/transfers/fileTree.js'
import { useSubmit } from '../../../common/workspace/useSubmit.js'
import { DataTable } from '../../components/DataTable.jsx'
import { Notice } from '../../components/Feedback.jsx'
import { choiceOptions } from '../../components/formOptions.js'
import { IconButton } from '../../components/IconButton.jsx'
import ResourceStatus from '../../components/ResourceStatus.jsx'
import InspectorDialog from './InspectorDialog.jsx'

const priorityOptions = [[0, 'transfers.doNotDownload'], [1, 'transfers.normal'], [6, 'transfers.high'], [7, 'transfers.maximum']]

export default function Files({ hash, resource, onChanged }) {
  const { t } = useTranslation()
  const [closedFolders, setClosedFolders] = useState(new Set())
  const [dialog, setDialog] = useState(null)
  const { busy, error, submit } = useSubmit()
  const tree = useMemo(() => fileTree(resource.data ?? []), [resource.data])
  const files = useMemo(() => visibleFiles(tree, closedFolders), [tree, closedFolders])
  function toggle(path) {
    const next = new Set(closedFolders)
    if (next.has(path)) next.delete(path); else next.add(path)
    setClosedFolders(next)
  }
  return <>
    <ResourceStatus resource={resource} />
    {error && <Notice error>{error}</Notice>}
    {resource.data && <DataTable rowKey="path" dataSource={files} empty={t('transfers.waitingForMetadata')} columns={[
      { title: t('transfers.files'), key: 'file', render: (_, node) => <div className="file-name" style={{ paddingInlineStart: node.depth * 14 }}>
        {node.folder ? <IconButton size="small" icon={closedFolders.has(node.path) ? RightOutlined : DownOutlined}
          label={t(closedFolders.has(node.path) ? 'transfers.expandName' : 'transfers.collapseName', { name: node.name })} onClick={() => toggle(node.path)} /> : <FileOutlined aria-hidden="true" />}
        {node.folder && <FolderOutlined aria-hidden="true" />}<span>{node.name}</span>
      </div> },
      { title: t('common.size'), key: 'size', align: 'right', render: (_, node) => formatBytes(node.file?.size) },
      { title: t('common.progress'), key: 'progress', align: 'right', render: (_, node) => percent(node.file?.progress) },
      { title: t('transfers.priority'), key: 'priority', width: 116, render: (_, { name, file }) => file && <Select size="small"
        aria-label={t('transfers.priorityForName', { name })} value={file.priority} options={choiceOptions(priorityOptions, t)} disabled={busy || !Number.isInteger(file.index)}
        onChange={(priority) => void submit(async () => {
          await post('torrents/filePrio', { hash, id: file.index, priority }); resource.reload(); onChanged()
        })} /> },
      { title: t('common.actions'), key: 'actions', render: (_, node) => {
        const { folder, path: oldPath } = node
        return <Button type="link" size="small" onClick={() => setDialog({
          title: folder ? t('transfers.renameFolder') : t('transfers.renameFile'), field: t('common.newName'), value: node.name,
          write: (name) => {
            if (/[\\/]/.test(name) || name === '.' || name === '..') throw new MessageError('errors.invalidFileName')
            const newPath = oldPath.slice(0, oldPath.length - node.name.length) + name
            return post('torrents/' + (folder ? 'renameFolder' : 'renameFile'), { hash, oldPath, newPath })
          },
        })}>{t('common.rename')}</Button>
      } },
    ]} />}
    {dialog && <InspectorDialog dialog={dialog} onClose={() => setDialog(null)} onDone={() => { resource.reload(); onChanged() }} />}
  </>
}
