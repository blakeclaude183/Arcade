import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { viteSingleFile } from 'vite-plugin-singlefile'

// SINGLE=1 builds one self-contained index.html (used for the preview link).
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), ...(process.env.SINGLE ? [viteSingleFile()] : [])],
  // accounts API (server/) during `npm run dev`; run it with `npm run api`
  server: { proxy: { '/api': 'http://localhost:8787' } },
})
