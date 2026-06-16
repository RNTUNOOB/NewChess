import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import path from 'path';

// https://vitejs.dev/config/
export default defineConfig(({ command, mode }) => ({
  root: path.resolve(__dirname, 'src'),
  plugins: [react()],
  
  clearScreen: false,
  server: {
    port: 3000,
    strictPort: true,
  },
  envPrefix: ['VITE_', 'TAURI_'],
  build: {
    outDir: path.resolve(__dirname, 'dist'),
    sourcemap: true,
    minify: !process.env.TAURI_DEBUG ? 'esbuild' : false,
    target: process.env.TAURI_DEBUG ? 'esnext' : 'esnext'
  },
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
}));
