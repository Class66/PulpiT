import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// In dev the panel runs on Vite; API and WebSocket go to the PulpiT server.
const SERVER = 'http://localhost:3000'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    proxy: {
      '/api': SERVER,
      '/ws': { target: SERVER, ws: true }
    }
  },
  css: {
    modules: {
      localsConvention: 'camelCaseOnly'
    }
  }
})
