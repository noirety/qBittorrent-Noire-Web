import { useRef, useState } from 'react'

export function useSubmit() {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const pending = useRef(false)
  async function submit(action) {
    if (pending.current) return
    pending.current = true
    setBusy(true)
    setError('')
    try { await action() } catch (failure) { setError(failure) }
    finally { pending.current = false; setBusy(false) }
  }
  return { submit, busy, error, setError }
}
