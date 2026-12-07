import AntApp from 'antd/es/app'
import { useRef } from 'react'
import { exportTorrent, setTorrentCategory } from '../../../common/api/client.js'
import { downloadFile } from '../../../common/browser/files.js'
import { useTranslation } from 'react-i18next'
import { errorText } from '../../../common/i18n/MessageError.js'
import { commands, currentTargets, runTorrentCommand, torrentHashesParam } from '../../../common/transfers/transferActions.js'

export function useTransferActions(torrents, setDialog, change) {
  const { t } = useTranslation()
  const { message } = AntApp.useApp()
  const exporting = useRef(false)
  const pendingCommands = useRef(new Set())

  async function action(key, targets, scopeSize = targets.length) {
    if (!targets.length) return
    const command = commands[key]
    if (scopeSize !== 1 || command.field || command.danger) {
      setDialog({ kind: 'action', key, targets })
      return
    }

    const { hash } = targets[0]
    if (!Object.hasOwn(torrents, hash) || pendingCommands.current.has(hash)) return
    pendingCommands.current.add(hash)
    try {
      await runTorrentCommand(key, targets)
      change(t('transfers.actionSubmitted', { action: t(command.name), count: 1 }))
    } catch (error) {
      void message.error(errorText(error, t))
    } finally {
      pendingCommands.current.delete(hash)
    }
  }

  async function exportTorrents(targets) {
    if (exporting.current) return
    exporting.current = true
    let failed = 0
    let firstFailure
    try {
      for (const { hash, name } of targets) {
        try {
          const file = await exportTorrent(hash)
          const title = name?.trim().replace(/\.torrent$/i, '') || t('transfers.torrent')
          const filename = title.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_') + '.torrent'
          downloadFile(file, filename)
        } catch (error) {
          failed++
          firstFailure ??= error
        }
      }
    } finally {
      exporting.current = false
    }
    if (failed) void message.error(t('errors.exportFailed', { count: failed, error: errorText(firstFailure, t) }))
  }

  async function assignCategory(category, targets) {
    const hashes = torrentHashesParam(currentTargets(targets, torrents))
    if (!hashes) return
    try {
      await setTorrentCategory(category, hashes)
      change(t('common.saved'))
    } catch (error) {
      void message.error(errorText(error, t))
    }
  }
  return { action, exportTorrents, assignCategory }
}
