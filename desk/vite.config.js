import { media } from './lfs.config.js'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { resolve } from 'path'

// Match nginx's explicit entry pages. Otherwise Vite's SPA fallback opens
// the club when someone visits /old without the trailing slash.
function entryPaths(server) {
  server.middlewares.use((req, _res, next) => {
    req.url = req.url.replace(/^\/(old|dev)(?=\?|$)/, '/$1/index.html')
    next()
  })
}

export default defineConfig(({ mode }) => ({
  ...media(loadEnv(mode, process.cwd(), '')),
  plugins: [
    react(),
    { name: 'entry-paths', configureServer: entryPaths, configurePreviewServer: entryPaths },
  ],
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        dev: resolve(__dirname, 'dev/index.html'),
        old: resolve(__dirname, 'old/index.html'),
        admin: resolve(__dirname, 'admin.html'),
      },
      output: {
        // Both club pages share one scene. Cache its large libraries across edits.
        manualChunks(id) {
          if (id.includes('/node_modules/@xterm/')) return 'xterm'
          if (id.endsWith('/three/build/three.core.js')) return 'three-core'
          if (id.endsWith('/three/build/three.module.js')) return 'three-webgl'
          if (id.endsWith('/lights/RectAreaLightTexturesLib.js')) return 'area-lights'
        },
      },
    },
  },
}))
