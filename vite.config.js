import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon.png', 'masked-icon.svg'],
      manifest: {
        name: '캠퍼스 출석부',
        short_name: '출석부',
        description: '간편한 미응답 인원 체크',
        theme_color: '#ffffff',
        icons: [
          {
            src: 'pwa-192x192.png', // public 폴더에 아무 이미지나 이 이름으로 넣으세요
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          }
        ]
      }
    })
  ],
})