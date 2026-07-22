import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import type { ProxyOptions } from 'vite'

// Proxy API calls to the gateway so the browser makes same-origin requests (no CORS).
// The bypass keeps browser page loads (Accept: text/html) on the SPA — otherwise a full
// reload of routes like /resources or /bookings would be proxied to the gateway and
// render a blank page.
const apiProxy: ProxyOptions = {
  target: 'http://localhost:6000',
  changeOrigin: true,
  bypass: (req) => {
    if (req.headers.accept?.includes('text/html')) {
      return '/index.html'
    }
  },
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/auth': apiProxy,
      '/users': apiProxy,
      '/resources': apiProxy,
      '/bookings': apiProxy,
      '/api-docs': { target: 'http://localhost:6000', changeOrigin: true },
    },
  },
})
