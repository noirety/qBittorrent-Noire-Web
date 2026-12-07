import { createHash } from 'node:crypto'
import { Agent as HttpAgent } from 'node:http'
import { Agent as HttpsAgent } from 'node:https'
import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'

const entry = (name) => fileURLToPath(new URL(`${name}.html`, import.meta.url))

export default defineConfig(({ mode }) => {
  const { QBITTORRENT_ORIGIN: origin } = loadEnv(mode, process.cwd(), 'QBITTORRENT_')
  return {
    base: './',
    esbuild: { jsx: 'automatic' },
    server: { proxy: origin ? { '/api/v2': createBackendProxy(origin) } : {} },
    build: {
      outDir: '.stage',
      manifest: true,
      rollupOptions: {
        input: { workbench: entry('index'), login: entry('login') },
        onwarn(warning, warn) {
          if (warning.code === 'MODULE_LEVEL_DIRECTIVE' && warning.message.includes('"use client"')
            && warning.id?.replaceAll('\\', '/').includes('/node_modules/')) return
          warn(warning)
        },
      },
    },
  }
})

function createBackendProxy(origin) {
  const backend = new URL(origin)
  const prefix = backend.pathname.replace(/\/+$/, '')
  const backendBase = backend.origin + prefix
  const backendId = createHash('sha256').update(backendBase).digest('hex').slice(0, 16)
  const cookiePrefix = `qbt_noire_${backendId}_`
  const Agent = backend.protocol === 'https:' ? HttpsAgent : HttpAgent

  return {
    target: backend.origin,
    rewrite: (path) => prefix + path,
    agent: new Agent({ proxyEnv: process.env }),
    changeOrigin: true,
    cookieDomainRewrite: '',
    cookiePathRewrite: '/',
    configure(proxy) {
      proxy.on('proxyRes', (response) => {
        const cookies = response.headers['set-cookie']
        if (cookies) response.headers['set-cookie'] = cookies.map((cookie) => cookiePrefix + cookie)
      })

      proxy.on('proxyReq', (request, incoming) => {
        const cookies = incoming.headers.cookie?.split(/;\s*/)
          .filter((cookie) => cookie.startsWith(cookiePrefix))
          .map((cookie) => cookie.slice(cookiePrefix.length))
        if (cookies?.length) request.setHeader('cookie', cookies.join('; '))
        else request.removeHeader('cookie')

        const localOrigin = 'http://' + incoming.headers.host
        if (incoming.headers.origin === localOrigin) request.setHeader('origin', backend.origin)
        if (URL.parse(incoming.headers.referer)?.origin === localOrigin) {
          request.setHeader('referer', backendBase + '/')
        }
      })
    },
  }
}
