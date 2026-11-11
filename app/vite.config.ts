import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

export default defineConfig({
  root: path.resolve(__dirname),
  plugins: [react()],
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
