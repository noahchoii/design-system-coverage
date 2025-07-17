import path, { resolve } from 'path';

import { defineConfig } from 'vite';

// https://vitejs.dev/config/
export default defineConfig({
  build: {
    lib: {
      entry: resolve(__dirname, 'plugins/code.ts'),
      fileName: 'code',
      formats: ['cjs'],
    },
    emptyOutDir: false,
  },

  resolve: {
    alias: [{ find: '~', replacement: path.resolve(__dirname, 'src') }],
  },
});
