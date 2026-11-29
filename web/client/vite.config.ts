import { fileURLToPath, URL } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  server: {
    host: '127.0.0.1',
    port: 5173,
    // 개발 중에는 BE(web/server)로 프록시 → CORS 설정 없이 같은 origin처럼 호출
    proxy: {
      '/api': 'http://127.0.0.1:8085',
    },
  },
});
