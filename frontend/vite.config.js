import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // The backend serves the API on :3001. Proxy in dev so the frontend can
    // use same-origin /api calls everywhere (no CORS needed in production).
    proxy: {
      '/api': {
        target: 'http://localhost:' + (process.env.PORT || 3001),
        changeOrigin: true,
      },
    },
  },
})
