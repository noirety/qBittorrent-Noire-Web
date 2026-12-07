import { MessageError } from '../i18n/MessageError.js'

export const apiRoot = './api/v2/'
let serverVersions = { version: '', apiVersion: '' }

export function getServerVersions() {
  return serverVersions
}

export function usesStoppedTorrents(version = serverVersions.version) {
  return Number(version.match(/^v?(\d+)\./i)?.[1]) >= 5
}

export function apiAtLeast(minimum, version = serverVersions.apiVersion) {
  const actual = version.split('.').map(Number)
  const required = minimum.split('.').map(Number)
  for (const [index, part] of required.entries()) {
    const difference = (actual[index] ?? 0) - part
    if (difference) return difference > 0
  }
  return true
}

export function redact(value) {
  return String(value ?? '')
    .replace(/(?:https?|udp|wss?):\/\/[^\s<>'"“”]+/gi, (value) => {
      try {
        const address = new URL(value)
        return address.protocol + '//' + address.host + (address.pathname === '/' && !address.search ? '' : '/…')
      } catch {
        return '[URL]'
      }
    })
    .replace(/(?:passkey|authkey|token|cookie|sid)\s*[:=]\s*[^\s&,;<]+/gi, (value) => value.split(/[:=]/)[0] + '=…')
    .replace(/magnet:\?[^\s<>'"]+/gi, 'magnet:…')
}

export class ApiError extends MessageError {
  constructor(status, { detail, key } = {}) {
    const message = redact(detail)
    super(message ? undefined : key ?? (status ? 'errors.http' : 'errors.connectionFailed'), { status })
    if (message) this.message = message
    this.status = status
  }
}

async function request(path, { query, data, signal, post = false } = {}) {
  const params = new URLSearchParams(query)
  const url = apiRoot + path + (params.size ? '?' + params : '')
  let response
  try {
    response = await fetch(url, {
      cache: 'no-store',
      credentials: 'same-origin',
      signal,
      method: post || data !== undefined ? 'POST' : 'GET',
      body: data instanceof FormData || data === undefined ? data : new URLSearchParams(data),
    })
  } catch (error) {
    if (signal?.aborted) throw error
    throw new ApiError(0)
  }
  if (!response.ok) {
    const detail = (await response.text()).trim()
    throw new ApiError(response.status, { detail: detail.startsWith('<') ? '' : detail.slice(0, 480) })
  }
  return response
}

async function api(path, { type = 'json', ...options } = {}) {
  const response = await request(path, options)
  if (type === 'blob') return response.blob()
  const text = await response.text()
  if (type === 'text' || !text) return text
  try {
    return JSON.parse(text)
  } catch {
    throw new ApiError(0, { key: 'errors.invalidResponse' })
  }
}

export function read(path, query, signal) {
  return api(path, { query, signal })
}

export function post(path, data = {}, { type = 'text', signal } = {}) {
  return api(path, { data, type, signal })
}

export function setTorrentCategory(category, hashes) {
  return post('torrents/setCategory', { category, hashes })
}

export function editTorrentTracker(hash, originalUrl, newUrl) {
  const urlKey = apiAtLeast('2.13.0') ? 'url' : 'origUrl'
  return post('torrents/editTracker', { hash, [urlKey]: originalUrl, newUrl })
}

export async function readPreferences(signal) {
  const preferences = await read('app/preferences', undefined, signal)
  if (Object.hasOwn(preferences, 'add_stopped_enabled')) {
    preferences.start_paused_enabled = preferences.add_stopped_enabled
  }
  return preferences
}

export function savePreferences({ start_paused_enabled, ...changes }) {
  if (start_paused_enabled !== undefined) {
    const key = usesStoppedTorrents() ? 'add_stopped_enabled' : 'start_paused_enabled'
    changes[key] = start_paused_enabled
  }
  return post('app/setPreferences', { json: JSON.stringify(changes) })
}

export async function readServerVersions(signal) {
  const options = { type: 'text', signal }
  const [version, apiVersion] = (await Promise.all([
    api('app/version', options), api('app/webapiVersion', options),
  ])).map((value) => value.trim())
  if (!/^v?\d+\.\d+/i.test(version) || !/^\d+\.\d+(?:\.\d+)?$/.test(apiVersion)) {
    throw new ApiError(0, { key: 'errors.invalidResponse' })
  }
  signal?.throwIfAborted()
  serverVersions = { version, apiVersion }
  return serverVersions
}

export async function authenticate(username, password) {
  try {
    const response = await request('auth/login', { data: { username, password } })
    if (response.status === 204 || (await response.text()).trim() === 'Ok.') return
  } catch (error) {
    if (error.status === 403) throw new ApiError(403, { key: 'errors.signInBlocked' })
    if (error.status !== 401) throw error
  }
  throw new ApiError(401, { key: 'errors.incorrectCredentials' })
}

export async function exportTorrent(hash) {
  const file = await api('torrents/export', { query: { hash }, type: 'blob' })
  if (!file.size || file.type.startsWith('text/html')) throw new ApiError(0, { key: 'errors.missingTorrentFile' })
  return file
}

export function isSessionExpired(error) {
  return error.status === 401 || error.status === 403
}
