export function formatBytes(value) {
  if (!Number.isFinite(value) || value < 0) return '—'
  if (!value) return '0 B'
  const units = ['B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB']
  const rank = Math.min(Math.max(0, Math.floor(Math.log(value) / Math.log(1024))), units.length - 1)
  return (value / (1024 ** rank)).toLocaleString('zh-CN', { maximumFractionDigits: rank ? 2 : 0 }) + ' ' + units[rank]
}

export const formatSpeed = (value) => Number.isFinite(value) && value >= 0 ? formatBytes(value) + '/s' : '—'
export const percent = (value) => Number.isFinite(value) && value >= 0 ? (value * 100).toFixed(1) + '%' : '—'
export const ratio = (value) => Number.isFinite(value) && value >= 0 ? value.toFixed(2) : '—'

const dateOptions = { dateStyle: 'short', timeStyle: 'short', hourCycle: 'h23' }
const dates = {
  'zh-CN': new Intl.DateTimeFormat('zh-CN', dateOptions),
  'en-US': new Intl.DateTimeFormat('en-US', dateOptions),
}
const isValidTimestamp = (seconds) => Number.isFinite(seconds) && seconds > 0 && seconds < 8.64e12
export const date = (seconds, language = 'zh-CN') => isValidTimestamp(seconds)
  ? dates[language].format(seconds * 1000) : '—'

const monthDay = { month: '2-digit', day: '2-digit' }
const shortDates = Object.fromEntries(Object.keys(dates).map((language) => [language, {
  thisYear: new Intl.DateTimeFormat(language, { ...monthDay, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }),
  otherYear: new Intl.DateTimeFormat(language, { ...monthDay, year: 'numeric' }),
}]))

export function shortDate(seconds, language = 'zh-CN') {
  if (!isValidTimestamp(seconds)) return '—'
  const value = new Date(seconds * 1000)
  const { thisYear, otherYear } = shortDates[language]
  return (value.getFullYear() === new Date().getFullYear() ? thisYear : otherYear).format(value)
}

export function duration(seconds, t, eta = false) {
  if (!Number.isFinite(seconds) || seconds < 0 || (eta && seconds >= 8640000)) return '—'
  let remaining = Math.floor(seconds)
  const parts = []
  for (const [unit, size] of [['days', 86400], ['hours', 3600], ['minutes', 60], ['seconds', 1]]) {
    const amount = Math.floor(remaining / size)
    remaining %= size
    if (amount || (size === 1 && !parts.length)) parts.push(t('transfers.duration.' + unit, { count: amount }))
  }
  return parts.slice(0, 2).join(' ')
}

export const formatCount = (value) => Number.isFinite(value) && value >= 0 ? value : '—'
