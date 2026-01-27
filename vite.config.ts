import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import path from 'path'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    // 1. Izinkan host Ngrok
    allowedHosts: [
      ''
    ],
    // 2. Setting HMR (Hot Module Replacement) agar WebSocket tidak error
    hmr: {
      host: '',
      // Gunakan Secure WebSocket
    },
  },
})