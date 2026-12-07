import { Button, Collapse, Space, Toast } from 'antd-mobile'
import { exportTorrent } from '../../../common/api/client.js'
import { copyText, downloadFile } from '../../../common/browser/files.js'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../../common/i18n/MessageError.js'
import { canPause, canQueue, canResume, commands, queue } from '../../../common/transfers/transferActions.js'
import { MobileEmpty, MobileNotice } from '../../components/Feedback.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { useMobileSubmit, useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'

export default function MobileMenu({ ids, close, visible, onAction }) {
  const { t } = useTranslation()
  const { workspace, writing } = useMobileWorkspace()
  const { submit, busy, error } = useMobileSubmit()
  const { snapshot, tagNames, connection } = workspace
  const targets = ids.map((hash) => snapshot.torrents[hash]).filter(Boolean)
  const row = targets[0]
  const disabled = writing || connection.loading || Boolean(connection.error)

  function action(key, eligible = () => true) {
    const hashes = targets.filter(eligible).map(({ hash }) => hash)
    return <Button key={key} block fill="outline" color={commands[key]?.danger ? 'danger' : 'default'}
      disabled={disabled || !hashes.length || (commands[key]?.single && hashes.length !== 1)}
      onClick={() => onAction(key, hashes)}>{t(commands[key]?.name ?? 'transfers.setCategory')}</Button>
  }

  async function exportSelected() {
    let failed = 0
    let firstError
    for (const { hash, name } of targets) {
      try {
        const file = await exportTorrent(hash)
        const title = name?.trim().replace(/\.torrent$/i, '') || t('transfers.torrent')
        downloadFile(file, title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_') + '.torrent')
      } catch (error) {
        firstError ??= error
        failed++
      }
    }
    if (failed) throw new Error(t('errors.exportFailed', { count: failed, error: errorText(firstError, t) }))
  }

  return <MobilePage title={t('transfers.transferActions')} close={close} busy={busy} visible={visible}>
    {row ? <div className="mobile-form">
      {targets.some(canResume) && action('resume', canResume)}
      {targets.some(canPause) && action('pause', canPause)}
      {targets.some((item) => !item.force_start) && action('force', (item) => !item.force_start)}
      {targets.some((item) => item.force_start) && action('unforce', (item) => item.force_start)}
      {action('recheck')}
      {action('reannounce')}
      {action('setLocation')}
      <Collapse className="mobile-card">
        {snapshot.server.queueing && <Collapse.Panel key="queue" title={t('transfers.adjustQueue')}>
          <Space block direction="vertical">{queue.map((key) => action(key, canQueue))}</Space>
        </Collapse.Panel>}
        <Collapse.Panel key="groups" title={t('transfers.categoriesAndTags')}>
          <Space block direction="vertical">
            {action('setCategory')}
            {tagNames.length > 0 && action('addTags')}
            {targets.some((item) => item.tags) && action('removeTags', (item) => Boolean(item.tags))}
          </Space>
        </Collapse.Panel>
        <Collapse.Panel key="limits" title={t('settings.rateLimits')}>
          <Space block direction="vertical">{['setDownloadLimit', 'setUploadLimit', 'setShareLimits'].map((key) => action(key))}</Space>
        </Collapse.Panel>
        <Collapse.Panel key="more" title={t('common.more')}>
          <Space block direction="vertical">{[
            'rename', row.auto_tmm ? 'manual' : 'automatic', row.super_seeding ? 'normalSeed' : 'superSeed', 'sequential', 'firstLast',
          ].map((key) => action(key))}</Space>
        </Collapse.Panel>
        {targets.length === 1 && <Collapse.Panel key="copy" title={t('common.copy')}>
          <Space block direction="vertical">
            {[['common.name', row.name], ['transfers.torrentHash', row.hash], ['transfers.infoHashV1', row.infohash_v1], ['transfers.infoHashV2', row.infohash_v2],
              ['transfers.magnetLink', row.magnet_uri], ['transfers.savePath', row.save_path]].filter(([, value]) => value).map(([label, value]) =>
              <Button block fill="outline" key={label} onClick={async () => {
                await copyText(value, t('common.copyContent'))
                Toast.show(t('common.copied'))
              }}>{t(label)}</Button>)}
          </Space>
        </Collapse.Panel>}
      </Collapse>
      <Button block fill="outline" disabled={disabled} onClick={() => void submit(exportSelected)} loading={busy}>{t('transfers.exportTorrent')}</Button>
      {action('delete')}
      {error && <MobileNotice error={error} />}
    </div> : <MobileEmpty>{t('transfers.torrentRemoved')}</MobileEmpty>}
  </MobilePage>
}
