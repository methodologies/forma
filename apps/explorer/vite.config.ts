// One application, two delivery formats. The live reader can fetch a page
// on demand. Only an offline export needs to carry every page up front.
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

import { licenceNotices } from './build/notices.ts';

export default defineConfig(({ mode }) => {
  const snapshot = mode === 'snapshot';
  return {
    plugins: [react(), licenceNotices],
    base: './',
    build: {
      outDir: snapshot ? 'dist/snapshot' : 'dist/client',
      emptyOutDir: true,
      cssCodeSplit: false,
      modulePreload: snapshot ? false : { polyfill: false },
      chunkSizeWarningLimit: snapshot ? 900 : 500,
      assetsInlineLimit: Number.MAX_SAFE_INTEGER,
      rolldownOptions: {
        output: {
          entryFileNames: 'explorer.js',
          assetFileNames: 'explorer[extname]',
          chunkFileNames: 'chunks/[name]-[hash].js',
          codeSplitting: snapshot ? false : {
            groups: [
              { name: 'effect', test: /\/node_modules\/(?:effect|@effect)\// },
              { name: 'react', test: /\/node_modules\/(?:react|react-dom|scheduler)\// },
            ],
          },
        },
      },
    },
    server: {
      // In development the client asks a running `forma-explorer serve --port 4317` for its data.
      proxy: {
        '/api': {
          target: 'http://127.0.0.1:4317',
          changeOrigin: true,
          configure: (proxy) => proxy.on('proxyReq', (request) => request.removeHeader('origin')),
        },
      },
    },
  };
});
