import { fileURLToPath } from 'node:url'
import react from '@vitejs/plugin-react'
import { defineConfig, type Connect, type Plugin } from 'vite'

const caminho = (relativo: string) => fileURLToPath(new URL(relativo, import.meta.url))

const atender: Connect.NextHandleFunction = (req, res, next) => {
  const url = new URL(req.originalUrl ?? '', 'http://localhost')
  const funcao = /^\/api\/(\w+)$/.exec(url.pathname)?.[1]
  if (!funcao) return next()
  void (async () => {
    const { onRequestGet } = await import(new URL(`../functions/api/${funcao}.js`, import.meta.url).href)
    const request = new Request(url)
    const r: Response = await onRequestGet({ request, waitUntil: () => {} })
    res.writeHead(r.status, Object.fromEntries(r.headers))
    res.end(await r.text())
  })().catch(next)
}

/** Em desenvolvimento, /api/* roda as mesmas funções do Cloudflare (functions/api/). */
function apiLocal(): Plugin {
  const guardados = new Map<string, { resposta: Response; ate: number }>()
  Object.assign(globalThis, {
    caches: {
      default: {
        match: async (r: Request) => {
          const g = guardados.get(r.url)
          return g && g.ate > Date.now() ? g.resposta.clone() : undefined
        },
        put: async (r: Request, resposta: Response) =>
          void guardados.set(r.url, { resposta, ate: Date.now() + 20_000 }),
      },
    },
  })
  return {
    name: 'api-local',
    configureServer: (s) => void s.middlewares.use(atender),
    configurePreviewServer: (s) => void s.middlewares.use(atender),
  }
}

export default defineConfig({
  plugins: [react(), apiLocal()],
  // A janelinha do computador e o cartão do mapa usam as telas da própria extensão (extensao/entrypoints/popup).
  resolve: { alias: { '@': caminho('../extensao') } },
  build: { rolldownOptions: { input: [caminho('index.html'), caminho('privacidade.html')] } },
})
