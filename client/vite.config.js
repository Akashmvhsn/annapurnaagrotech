import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://13.211.209.188:5000',
      '/uploads': 'http://13.211.209.188:5000',
    },
  },
});
