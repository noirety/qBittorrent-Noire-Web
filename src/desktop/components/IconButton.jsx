import Button from 'antd/es/button'
import Tooltip from 'antd/es/tooltip'

export function IconButton({ icon: Icon, label, className = '', ...props }) {
  return <Tooltip title={label}>
    <Button type="text" className={className} aria-label={label} icon={<Icon aria-hidden="true" />} {...props} />
  </Tooltip>
}
