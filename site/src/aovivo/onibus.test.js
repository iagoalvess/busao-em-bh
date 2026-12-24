// A função do Cloudflare (functions/api/onibus.js). O teste fica aqui porque todo arquivo de functions/ vira rota.
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { filtrarCsv, onRequestGet } from '../../../functions/api/onibus.js'

const CSV =
  'EV; HR; LT; LG; NV; VL; NL; DG; SV; DT\r\n105;1;-19,8;-43,9;11255;35;605;83;1;235\r\n105;1;-19,8;-43,9;10710;0;740;12;2;9\r\n'
const pedir = (busca) => {
  const guardar = []
  return onRequestGet({
    request: new Request(`https://x.dev/api/onibus${busca}`),
    waitUntil: (p) => guardar.push(p),
  })
}

let cache
beforeEach(() => {
  cache = new Map()
  vi.stubGlobal('caches', {
    default: {
      match: async (r) => cache.get(r.url)?.clone(),
      put: async (r, resposta) => void cache.set(r.url, resposta),
    },
  })
  vi.stubGlobal(
    'fetch',
    vi.fn(async () => new Response(CSV)),
  )
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('filtra pela linha e conta o arquivo inteiro', () => {
  const r = filtrarCsv(CSV, ['605'])
  expect(r.total).toBe(2)
  expect(r.csv.split('\n')).toHaveLength(2)
  expect(r.csv).toContain('11255')
  expect(filtrarCsv('A;B\n1;2', ['605'])).toBeNull()
})

test('duas linhas diferentes usam a mesma busca na Prefeitura', async () => {
  const a = await pedir('?nl=605')
  const b = await pedir('?nl=740,999')
  expect(await a.text()).toContain('11255')
  expect(await b.text()).toContain('10710')
  expect(b.headers.get('X-Total-Onibus')).toBe('2')
  expect(fetch).toHaveBeenCalledTimes(1)
})

test('recusa pedido sem linha ou com lixo, sem chamar a Prefeitura', async () => {
  for (const busca of ['', '?nl=', '?nl=605;1', '?nl=https://x'])
    expect((await pedir(busca)).status).toBe(400)
  expect(fetch).not.toHaveBeenCalled()
})

test('bloqueio do firewall vira 502 e não fica no cache', async () => {
  fetch.mockResolvedValue(new Response('<html>Acesso Bloqueado</html>', { status: 403 }))
  expect((await pedir('?nl=605')).status).toBe(502)
  expect(cache.size).toBe(0)
})
