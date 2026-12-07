import { MessageError } from '../i18n/MessageError.js'
import { sha1 } from '@noble/hashes/legacy.js'
import { sha256 } from '@noble/hashes/sha2.js'
import { bytesToHex } from '@noble/hashes/utils.js'

const decode = new TextDecoder()
const malformed = () => new MessageError('errors.invalidTorrentInfo')

export function torrentHashes(bytes) {
  let offset = 0
  let info
  let hasPieces = false
  let version2 = false

  function string() {
    const start = offset
    while (bytes[offset] >= 48 && bytes[offset] <= 57) offset++
    if (bytes[offset] !== 58 || offset === start) throw malformed()
    const size = Number(decode.decode(bytes.subarray(start, offset++)))
    if (!Number.isSafeInteger(size) || size > bytes.length - offset) throw malformed()
    const result = bytes.subarray(offset, offset + size)
    offset += size
    return result
  }

  function value(depth, inInfo = false) {
    if (depth > 128 || offset >= bytes.length) throw malformed()
    const marker = bytes[offset]
    if (marker >= 48 && marker <= 57) {
      string()
      return
    }
    offset++
    if (marker === 105) {
      const end = bytes.indexOf(101, offset)
      if (end < 0) throw malformed()
      offset = end + 1
      return
    }
    if (marker !== 100 && marker !== 108) throw malformed()
    while (bytes[offset] !== 101) {
      const key = marker === 100 ? decode.decode(string()) : null
      const start = offset
      const rootInfo = depth === 0 && key === 'info'
      if (rootInfo && (info || bytes[start] !== 100)) throw malformed()
      value(depth + 1, rootInfo)
      if (rootInfo) info = bytes.subarray(start, offset)
      if (inInfo && key === 'pieces') hasPieces = true
      if (inInfo && key === 'meta version') version2 = decode.decode(bytes.subarray(start, offset)) === 'i2e'
    }
    offset++
  }

  if (bytes[0] !== 100) throw malformed()
  value(0)
  if (!info || offset !== bytes.length) throw malformed()
  const hashes = []
  if (!version2 || hasPieces) hashes.push(bytesToHex(sha1(info)))
  if (version2) hashes.push(bytesToHex(sha256(info)))
  return hashes
}

function base32Hex(input) {
  let buffer = 0
  let bits = 0
  const bytes = []
  for (const character of input.toUpperCase()) {
    buffer = (buffer << 5) | 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'.indexOf(character)
    bits += 5
    if (bits >= 8) {
      bits -= 8
      bytes.push((buffer >> bits) & 255)
    }
  }
  return bytesToHex(Uint8Array.from(bytes))
}

export function magnetHashes(link) {
  if (!link.toLowerCase().startsWith('magnet:?')) return []
  const terms = new URLSearchParams(link.slice(8)).getAll('xt')
  const hashes = []
  for (const term of terms) {
    const v1 = term.match(/^urn:btih:([a-f0-9]{40}|[a-z2-7]{32})$/i)
    const v2 = term.match(/^urn:btmh:1220([a-f0-9]{64})$/i)
    if (v1) hashes.push(v1[1].length === 32 ? base32Hex(v1[1]) : v1[1].toLowerCase())
    if (v2) hashes.push(v2[1].toLowerCase())
  }
  return hashes
}

export function findTorrent(hashes, rows) {
  const candidates = new Set(hashes)
  return rows.find((row) => [row.hash, row.infohash_v1, row.infohash_v2].some((hash) => candidates.has(hash?.toLowerCase())))
}
