import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  base: './',
  plugins: [vue()],
  build: {
    emptyOutDir: true,
    target: 'es2022',
    assetsInlineLimit: 150_000,
    cssCodeSplit: false,
    rollupOptions:{ output:{ inlineDynamicImports: true }},
  },
})
