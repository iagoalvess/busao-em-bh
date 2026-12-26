import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App.tsx'
import './estilo.css'

const raiz = document.getElementById('root')
if (!raiz) throw new Error('Elemento #root não encontrado.')

const app = (
  <StrictMode>
    <App />
  </StrictMode>
)
// Publicado, o HTML já traz a página pronta (pronto.mjs) e o React só assume; em `npm run dev`, desenha do zero.
if (raiz.childElementCount) hydrateRoot(raiz, app)
else createRoot(raiz).render(app)
