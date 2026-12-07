import { useRef } from 'react'

export default function ColumnResize({ label, onResize, onResizeEnd }) {
  const gesture = useRef(null)
  const measure = (handle) => Math.round(handle.closest('th').getBoundingClientRect().width)
  function start(event) {
    if (event.button !== 0 || !event.isPrimary) return
    const handle = event.currentTarget
    handle.focus({ preventScroll: true })
    handle.setPointerCapture(event.pointerId)
    gesture.current = { x: event.clientX, width: measure(handle), pointer: event.pointerId }
  }
  function move(event) {
    const start = gesture.current
    if (start?.pointer === event.pointerId) onResize(start.width + event.clientX - start.x)
  }
  function end(event, save) {
    const start = gesture.current
    if (start?.pointer !== event.pointerId) return
    gesture.current = null
    if (save && event.clientX !== start.x) onResize(start.width + event.clientX - start.x)
    onResizeEnd(save && event.clientX !== start.x)
  }
  return <button type="button" className="column-resize" aria-label={label}
    onClick={(event) => event.stopPropagation()} onDoubleClick={(event) => event.stopPropagation()}
    onPointerDown={start} onPointerMove={move} onPointerUp={(event) => end(event, true)}
    onPointerCancel={(event) => end(event, false)} onLostPointerCapture={(event) => end(event, false)}
    onKeyDown={(event) => {
      event.stopPropagation()
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      onResize(measure(event.currentTarget) + (event.key === 'ArrowRight' ? 12 : -12))
      onResizeEnd(true)
    }} />
}
