import { media } from './lfs.config.js'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Match nginx when opening the preview without a trailing slash. Vite would
// otherwise fall back to the homepage and resolve relative imports from /.
function previewPath(server) {
  server.middlewares.use((req, res, next) => {
    if (!/^\/dev(?:\?|$)/.test(req.url)) return next()
    res.writeHead(307, { Location: req.url.replace('/dev', '/dev/') })
    res.end()
  })
}

export default defineConfig(({ command, mode }) => {
  const env = loadEnv(mode, process.cwd(), '')

  return {
    ...(command === 'serve' ? media(env) : {}),
    plugins: [
      react(),
      { name: 'preview-path', configureServer: previewPath, configurePreviewServer: previewPath },
    ],
    build: {
      rollupOptions: {
        input: {
          main: resolve(__dirname, 'index.html'),
          admin: resolve(__dirname, 'admin.html'),
        },
      },
    },
  }
})
