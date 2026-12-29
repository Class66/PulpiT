import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig(({ command, isPreview }) => ({
  // The built app is served by the PulpiT server under /designer/; dev stays at /.
  base: command === 'build' || isPreview ? '/designer/' : '/',
  plugins: [react()],
  server: {
    port: 5174,
    strictPort: true
  },
  css: {
    modules: {
      localsConvention: 'camelCaseOnly'
    }
  }
}))
