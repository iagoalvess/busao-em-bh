// Posição dos ônibus de uma linha, para a página. O navegador não consegue ler o feed da Prefeitura
// (falta o CORS), então quem lê é esta função: busca o arquivo inteiro, guarda por 20 s e devolve só as
// linhas pedidas. GET /api/onibus?nl=605,612 (os códigos NL do feed). Não recebe o ponto da pessoa.
const FEED = 'https://temporeal.pbh.gov.br/?param=C'
const VALIDADE_S = 20
const LIMITE_MS = 10_000
/** De 1 a 60 códigos: a linha com mais códigos tem bem menos que isso. */
const NL_VALIDO = /^\d{1,6}(,\d{1,6}){0,59}$/

/** Cabeçalho do CSV + só os ônibus dos NL pedidos; `total` é quantos vieram no arquivo inteiro. */
export function filtrarCsv(csv, nls) {
  const [cabecalho = '', ...linhas] = csv.split(/\r?\n/)
  const coluna = cabecalho.split(';').findIndex((c) => c.trim().toUpperCase() === 'NL')
  if (coluna < 0) return null
  const pedidos = new Set(nls)
  const onibus = linhas.filter((l) => l.trim() !== '')
  const daLinha = onibus.filter((l) => pedidos.has((l.split(';')[coluna] ?? '').trim()))
  return { csv: [cabecalho, ...daLinha].join('\n'), total: onibus.length }
}

const falha = (status, motivo) => new Response(motivo, { status, headers: { 'Cache-Control': 'no-store' } })

/** O arquivo inteiro, do cache do data center ou da Prefeitura. */
async function lerFeed(origem, waitUntil) {
  const chave = new Request(new URL('/api/onibus', origem))
  const guardado = await caches.default.match(chave)
  if (guardado) return guardado.text()

  const resposta = await fetch(FEED, {
    headers: { 'User-Agent': 'cade-o-busao (+https://cadeobusao.pages.dev)' },
    signal: AbortSignal.timeout(LIMITE_MS),
  })
  const csv = await resposta.text()
  // O firewall da Prefeitura responde uma página HTML; o feed é CSV.
  if (!resposta.ok || csv.trimStart().startsWith('<')) throw new Error(`HTTP ${resposta.status}`)
  waitUntil(
    caches.default.put(
      chave,
      new Response(csv, { headers: { 'Cache-Control': `public, max-age=${VALIDADE_S}` } }),
    ),
  )
  return csv
}

export async function onRequestGet({ request, waitUntil }) {
  const nl = new URL(request.url).searchParams.get('nl') ?? ''
  if (!NL_VALIDO.test(nl)) return falha(400, 'Informe a linha: ?nl=605')
  try {
    const filtrado = filtrarCsv(await lerFeed(request.url, waitUntil), nl.split(','))
    if (!filtrado) return falha(502, 'A Prefeitura mudou o formato')
    return new Response(filtrado.csv, {
      headers: {
        'Content-Type': 'text/csv; charset=utf-8',
        'Cache-Control': 'no-store',
        'X-Total-Onibus': String(filtrado.total),
      },
    })
  } catch (erro) {
    console.error('feed da PBH:', erro)
    return falha(502, 'A Prefeitura não respondeu')
  }
}
