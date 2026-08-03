import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// During development, proxy API calls to the ASP.NET Core backend so the
// frontend can call "/api/..." without CORS or hard-coded ports.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': {
        target: 'http://localhost:5105',
        changeOrigin: true,
      },
    },
  },
})
