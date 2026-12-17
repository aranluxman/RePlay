import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// three.js is loaded with a dynamic import from the hero, so it already ships as its own chunk.
export default defineConfig({
  plugins: [react(), tailwindcss()],
})
