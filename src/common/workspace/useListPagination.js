import { useState } from 'react'
import { usePreference } from './usePreference.js'

export const pageSizes = [10, 20, 50, 100, 500]
const defaultPageSize = 50

export function useListPagination(total, preferenceKey) {
  const [page, setPage] = useState(1)
  const [storedPageSize, setPageSize] = usePreference(preferenceKey, defaultPageSize)
  const pageSize = pageSizes.includes(storedPageSize) ? storedPageSize : defaultPageSize
  const lastPage = Math.max(1, Math.ceil(total / pageSize))
  const current = Math.min(Math.max(1, page), lastPage)
  const offset = (current - 1) * pageSize
  const changePageSize = (size) => { setPageSize(size); setPage(1) }
  return { current, setPage, pageSize, total, changePageSize, offset }
}
