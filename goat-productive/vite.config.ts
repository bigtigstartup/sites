/// <reference types="vitest/config" />
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig } from 'vite'

// Configuração do Vite (o "motor" que roda e empacota o app).
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // base './' faz o app funcionar dentro de uma subpasta do GitHub Pages
  // (ex.: https://usuario.github.io/sites/goat-productive/).
  base: './',
  test: {
    // Os testes rodam num "navegador falso" com IndexedDB simulado.
    environment: 'node',
    setupFiles: ['./src/testes/setup.ts'],
  },
})
