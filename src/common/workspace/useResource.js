import { useEffect, useState } from 'react'

export function useResource(load, interval = 0, enabled = true) {
  const [state, setState] = useState({ data: null, error: '' })
  const [revision, setRevision] = useState(0)
  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const signal = controller.signal
    let timer
    async function refresh() {
      try {
        const data = await load(signal)
        if (!signal.aborted) setState({ data, error: '' })
      } catch (error) {
        if (!signal.aborted) setState((old) => ({ ...old, error }))
      }
      if (!signal.aborted && interval) timer = setTimeout(refresh, interval)
    }
    void refresh()
    return () => { controller.abort(); clearTimeout(timer) }
  }, [load, interval, revision, enabled])
  return { ...state, reload: () => setRevision((value) => value + 1) }
}
