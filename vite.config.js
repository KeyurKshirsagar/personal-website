import { defineConfig } from 'vite';
import { resolve } from 'node:path';

// Custom domain (keyurk.me) is served at site root — base stays '/'.
export default defineConfig({
  base: '/',
  build: {
    rollupOptions: {
      input: {
        home: resolve(import.meta.dirname, 'index.html'),
        work: resolve(import.meta.dirname, 'work/index.html'),
        projects: resolve(import.meta.dirname, 'projects/index.html'),
      },
    },
  },
});
