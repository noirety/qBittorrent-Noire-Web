import Button from 'antd/es/button'
import { formatSpeed, ratio } from '../../../common/format/format.js'
import { useTranslation } from 'react-i18next'
import { commands } from '../../../common/transfers/transferActions.js'
import { DataList } from '../../components/DataList.jsx'

export default function Options({ row, onAction }) {
  const { t } = useTranslation()
  return <>
    <h2 className="inspector-torrent-name" title={row.name}>{row.name}</h2>
    <DataList pairs={[
      [t('transfers.torrentManagement'), row.auto_tmm ? t('transfers.automatic') : t('transfers.manual')], [t('transfers.superSeeding'), row.super_seeding ? t('common.on') : t('common.off')],
      [t('transfers.sequentialDownload'), row.seq_dl ? t('common.on') : t('common.off')], [t('transfers.firstAndLastPiecePriority'), row.f_l_piece_prio ? t('common.on') : t('common.off')],
      [t('transfers.downloadLimit'), row.dl_limit <= 0 ? t('common.unlimited') : formatSpeed(row.dl_limit)],
      [t('transfers.uploadLimit'), row.up_limit <= 0 ? t('common.unlimited') : formatSpeed(row.up_limit)],
      [t('transfers.shareRatioLimit'), row.ratio_limit === -2 ? t('transfers.globalSetting') : row.ratio_limit === -1 ? t('common.unlimited') : ratio(row.ratio_limit)],
    ]} />
    <div className="inline-toolbar">{[
      row.auto_tmm ? 'manual' : 'automatic', row.super_seeding ? 'normalSeed' : 'superSeed',
      'setDownloadLimit', 'setUploadLimit', 'setShareLimits', 'sequential', 'firstLast',
    ].map((action) => <Button key={action} onClick={() => onAction(action, [row])}>{t(commands[action].name)}</Button>)}</div>
  </>
}
