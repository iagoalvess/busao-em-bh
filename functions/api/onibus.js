// Teste de acesso: a Prefeitura responde a um servidor do Cloudflare? Repassa o CSV, com cache de 20 s.
const FEED = 'https://temporeal.pbh.gov.br/?param=C'

export const onRequestGet = async ({ request, waitUntil }) => {
  const chave = new Request(new URL('/api/onibus', request.url))
  const guardado = await caches.default.match(chave)
  if (guardado) return guardado

  const falha = (motivo) =>
    new Response(`indisponível: ${motivo}`, { status: 502, headers: { 'Cache-Control': 'no-store' } })
  try {
    const r = await fetch(FEED, {
      headers: { 'User-Agent': 'cade-o-busao (+https://cadeobusao.pages.dev)' },
      signal: AbortSignal.timeout(10_000),
    })
    const texto = await r.text()
    // O firewall responde HTML; o feed é CSV.
    if (!r.ok || texto.trimStart().startsWith('<')) return falha(`a Prefeitura respondeu ${r.status}`)
    const resposta = new Response(texto, {
      headers: { 'Content-Type': 'text/csv; charset=utf-8', 'Cache-Control': 'public, max-age=20' },
    })
    waitUntil(caches.default.put(chave, resposta.clone()))
    return resposta
  } catch (erro) {
    return falha(erro.name)
  }
}
