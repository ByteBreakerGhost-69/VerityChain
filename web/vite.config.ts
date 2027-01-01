import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const api = 'http://localhost:8787'
export default defineConfig({
  base: './',
  plugins: [react()],
  server: { proxy: Object.fromEntries(['/api', '/status', '/log', '/issuers', '/.well-known'].map((p) => [p, api])) },
})
