import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Rutas relativas: sirve igual en la raíz de un dominio que en una subcarpeta (GitHub Pages: /hybridlog/)
  base: './',
  plugins: [react()],
  server: {
    host: true,
    port: 5173
  }
})
