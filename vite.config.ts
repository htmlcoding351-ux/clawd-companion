import { defineConfig } from 'vite';
export default defineConfig({
  base: './', clearScreen: false, server: { port: 1420, strictPort: true, watch: { ignored: ['**/src-tauri/**', '**/android/**'] } },
  build: { target: 'es2022', chunkSizeWarningLimit: 900, rollupOptions: { input: { index: 'index.html', overlay: 'overlay.html', panel: 'panel.html', pet: 'pet.html', lock: 'lock.html' } } },
});
