import Descriptions from 'antd/es/descriptions'

export function DataList({ pairs, ...props }) {
  return <Descriptions bordered size="small" column={{ xs: 1, sm: 2, lg: 3 }}
    {...props} items={pairs.map(([label, value, span]) => ({ key: label, label, children: value ?? '—', span }))} />
}
