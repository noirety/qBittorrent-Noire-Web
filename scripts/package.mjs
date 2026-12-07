import { copyFile, cp, mkdir, readFile, rm } from 'node:fs/promises'

const stage = new URL('../.stage/', import.meta.url)
const dist = new URL('../dist/', import.meta.url)
const manifest = JSON.parse(await readFile(new URL('.vite/manifest.json', stage), 'utf8'))
const files = new Set()
const visited = new Set()
function collect(key) {
  if (visited.has(key)) return
  visited.add(key)
  const chunk = manifest[key]
  for (const file of [chunk.file, ...(chunk.css ?? []), ...(chunk.assets ?? [])]) files.add(file)
  for (const dependency of chunk.imports ?? []) collect(dependency)
}
collect('login.html')

await rm(dist, { recursive: true, force: true })
const publicDir = new URL('public/', dist)
const privateDir = new URL('private/', dist)
await Promise.all([
  mkdir(new URL('assets/', publicDir), { recursive: true }),
  mkdir(privateDir, { recursive: true }),
])
await Promise.all([
  copyFile(new URL('login.html', stage), new URL('index.html', publicDir)),
  copyFile(new URL('index.html', stage), new URL('index.html', privateDir)),
  copyFile(new URL('qbittorrent-tray.svg', stage), new URL('qbittorrent-tray.svg', publicDir)),
  cp(new URL('assets/', stage), new URL('assets/', privateDir), { recursive: true }),
  ...[...files].map((file) => copyFile(new URL(file, stage), new URL(file, publicDir))),
])

await rm(stage, { recursive: true, force: true })
