import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite abrir la app compilada desde cualquier carpeta o desde Electron.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { chunkSizeWarningLimit: 1200 },
});
