import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  base: './', // relative paths so Electron works cleanly from file://
  server: {
    port: 5173,
    strictPort: true
  }
});
