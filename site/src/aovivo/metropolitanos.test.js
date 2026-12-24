// A função do Cloudflare (functions/api/metropolitanos.js).
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { onRequestGet } from '../../../functions/api/metropolitanos.js'

const pedir = (busca) =>
  onRequestGet({ request: new Request(`https://x.dev/api/metropolitanos${busca}`), waitUntil: () => {} })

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
    vi.fn(
      async (_, { body }) => new Response(JSON.stringify({ vehicles: [{ id: JSON.parse(body).route }] })),
    ),
  )
  vi.spyOn(console, 'error').mockImplementation(() => {})
})
afterEach(() => {
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
})

test('cada linha tem a sua busca, e a repetida sai do cache', async () => {
  expect(await (await pedir('?rota=hen5')).text()).toContain('hen5')
  expect(await (await pedir('?rota=talc')).text()).toContain('talc')
  expect(await (await pedir('?rota=hen5&x=1')).text()).toContain('hen5')
  expect(fetch).toHaveBeenCalledTimes(2)
})

test('recusa pedido sem linha ou com lixo, sem chamar a Mobilibus', async () => {
  for (const busca of ['', '?rota=', '?rota=../x', '?rota=https://x', '?rota=aaaaaaaaa'])
    expect((await pedir(busca)).status).toBe(400)
  expect(fetch).not.toHaveBeenCalled()
})

test('página de erro vira 502 e não fica no cache', async () => {
  fetch.mockResolvedValue(new Response('<!DOCTYPE html>'))
  expect((await pedir('?rota=hen5')).status).toBe(502)
  expect(cache.size).toBe(0)
})
