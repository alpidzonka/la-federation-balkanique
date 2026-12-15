import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'node:path'
export default defineConfig(({ mode }) => {
  const offline = mode === 'offline'
  const edition = mode === 'research' ? 'private' : 'public'
  const data = resolve(mode === 'staged' ? 'public-data' : 'generated/' + edition)
  return {
    root: 'web',
    base: './',
    plugins: [
      react(),
      {
        name: 'local-dev-csp',
        apply: 'serve',
        transformIndexHtml(html) {
          return html
            .replace("connect-src 'self'", "connect-src 'self' ws://127.0.0.1:5173")
            .replace("script-src 'self'", "script-src 'self' 'unsafe-inline'")
        },
      },
    ],
    publicDir: offline ? false : data,
    build: {
      outDir: resolve(offline ? 'dist-offline-bundle' : 'dist-' + edition),
      emptyOutDir: true,
      sourcemap: false,
      license: offline || edition === 'public' ? { fileName: 'THIRD_PARTY.md' } : false,
      ...(offline ? { modulePreload: false, assetsInlineLimit: () => true } : {}),
    },
    server: { fs: { strict: true, allow: [resolve('web'), resolve('node_modules'), data] } },
  }
})
