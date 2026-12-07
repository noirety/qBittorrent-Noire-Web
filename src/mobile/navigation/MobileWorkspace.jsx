import { createContext, useContext } from 'react'
import { isSessionExpired } from '../../common/api/client.js'
import { useSubmit } from '../../common/workspace/useSubmit.js'

export const MobileWorkspace = createContext(null)
export const useMobileWorkspace = () => useContext(MobileWorkspace)

export function useMobileSubmit() {
  const { onExpired, setWriting } = useMobileWorkspace()
  const { submit, ...status } = useSubmit()
  function write(action) {
    return submit(async () => {
      setWriting(true)
      try {
        await action()
      } catch (error) {
        if (isSessionExpired(error)) onExpired()
        else throw error
      } finally {
        setWriting(false)
      }
    })
  }
  return { ...status, submit: write }
}
