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
      'redhibitory-nonserviceably-vern.ngrok-free.dev'
    ],
    // 2. Setting HMR (Hot Module Replacement) agar WebSocket tidak error
    hmr: {
      host: 'redhibitory-nonserviceably-vern.ngrok-free.dev',
      clientPort: 443, // Penting! Ngrok pakai port 443 (HTTPS), bukan 5173
      protocol: 'wss', // Gunakan Secure WebSocket
    },
  },
})