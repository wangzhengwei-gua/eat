import { defineConfig } from 'vite'

// base 用 './'，便于部署到 GitHub Pages 的子路径 (https://<user>.github.io/<repo>/)
export default defineConfig({
  base: './',
  server: {
    host: true,
    port: 5173,
    open: true
  },
  build: {
    outDir: 'dist',
    assetsInlineLimit: 0
  }
})
