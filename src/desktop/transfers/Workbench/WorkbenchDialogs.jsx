import AntApp from 'antd/es/app'
import Button from 'antd/es/button'
import Checkbox from 'antd/es/checkbox'
import { Suspense, lazy } from 'react'
import { useTranslation } from 'react-i18next'
import { Modal } from '../../components/Modal.jsx'
import { columns, defaultColumns } from '../TransferTable/columns.jsx'

const AddDialog = lazy(() => import('../AddDialog/AddDialog.jsx'))
const ActionDialog = lazy(() => import('../ActionDialog/ActionDialog.jsx'))
const SettingsDialog = lazy(() => import('../../settings/SettingsDialog.jsx'))
const Statistics = lazy(() => import('../../monitoring/Statistics/Statistics.jsx'))
const GroupDialog = lazy(() => import('../Groups/GroupDialog.jsx'))
const RemoveGroupDialog = lazy(() => import('../Groups/RemoveGroupDialog.jsx'))
const SessionDialog = lazy(() => import('../../login/SessionDialog.jsx'))
const LogDialog = lazy(() => import('../../monitoring/LogDialog/LogDialog.jsx'))

export default function WorkbenchDialogs({ dialog, setDialog, workspace, categories, tagNames, closeDialog, change, setRemovedGroup,
  shownColumns, setColumnPreferences, setColumnWidths, onExpired, locations }) {
  const { t } = useTranslation()
  const { message } = AntApp.useApp()
  const { downloadLocations, saveDownloadLocations, lastSavePath, setLastSavePath } = locations
  if (!dialog) return null
  const editingLocations = dialog.kind === 'add' && dialog.editDownloadLocations
  return <Suspense fallback={null}>
    {dialog.kind === 'add' && <AddDialog mode={dialog.mode} initialLink={dialog.initialLink} apiVersion={workspace.apiVersion}
      categories={categories} downloadLocations={downloadLocations} lastSavePath={lastSavePath} onRememberPath={setLastSavePath}
      open={!editingLocations} onEditLocations={() => setDialog({ ...dialog, editDownloadLocations: true })}
      onClose={closeDialog} onChanged={change} />}
    {dialog.kind === 'action' && <ActionDialog action={dialog.key} targets={dialog.targets} rows={workspace.rows} torrents={workspace.snapshot.torrents}
      tags={tagNames} onClose={closeDialog} onChanged={change} />}
    {(dialog.kind === 'category' || dialog.kind === 'tag') && <GroupDialog type={dialog.kind} initialName={dialog.initialName} targets={dialog.targets}
      workspace={workspace} onClose={closeDialog} onChanged={change} />}
    {dialog.kind === 'removeGroup' && <RemoveGroupDialog group={dialog.group} onClose={closeDialog}
      names={dialog.group.key === 'category' ? categories : tagNames} usesSubcategories={workspace.usesSubcategories}
      onRemoved={(key, name) => {
        setRemovedGroup({ key, name })
        change(t('transfers.removalSubmitted'))
      }} />}
    {(dialog.kind === 'settings' || editingLocations) && <SettingsDialog initial={editingLocations ? 'downloads' : dialog.section}
      focusDownloadLocations={editingLocations} downloadLocations={downloadLocations} onSaveLocations={saveDownloadLocations}
      onClose={editingLocations ? () => setDialog({ ...dialog, editDownloadLocations: false }) : closeDialog}
      onChanged={(serverChanged) => {
        if (serverChanged) {
          change(t('settings.settingsSaved'))
          workspace.refreshPreferences()
        } else void message.success(t('settings.settingsSaved'))
      }} />}
    {dialog.kind === 'log' && <LogDialog onClose={closeDialog} />}
    {dialog.kind === 'stats' && <Statistics workspace={workspace} onClose={closeDialog} />}
    {dialog.kind === 'columns' && <Modal title={t('transfers.configureColumns')} onClose={closeDialog}>
      <div className="form-grid">{columns.map((column) => <Checkbox key={column.key}
        disabled={column.key === 'name'} checked={column.key === 'name' || shownColumns.includes(column.key)}
        onChange={(event) => setColumnPreferences({ visible: event.target.checked
          ? [...shownColumns, column.key] : shownColumns.filter((key) => key !== column.key) })}>
        {t(column.name)}</Checkbox>)}</div>
      <footer className="modal-actions"><Button onClick={() => {
        setColumnPreferences({ visible: defaultColumns })
        setColumnWidths({})
      }}>{t('common.restoreDefaults')}</Button>
        <Button type="primary" onClick={closeDialog}>{t('common.done')}</Button></footer>
    </Modal>}
    {(dialog.kind === 'logout' || dialog.kind === 'shutdown') && <SessionDialog shutdown={dialog.kind === 'shutdown'}
      onClose={closeDialog} onExpired={onExpired} />}
  </Suspense>
}
