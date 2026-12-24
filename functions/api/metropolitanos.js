// Posição dos ônibus de uma linha metropolitana, para a página. A Mobilibus, como a Prefeitura, não deixa
// outro site ler pelo navegador (falta o CORS). GET /api/metropolitanos?rota=hen5 (o código da linha na
// Mobilibus) devolve o JSON dela, guardado por 20 s. Não recebe o ponto da pessoa. Fonte: docs/rmbh.md.
const ENDERECO = 'https://editor.mobilibus.com/web/get-route-realtime-info'
const PROJETO = '1sb79'
const VALIDADE_S = 20
const LIMITE_MS = 10_000
const ROTA_VALIDA = /^[a-z0-9]{1,8}$/

const responder = (corpo, status, cache) =>
  new Response(corpo, {
    status,
    headers: {
      'Content-Type': status === 200 ? 'application/json; charset=utf-8' : 'text/plain; charset=utf-8',
      'Cache-Control': cache,
    },
  })

export async function onRequestGet({ request, waitUntil }) {
  const rota = new URL(request.url).searchParams.get('rota') ?? ''
  if (!ROTA_VALIDA.test(rota)) return responder('Informe a linha: ?rota=hen5', 400, 'no-store')
  const chave = new Request(new URL(`/api/metropolitanos?rota=${rota}`, request.url))
  try {
    const guardado = await caches.default.match(chave)
    if (guardado) return responder(await guardado.text(), 200, 'no-store')

    const resposta = await fetch(ENDERECO, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json;charset=utf-8',
        'User-Agent': 'busao-em-bh (+https://cadeobusao.pages.dev)',
      },
      // routeName é obrigatório, mas o valor não muda a resposta (conferido em 24/12/2026).
      body: JSON.stringify({ project: PROJETO, route: rota, routeName: rota, stopId: 0 }),
      signal: AbortSignal.timeout(LIMITE_MS),
    })
    const json = await resposta.text()
    // Em erro, ela responde uma página HTML.
    if (!resposta.ok || !json.trimStart().startsWith('{')) throw new Error(`HTTP ${resposta.status}`)
    waitUntil(caches.default.put(chave, responder(json, 200, `public, max-age=${VALIDADE_S}`)))
    return responder(json, 200, 'no-store')
  } catch (erro) {
    console.error('Mobilibus:', erro)
    return responder('A Mobilibus não respondeu', 502, 'no-store')
  }
}
