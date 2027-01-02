import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['icons/icon.svg', 'icons/icon-192.png', 'icons/icon-512.png', 'icons/icon-512-maskable.png', 'icons/apple-touch-icon.png', 'seung-club-logo.png', 'offline.html', 'push-sw.js'],
      manifest: {
        id: '/',
        name: 'SEUNG Taekwondo Academy',
        short_name: 'SEUNG TKD',
        description: 'Academy Management System for SEUNG Taekwondo Academy, Chullimanoor, Nedumangad, Trivandrum, Kerala.',
        theme_color: '#12161D',
        background_color: '#12161D',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        scope: '/',
        categories: ['sports', 'education', 'productivity'],
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: '/icons/icon-512-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Member Login', short_name: 'Login', url: '/login', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Admin Dashboard', short_name: 'Admin', url: '/admin', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Instructor Portal', short_name: 'Coach', url: '/instructor', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Student Portal', short_name: 'Student', url: '/student', icons: [{ src: '/icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        importScripts: ['push-sw.js'],
        globPatterns: ['**/*.{js,css,html,ico,png,svg,jpg,woff2}'],
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        navigateFallback: '/index.html',
        navigateFallbackDenylist: [/^\/api\//],
        runtimeCaching: [
          // Never cache sensitive academy API data (local or cross-origin Render)
          { urlPattern: /^\/api\/.*/i, handler: 'NetworkOnly' },
          { urlPattern: /^https:\/\/[^/]*\.onrender\.com\/api\/.*/i, handler: 'NetworkOnly' },
          {
            urlPattern: /^https:\/\/fonts\.(?:googleapis|gstatic)\.com\/.*/i,
            handler: 'CacheFirst',
            options: { cacheName: 'google-fonts-cache', expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 } },
          },
        ],
      },
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      '/api': { target: 'http://localhost:5000', changeOrigin: true },
      '/uploads': { target: 'http://localhost:5000', changeOrigin: true },
    },
  },
});
