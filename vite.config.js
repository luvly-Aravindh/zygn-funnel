import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';

export default defineConfig({
  base: '/',

  plugins: [react()],

  build: {
    rollupOptions: {
      input: {
        editorial: resolve(__dirname, 'index.html'),
        audit: resolve(__dirname, 'audit.html'),
        thanks: resolve(__dirname, 'thanks.html'),
      },
    },
  },
});