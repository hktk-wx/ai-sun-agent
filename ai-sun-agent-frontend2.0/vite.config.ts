import { fileURLToPath, URL } from 'node:url'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    port: 5174,
    proxy: {
      // Spring Boot: server.port=8123, server.servlet.context-path=/api
      '/api': {
        target: 'http://localhost:8123',
        changeOrigin: true,
      },
    },
  },
  preview: {
    port: 4174,
  },
})
