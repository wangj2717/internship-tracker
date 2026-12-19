import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      // 忽略编辑器原子写产生的临时目录/文件，避免 watcher EBUSY 崩溃
      ignored: ['**/*.tmpdir/**', '**/*.tmp'],
    },
  },
})
