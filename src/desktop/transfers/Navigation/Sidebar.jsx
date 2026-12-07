import {
  AppstoreOutlined, ArrowDownOutlined, ArrowUpOutlined, CheckCircleOutlined, ClockCircleOutlined,
  GlobalOutlined, MoreOutlined, PauseCircleOutlined, PlayCircleOutlined, SearchOutlined,
  SyncOutlined, TagsOutlined, ThunderboltOutlined, UnorderedListOutlined, WarningOutlined,
} from '@ant-design/icons'
import Button from 'antd/es/button'
import Collapse from 'antd/es/collapse'
import Flex from 'antd/es/flex'
import Input from 'antd/es/input'
import { useMemo } from 'react'
import { useTranslation } from 'react-i18next'
import { filterCounts, nameOrder } from '../../../common/transfers/transferList.js'
import { statusFilters } from '../../../common/transfers/transferStatus.js'
import { IconButton } from '../../components/IconButton.jsx'
import './Sidebar.css'

const statusIcons = {
  all: AppstoreOutlined, downloading: ArrowDownOutlined, seeding: ArrowUpOutlined,
  completed: CheckCircleOutlined, resumed: PlayCircleOutlined, paused: PauseCircleOutlined,
  active: ThunderboltOutlined, inactive: ClockCircleOutlined, checking: SyncOutlined, errored: WarningOutlined,
}
function Group({ label, icon: Icon, children, extra }) {
  return <Collapse className="filter-group" ghost size="small" defaultActiveKey={['filters']}
    styles={{ header: { padding: '5px 8px' }, body: { padding: '0 5px 3px' } }} items={[{
    key: 'filters', label: <span className="filter-heading"><Icon aria-hidden="true" />{label}</span>, extra, children,
  }]} />
}

function FilterItem({ title, icon: Icon, count, selected, depth = 0, onClick, onContextMenu }) {
  return <Button className={'filter-item' + (selected ? ' chosen' : '')} style={{ paddingInlineStart: 10 + depth * 12 }}
    type="text" size="small" block title={title} aria-pressed={selected} onClick={onClick} onContextMenu={onContextMenu}>
    <span className="filter-item-label">{Icon && <Icon aria-hidden="true" />}<span>{title}</span></span><small>{count}</small>
  </Button>
}

export default function Sidebar({ workspace, filters, setFilters, onManage, onGroup, trackerSearch, setTrackerSearch, narrow, onClose }) {
  const { t } = useTranslation()
  const { rows, snapshot, categories: categoryNames, trackerIndex, usesSubcategories } = workspace
  const counts = useMemo(() => filterCounts(rows, categoryNames, trackerIndex, usesSubcategories), [rows, categoryNames, trackerIndex, usesSubcategories])
  const categoryPaths = useMemo(() => Array.from(counts.categories.keys()).sort(nameOrder.compare), [counts.categories])
  const tags = useMemo(() => Array.from(new Set([...snapshot.tags, ...counts.tags.keys()])).sort(nameOrder.compare), [snapshot.tags, counts.tags])
  const shownTrackers = useMemo(() => Array.from(trackerIndex.hosts.entries()).filter(([host]) =>
    host.includes(trackerSearch.trim().toLowerCase())), [trackerIndex.hosts, trackerSearch])
  function item(key, value, title, count, depth) {
    const filter = <FilterItem key={value ?? '#all'} title={title} count={count} depth={depth}
      icon={key === 'state' ? statusIcons[value] : undefined}
      selected={filters[key] === value} onClick={() => setFilters((old) => ({ ...old, [key]: value }))}
      onContextMenu={key !== 'state' && value !== null ? (event) => { event.preventDefault(); onGroup(event, key, value) } : undefined} />
    if (!narrow || !value || (key !== 'category' && key !== 'tag')) return filter

    return <Flex align="center" key={value}>
      {filter}
      <IconButton icon={MoreOutlined} size="small" label={t('transfers.actionsFor', { name: value })} onClick={(event) => onGroup(event, key, value)} />
    </Flex>
  }
  const manage = (key, label) => <Button className="sidebar-manage" type="link" size="small" aria-label={label} title={label} onClick={(event) => {
    event.stopPropagation(); onClose?.(); onManage(key)
  }} onKeyDown={(event) => event.stopPropagation()}>
    {t('common.manage')}
  </Button>
  return <aside className="sidebar" aria-label={t('transfers.filterTransfers')}>
    <div className="sidebar-scroll">
      <Group icon={AppstoreOutlined} label={t('transfers.transferStatus')}>
        {statusFilters.map((key) => item('state', key, t('transfers.status.' + key), counts.status[key]))}
      </Group>
      <Group icon={UnorderedListOutlined} label={t('transfers.category')} extra={manage('category', t('transfers.manageCategories'))}>
        {item('category', null, t('transfers.allCategories'), rows.length)}{item('category', '', t('transfers.uncategorized'), counts.noCategory)}
        {categoryPaths.map((name) => item('category', name, usesSubcategories ? name.split('/').at(-1) : name,
          counts.categories.get(name), usesSubcategories ? name.split('/').length - 1 : 0))}
      </Group>
      <Group icon={TagsOutlined} label={t('transfers.tag')} extra={manage('tag', t('transfers.manageTags'))}>
        {item('tag', null, t('transfers.allTags'), rows.length)}{item('tag', '', t('transfers.untagged'), counts.noTag)}
        {tags.map((tag) => item('tag', tag, tag, counts.tags.get(tag) ?? 0))}
      </Group>
      <Group icon={GlobalOutlined} label={t('transfers.tracker')}>
        <Input className="sidebar-search" size="small" prefix={<SearchOutlined aria-hidden="true" />} allowClear value={trackerSearch}
          onChange={(event) => setTrackerSearch(event.target.value)} placeholder={t('transfers.searchTrackerGroup')} aria-label={t('transfers.searchTrackers')} />
        {item('tracker', null, t('transfers.allTrackers'), rows.length)}
        {shownTrackers.map(([host, ids]) => item('tracker', host, host, ids.size))}
        {item('tracker', '', t('transfers.missingTracker'), counts.noTracker)}
      </Group>
    </div>
  </aside>
}
