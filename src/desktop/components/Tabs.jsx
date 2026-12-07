import AntTabs from 'antd/es/tabs'

export function Tabs({ items, value, onChange, className = '', label }) {
  return <nav className={className} aria-label={label}>
    <AntTabs activeKey={value} onChange={onChange} items={items.map(([key, title]) => ({ key, label: title }))} />
  </nav>
}
