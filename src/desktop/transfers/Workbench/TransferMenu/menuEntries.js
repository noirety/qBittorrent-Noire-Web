import {
  ArrowDownOutlined, ArrowUpOutlined, CheckCircleOutlined, CloseOutlined, CopyOutlined,
  DashboardOutlined, DeleteOutlined, EditOutlined, FileTextOutlined, FolderAddOutlined,
  FolderOutlined, MoreOutlined, PauseOutlined, PlayCircleOutlined, PlusOutlined, ReloadOutlined,
  SettingOutlined, TagsOutlined, ThunderboltOutlined, UnorderedListOutlined,
  VerticalAlignBottomOutlined, VerticalAlignTopOutlined,
} from '@ant-design/icons'
import { copyText } from '../../../../common/browser/files.js'
import { canPause, canQueue, canResume, commands, queue } from '../../../../common/transfers/transferActions.js'

const commandIcons = {
  resume: PlayCircleOutlined, pause: PauseOutlined, force: ThunderboltOutlined, unforce: CloseOutlined,
  topPrio: VerticalAlignTopOutlined, increasePrio: ArrowUpOutlined, decreasePrio: ArrowDownOutlined,
  bottomPrio: VerticalAlignBottomOutlined, recheck: CheckCircleOutlined, reannounce: ReloadOutlined,
  setLocation: FolderOutlined, rename: EditOutlined, addTags: PlusOutlined, removeTags: CloseOutlined,
  automatic: SettingOutlined, manual: SettingOutlined, superSeed: ArrowUpOutlined, normalSeed: CloseOutlined,
  sequential: UnorderedListOutlined, firstLast: FileTextOutlined, setDownloadLimit: ArrowDownOutlined,
  setUploadLimit: ArrowUpOutlined, setShareLimits: DashboardOutlined, delete: DeleteOutlined,
}

export function menuEntries(menu, { t, action, setDialog, assignCategory, exportTorrents, categories, tagNames, queueing }) {
  const { row: current, targets, group } = menu
  const ordinary = (key, actionTargets = targets) => {
    const isQueueAction = queue.includes(key)
    const eligible = isQueueAction ? actionTargets.filter(canQueue) : actionTargets
    return {
      label: t(commands[key].name), icon: commandIcons[key], danger: commands[key].danger,
      disabled: !eligible.length || (commands[key].single && eligible.length !== 1)
        || (isQueueAction && !queueing),
      action: () => action(key, eligible, targets.length),
    }
  }
  if (group) {
    const items = []
    if (group.value && group.key === 'category') items.push({
      label: t('transfers.manageCategories'), icon: FolderOutlined,
      action: () => setDialog({ kind: 'category', initialName: group.value }),
    })
    if (group.value && (group.key === 'category' || group.key === 'tag')) items.push({
      label: t(group.key === 'category' ? 'transfers.removeThisCategory' : 'transfers.removeThisTag'), icon: DeleteOutlined,
      danger: true,
      action: () => setDialog({ kind: 'removeGroup', group }),
    }, null)
    return [...items, ...['resume', 'pause', 'delete'].map((key) => ordinary(key))]
  }
  const resumeTargets = targets.filter(canResume)
  const pauseTargets = targets.filter(canPause)
  const queueItems = queue.map((key) => ordinary(key))
  const removeGroup = (key) => setDialog({ kind: 'removeGroup', group: { key } })
  const categoryItems = [
    { label: t('transfers.newCategory'), icon: FolderAddOutlined, action: () => setDialog({ kind: 'category', targets }) },
    { label: t('transfers.deleteCategory'), icon: DeleteOutlined, danger: true, disabled: !categories.length, action: () => removeGroup('category') },
    null,
    ...['', ...categories].map((category) => ({
      label: category || t('transfers.uncategorized'), icon: category ? FolderOutlined : CloseOutlined,
      action: () => void assignCategory(category, targets),
    })),
  ]
  const tagItems = [
    { label: t('transfers.newTag'), icon: PlusOutlined, action: () => setDialog({ kind: 'tag', targets }) },
    { ...ordinary('addTags'), disabled: !tagNames.length },
    { ...ordinary('removeTags'), disabled: !targets.some((item) => item.tags?.trim()) },
    { label: t('transfers.deleteTag'), icon: DeleteOutlined, danger: true, disabled: !tagNames.length, action: () => removeGroup('tag') },
  ]
  const copyItems = [
    [t('common.name'), current.name], [t('transfers.torrentHash'), current.hash], [t('transfers.infoHashV1'), current.infohash_v1],
    [t('transfers.infoHashV2'), current.infohash_v2], [t('transfers.magnetLink'), current.magnet_uri],
  ].filter(([, value]) => value).map(([label, value]) => ({
    label, icon: CopyOutlined, action: () => void copyText(value, t('common.copyContent')),
  }))
  return [
    ...(resumeTargets.length ? [ordinary('resume', resumeTargets)] : []),
    ...(pauseTargets.length ? [ordinary('pause', pauseTargets)] : []),
    ordinary(current.force_start ? 'unforce' : 'force'),
    { label: t('transfers.adjustQueue'), icon: UnorderedListOutlined, disabled: queueItems.every((item) => item.disabled), children: queueItems }, null,
    ...['recheck', 'reannounce', 'setLocation'].map((key) => ordinary(key)),
    { label: t('transfers.category'), icon: FolderOutlined, children: categoryItems },
    { label: t('transfers.tag'), icon: TagsOutlined, children: tagItems },
    { label: t('settings.rateLimits'), icon: DashboardOutlined, children: ['setDownloadLimit', 'setUploadLimit', 'setShareLimits'].map((key) => ordinary(key)) },
    { label: t('common.more'), icon: MoreOutlined, children: [
      'rename',
      current.auto_tmm ? 'manual' : 'automatic',
      current.super_seeding ? 'normalSeed' : 'superSeed',
      'sequential', 'firstLast',
    ].map((key) => ordinary(key)) }, null,
    { label: t('common.copy'), icon: CopyOutlined, children: copyItems },
    { label: t('transfers.exportTorrent'), icon: VerticalAlignBottomOutlined, action: () => void exportTorrents(targets) }, ordinary('delete'),
  ]
}
