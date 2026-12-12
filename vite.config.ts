import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Loopback only (shared Wi-Fi). 127.0.0.1, not localhost: Spotify's redirect URI requires it (C2).
  // Phone test on the same network: npm run dev -- --host
  server: { host: '127.0.0.1', port: 5173, strictPort: true },
})
