import { defineConfig } from 'vite'
export default defineConfig({
  root: 'dev',
  base: '/dev/',
  envDir: '..',
  publicDir: false,
  build: { outDir: '../dist/dev', emptyOutDir: true },
})
