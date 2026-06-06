import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const apiPort = env.PORT?.trim() || '3001'
  const apiProxy = {
    '/api': {
      target: `http://127.0.0.1:${apiPort}`,
      changeOrigin: true,
    },
  } as const

  return {
    plugins: [react()],
    server: { proxy: { ...apiProxy } },
    preview: { proxy: { ...apiProxy } },
  }
})
