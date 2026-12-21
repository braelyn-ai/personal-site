import { media } from '../lfs.config.js'
import { defineConfig, loadEnv } from 'vite'
export default defineConfig(({ mode }) => ({
  ...media(loadEnv(mode, process.cwd(), '')),
  root: 'dev',
  base: '/dev/',
  envDir: '..',
  build: {
    outDir: '../dist/dev',
    emptyOutDir: true,
    rollupOptions: {
      output: {
        // Keep the large, rarely changing libraries cached across scene edits.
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
