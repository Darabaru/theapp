import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import fs from 'fs';

function autoCachePlugin(): Plugin {
  let buildId = '';

  return {
    name: 'darabaru-auto-cache',
    buildStart() {
      // Generate unique build signature on each build
      buildId = 'db-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 6);
    },
    transformIndexHtml(html) {
      const stamp = `
    <meta name="app-build" content="${buildId}" />
    <script>window.__DARABARU_BUILD__ = { id: "${buildId}", time: ${Date.now()} };</script>`;
      return html.replace('</head>', `${stamp}\n  </head>`);
    },
    closeBundle() {
      const distDir = path.resolve(__dirname, 'dist');
      if (!fs.existsSync(distDir)) return;

      // 1. Generate version.json in dist
      const versionData = {
        version: buildId,
        builtAt: new Date().toISOString(),
        buildTime: Date.now()
      };
      fs.writeFileSync(path.join(distDir, 'version.json'), JSON.stringify(versionData, null, 2), 'utf-8');

      // 2. Inject BUILD_ID into dist/sw.js
      const swDistPath = path.join(distDir, 'sw.js');
      if (fs.existsSync(swDistPath)) {
        let swContent = fs.readFileSync(swDistPath, 'utf-8');
        swContent = swContent.replace(/__BUILD_ID__/g, buildId);
        fs.writeFileSync(swDistPath, swContent, 'utf-8');
      }

      console.log(`[AutoCache] Stamped build ${buildId} into dist/sw.js and dist/version.json`);
    }
  };
}

export default defineConfig({
  root: path.resolve(__dirname),
  plugins: [react(), autoCachePlugin()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (
            id.includes('node_modules/react/') ||
            id.includes('node_modules/react-dom/') ||
            id.includes('node_modules/react-router')
          ) {
            return 'react-vendor';
          }
          if (id.includes('node_modules/@supabase/')) {
            return 'supabase-vendor';
          }
          if (id.includes('node_modules/lucide-react/')) {
            return 'lucide-vendor';
          }
          if (id.includes('node_modules/d3-')) {
            return 'd3-vendor';
          }
        },
      },
    },
  },
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    fs: {
      strict: true,
      allow: [path.resolve(__dirname)]
    },
    watch: {
      ignored: [
        '**/screenshots/**',
        '**/public/**',
        '**/*.tmp',
        '**/*.png',
        '**/*.jpg',
        '**/node_modules/**',
        '**/.git/**',
        '**/.vite/**',
        '**/System Volume Information/**',
        '**/\$RECYCLE.BIN/**'
      ]
    }
  }
});
