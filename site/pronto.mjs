// Depois do `vite build`: roda o App no Node e põe a página pronta em dist/index.html, para quem não roda JavaScript
// (boa parte dos buscadores e das IAs). O texto é o mesmo da tela, porque sai do mesmo componente.
import { readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import react from '@vitejs/plugin-react'
import { createElement, StrictMode } from 'react'
import { renderToString } from 'react-dom/server'
import { runnerImport } from 'vite'

process.env.NODE_ENV = 'production'
const { module } = await runnerImport('./src/App.tsx', {
  configFile: false,
  root: import.meta.dirname,
  mode: 'production',
  plugins: [react()],
  resolve: { alias: { '@': join(import.meta.dirname, '../extensao') } },
})
const arquivo = join(import.meta.dirname, 'dist/index.html')
const html = readFileSync(arquivo, 'utf8')
const pronto = renderToString(createElement(StrictMode, null, createElement(module.App)))
if (!html.includes('<!--pronto-->') || !pronto.includes('<h1>'))
  throw new Error('A página pronta não entrou no index.html')
writeFileSync(
  arquivo,
  html.replace('<!--pronto-->', () => pronto),
)
