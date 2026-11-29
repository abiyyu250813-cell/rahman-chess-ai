import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      // ... konfigurasi PWA kamu tetap di sini
    })
  ],
  server: {
    port: 80,
    host: 'rahman-gambit.local',
    // TAMBAHKAN BARIS INI:
    allowedHosts: ['rahman-gambit.local'] 
  }
})