import { Button, SearchBar, Selector } from 'antd-mobile'
import { useTranslation } from 'react-i18next'
import { defaultFilters } from '../../../common/transfers/transferList.js'
import { MobileChoice } from '../../components/Fields.jsx'
import { MobilePage } from '../../components/MobilePage/MobilePage.jsx'
import { useMobileWorkspace } from '../../navigation/MobileWorkspace.jsx'
import styles from './MobileFilters.module.css'

const sortFields = [
  ['name', 'transfers.torrentName'], ['state', 'common.status'], ['added_on', 'transfers.addedOn'], ['priority', 'transfers.queueOrder'],
  ['progress', 'transfers.progress'], ['size', 'common.size'], ['num_seeds', 'transfers.seedCount'], ['num_leechs', 'transfers.leecherCount'],
  ['dlspeed', 'monitoring.downloadSpeed'], ['upspeed', 'monitoring.uploadSpeed'], ['eta', 'transfers.eta'], ['ratio', 'transfers.ratio'],
  ['save_path', 'transfers.savePath'], ['downloaded', 'monitoring.downloaded'], ['uploaded', 'monitoring.uploaded'],
]

export default function MobileFilters({ filter, counts, sort, updateFilter, setSort, close }) {
  const { t } = useTranslation()
  const { workspace: { tagNames, trackerIndex } } = useMobileWorkspace()
  const groups = [
    ['category', 'transfers.category', 'transfers.uncategorized', counts.noCategory, counts.categories],
    ['tag', 'transfers.tag', 'transfers.untagged', counts.noTag, tagNames.map((tag) => [tag, counts.tags.get(tag) ?? 0])],
    ['tracker', 'transfers.tracker', 'transfers.noTracker', counts.noTracker, [...trackerIndex.hosts].map(([name, hashes]) => [name, hashes.size])],
  ]
  return <MobilePage title={t('transfers.filterAndSort')} close={close} footer={<div className="mobile-inline">
    <Button fill="outline" onClick={() => updateFilter(defaultFilters)}>{t('common.clear')}</Button>
    <Button color="primary" onClick={close}>{t('common.ok')}</Button>
  </div>}>
    <div className="mobile-form">
      <div className="mobile-inline">
        <MobileChoice label={t('transfers.sortBy')} value={sort.key} options={sortFields.map(([key, label]) => [key, t(label)])}
          onChange={(key) => setSort({ ...sort, key })} />
        <MobileChoice label={t('transfers.order')} value={String(sort.direction)} options={[[1, t('transfers.ascending')], [-1, t('transfers.descending')]].map(([key, label]) => [String(key), label])}
          onChange={(direction) => setSort({ ...sort, direction: Number(direction) })} />
      </div>
      <SearchBar className={styles.filterSearch} value={filter.query} placeholder={t('transfers.searchTorrentNames')}
        onChange={(query) => updateFilter({ query })} />
      {groups.map(([key, title, none, noneCount, values]) => <section className={styles.filterGroup} key={key}>
        <h3>{t(title)}</h3>
        <Selector className={key === 'tracker' ? styles.filterOptions + ' ' + styles.filterTrackers : styles.filterOptions} columns={2} value={filter[key] === null ? [] : [filter[key]]}
          options={[{ value: '', label: t(none), description: noneCount }, ...Array.from(values, ([value, count]) =>
            ({ value, label: key === 'tracker' ? <span className={styles.filterTrackerAddress} title={value}>{value}</span> : value, description: count }))]} onChange={([value]) => updateFilter({ [key]: value ?? null })} />
      </section>)}
    </div>
  </MobilePage>
}
