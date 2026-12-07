import { useRef } from 'react'

function isSelectionTarget(element) {
  const control = element.closest('button, a, input, label, [role="button"], [contenteditable]')
  return !control || Boolean(control.closest('[data-range-select]'))
}

export function useRangeSelection(rows, onSelect) {
  const anchor = useRef(null)
  const press = useRef(null)

  return (hash) => ({
    onPointerDownCapture(event) {
      press.current = event.pointerType === 'mouse' && event.button === 0 ? [event.clientX, event.clientY] : null
    },
    onMouseDownCapture(event) {
      if (event.button === 0 && event.shiftKey && isSelectionTarget(event.target)) event.preventDefault()
    },
    onClickCapture(event) {
      if (!isSelectionTarget(event.target)) return
      const startPoint = press.current
      press.current = null
      if (event.detail && startPoint && Math.hypot(event.clientX - startPoint[0], event.clientY - startPoint[1]) > 6) {
        event.preventDefault()
        event.stopPropagation()
        return
      }
      if (!event.shiftKey) {
        anchor.current = hash
        return
      }
      event.preventDefault()
      event.stopPropagation()
      const start = rows.findIndex((row) => row.hash === anchor.current)
      const end = rows.findIndex((row) => row.hash === hash)
      if (start < 0) {
        anchor.current = hash
        onSelect([hash])
        return
      }
      onSelect(rows.slice(Math.min(start, end), Math.max(start, end) + 1).map((row) => row.hash))
    },
  })
}
