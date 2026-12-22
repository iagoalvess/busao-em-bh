import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

const caminho = (relativo: string) => fileURLToPath(new URL(relativo, import.meta.url))

export default defineConfig({
  plugins: [react()],
  // A demonstração usa as telas da própria extensão (extensao/entrypoints/popup).
  resolve: { alias: { '@': caminho('../extensao') } },
  build: { rolldownOptions: { input: [caminho('index.html'), caminho('privacidade.html')] } },
})
