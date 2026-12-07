import Form from 'antd/es/form'
import { cloneElement, useId } from 'react'

export function Field({ label, children, hint, wide }) {
  const id = useId()
  return <Form.Item layout="vertical" className={wide ? 'field-wide' : undefined} label={label} htmlFor={id}
    extra={hint && <span id={id + '-hint'}>{hint}</span>}>
    {cloneElement(children, { id, 'aria-describedby': hint ? id + '-hint' : undefined })}
  </Form.Item>
}
