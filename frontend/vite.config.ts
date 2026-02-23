import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import path from 'node:path'

export default defineConfig({
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.png', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png'],
      manifest: {
        name: 'Lending Portfolio Analysis Tool',
        short_name: 'Lending Analytics',
        description: 'Analyze $1.4B loan portfolios with interactive visualizations, cash flow projections, and IRR calculations.',
        theme_color: '#1e3a8a',
        background_color: '#ffffff',
        display: 'standalone',
        scope: '/',
        start_url: '/',
        orientation: 'portrait-primary',
        categories: ['finance', 'business', 'productivity'],
        icons: [
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any'
          },
          {
            src: 'pwa-maskable-192x192.png',
            sizes: '192x192',
            type: 'image/png',
            purpose: 'maskable'
          },
          {
            src: 'pwa-maskable-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'maskable'
          }
        ]
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg,woff,woff2}'],
        // Offline fallback page
        navigateFallback: null, // Disable default fallback
        navigateFallbackDenylist: [/^\/api/], // Don't fallback for API routes
        // Cache all JSON data files for offline use
        runtimeCaching: [
          {
            urlPattern: /^https?.*\.(json)$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'json-data-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 30 // 30 days
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          {
            urlPattern: /\/.*\.json$/,
            handler: 'CacheFirst',
            options: {
              cacheName: 'local-json-cache',
              expiration: {
                maxEntries: 50,
                maxAgeSeconds: 60 * 60 * 24 * 7 // 7 days
              },
              cacheableResponse: {
                statuses: [0, 200]
              }
            }
          },
          // Offline page fallback for navigation requests
          {
            urlPattern: ({ request }) => request.mode === 'navigate',
            handler: 'NetworkFirst',
            options: {
              cacheName: 'pages-cache',
              networkTimeoutSeconds: 3,
              plugins: [
                {
                  handlerDidError: async () => {
                    // Return cached offline page when offline
                    return caches.match('/offline') || Response.error();
                  }
                }
              ]
            }
          }
        ]
      },
      devOptions: {
        enabled: true,
        type: 'module'
      }
    })
  ],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  define: {
    __APP_VERSION__: JSON.stringify(process.env.npm_package_version || 'dev'),
    __BUILD_TIME__: JSON.stringify(new Date().toISOString()),
    __COMMIT_SHA__: JSON.stringify(process.env.CF_PAGES_COMMIT_SHA || 'local'),
  },
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          // React core libraries
          'react-vendor': ['react', 'react-dom', 'react-router-dom'],
          // Chart library (recharts is large - separate chunk)
          'recharts-vendor': ['recharts'],
          // Map visualization libraries (d3 + react-simple-maps)
          'map-vendor': ['react-simple-maps', 'd3-scale', 'd3-scale-chromatic'],
          // Analytics and monitoring
          'analytics-vendor': ['posthog-js', 'web-vitals'],
          // Utilities
          'utils-vendor': ['html2canvas'],
        },
      },
    },
    // Increase chunk size warning limit to 600KB (gzipped sizes are what matter)
    // Main bundle is 164KB gzipped which is acceptable for initial load
    chunkSizeWarningLimit: 600,
  },
  test: {
    globals: true,
    environment: 'jsdom',
    include: ['src/**/*.{test,spec}.{js,jsx,ts,tsx}', 'tests/**/*.{test,spec}.{js,jsx,ts,tsx}'],
    exclude: ['**/node_modules/**', '**/dist/**', '**/build/**', '**/e2e/**', 'e2e/**/*.spec.ts'],
  },
})
