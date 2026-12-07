import { useLayoutEffect, useRef, useState } from 'react'

const rowHeight = 47
const scrollBatch = 8
const bufferRows = 16

export default function VirtualTorrentBody({ children, className, style, ...props }) {
  // Ant Design passes its column measurement row separately from the keyed data rows.
  const [measurementRow, rows] = children
  const body = useRef(null)
  const [{ batchStart, visibleRows }, setWindow] = useState({ batchStart: 0, visibleRows: 1 })

  useLayoutEffect(() => {
    const scroller = body.current.closest('.ant-table-content')
    const header = body.current.parentElement.tHead
    let lastBatch = -1
    let lastVisibleRows = 0

    function update(nextVisibleRows = lastVisibleRows) {
      const nextBatch = Math.floor(Math.max(0, scroller.scrollTop) / (rowHeight * scrollBatch)) * scrollBatch
      if (nextBatch === lastBatch && nextVisibleRows === lastVisibleRows) return
      lastBatch = nextBatch
      lastVisibleRows = nextVisibleRows
      setWindow({ batchStart: nextBatch, visibleRows: nextVisibleRows })
    }

    const onScroll = () => update()
    const measure = () => update(Math.max(1, Math.ceil((scroller.clientHeight - header.offsetHeight) / rowHeight)))
    const observer = new ResizeObserver(measure)
    observer.observe(scroller)
    observer.observe(header)
    scroller.addEventListener('scroll', onScroll, { passive: true })
    measure()
    return () => {
      observer.disconnect()
      scroller.removeEventListener('scroll', onScroll)
    }
  }, [])

  const first = Math.min(batchStart, Math.max(0, rows.length - visibleRows))
  const start = Math.max(0, first - bufferRows)
  const end = Math.min(rows.length, first + visibleRows + bufferRows)
  return <tbody {...props} ref={body} className={`${className} virtual-torrent-body`}
    style={{ ...style, '--torrent-row-height': `${rowHeight}px` }}>
    {measurementRow}
    {start > 0 && <tr aria-hidden="true" className="torrent-spacer" style={{ height: start * rowHeight }}><td /></tr>}
    {rows.slice(start, end)}
    {end < rows.length && <tr aria-hidden="true" className="torrent-spacer" style={{ height: (rows.length - end) * rowHeight }}><td /></tr>}
  </tbody>
}
