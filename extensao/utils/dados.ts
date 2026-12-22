// Dados fixos (bh.json): carregamento e buscas usadas na configuração.
import { browser } from 'wxt/browser'
import type { AlvoDoGrupo } from './eta'
import { filtroDoPadrao, type FiltroFeed } from './feed'
import type { DadosBH, Linha, Padrao, Ponto } from './tipos-dados'

export type ResultadoDados = { ok: true; dados: DadosBH } | { ok: false; detalhe: string }

let emCache: Promise<ResultadoDados> | null = null

/** Junta as linhas da Região Metropolitana (rmbh.json) às de BH. Ponto com o mesmo id fica uma vez só. */
export function juntarDados(bh: DadosBH, rmbh: DadosBH | null): DadosBH {
  if (!rmbh) return bh
  const ids = new Set(bh.pontos.map((p) => p.id))
  // 23 linhas do projeto metropolitano têm o número de uma linha de BH (ex.: 101 de Neves e 101 de BH):
  // ganham " RM" para não se misturarem na escolha da linha nem no filtro do sentido.
  const deBH = new Set(bh.linhas.map((l) => l.numero))
  const numero = (n: string) => (deBH.has(n) ? `${n} RM` : n)
  return {
    ...bh,
    pontos: [...bh.pontos, ...rmbh.pontos.filter((p) => !ids.has(p.id))],
    linhas: [...bh.linhas, ...rmbh.linhas.map((l) => ({ ...l, numero: numero(l.numero) }))],
    padroes: [
      ...bh.padroes,
      ...rmbh.padroes.map((p) => ({ ...p, linha: numero(p.linha), sublinha: numero(p.sublinha) })),
    ],
  }
}

/** Carrega `public/dados/bh.json` e `rmbh.json` uma vez por contexto (popup ou service worker). */
export function carregarDados(): Promise<ResultadoDados> {
  emCache ??= (async (): Promise<ResultadoDados> => {
    try {
      // getURL é tipado pelos arquivos de public/; os JSON são gerados à parte.
      const url = browser.runtime.getURL as (caminho: string) => string
      // Sem rmbh.json (build sem as linhas metropolitanas), segue só com BH: arquivo ausente dentro da
      // extensão faz o fetch rejeitar, não responder 404.
      const [resposta, respostaRmbh] = await Promise.all([
        fetch(url('/dados/bh.json')),
        fetch(url('/dados/rmbh.json')).catch(() => null),
      ])
      if (!resposta.ok) return { ok: false, detalhe: `bh.json: HTTP ${resposta.status}` }
      const rmbh = respostaRmbh?.ok ? ((await respostaRmbh.json()) as DadosBH) : null
      return { ok: true, dados: juntarDados((await resposta.json()) as DadosBH, rmbh) }
    } catch (erro) {
      return { ok: false, detalhe: erro instanceof Error ? erro.message : String(erro) }
    }
  })()
  const atual = emCache
  // Falhou: tenta de novo na próxima chamada.
  void atual.then((r) => {
    if (!r.ok && emCache === atual) emCache = null
  })
  return atual
}

/** Minúsculas e sem acento, para a busca. */
export function normalizar(texto: string): string {
  return texto
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
}

export const LIMITE_BUSCA = 20

/** Pontos cujo nome contém todos os trechos digitados (sem acento, sem diferenciar maiúsculas). */
export function buscarPontos(pontos: readonly Ponto[], termo: string, limite = LIMITE_BUSCA): Ponto[] {
  const trechos = normalizar(termo)
    .split(/[\s,]+/)
    .filter(Boolean)
  if (trechos.length === 0 || trechos.join('').length < 2) return []
  // Primeiro quem começa pelo que foi digitado: "amazonas 15" traz o 1518 antes do 5154.
  const comeco: Ponto[] = []
  const meio: Ponto[] = []
  for (const ponto of pontos) {
    const nome = normalizar(ponto.nome)
    if (!trechos.every((t) => nome.includes(t) || ponto.id === t)) continue
    const noComeco = trechos.every((t) => ` ${nome}`.includes(` ${t}`) || ponto.id === t)
    ;(noComeco ? comeco : meio).push(ponto)
    if (comeco.length >= limite) break
  }
  return [...comeco, ...meio].slice(0, limite)
}

/** Uma linha num sentido, com todas as sublinhas (padrões) que passam no ponto. */
export interface OpcaoDeLinha {
  /** "numero:sentido" */
  chave: string
  numero: string
  nome: string
  destino: string
  padroes: Padrao[]
}

/**
 * Índices do ponto no padrão, em ordem (o ponto pode se repetir, caso 3.1). O último ponto do
 * padrão fica de fora: ali o ônibus termina (inclusive quando ele é igual ao primeiro, circular).
 */
export function indicesDoPonto(padrao: Padrao, pontoId: string): number[] {
  const indices: number[] = []
  for (let i = 0; i < padrao.pontos.length - 1; i++) if (padrao.pontos[i] === pontoId) indices.push(i)
  return indices
}

/** Metros do padrão inteiro. */
const extensao = (p: Padrao) => p.dist.at(-1) ?? 0

/**
 * Linhas que passam no ponto, juntando os padrões de mesma linha e sentido num item só.
 * O ponto final de um padrão não conta (o ônibus termina ali).
 *
 * Linha metropolitana (Mobilibus): todos os padrões da linha que passam no ponto viram um item só,
 * sem olhar o sentido. Lá muitos ônibus informam a viagem de ida e volta inteira, que tem outro
 * sentido que a de ida; como o ponto é de um lado da rua, quem passa nele vai para o mesmo lado.
 * O destino mostrado é o do padrão mais curto (a viagem só de ida, quando existe).
 */
export function linhasDoPonto(dados: DadosBH, pontoId: string): OpcaoDeLinha[] {
  const linhas = new Map<string, Linha>(dados.linhas.map((l) => [l.numero, l]))
  const grupos = new Map<string, OpcaoDeLinha>()
  const padroes = dados.padroes
    .filter((p) => indicesDoPonto(p, pontoId).length > 0)
    .toSorted((a, b) => a.id.localeCompare(b.id))
  for (const padrao of padroes) {
    const chave = `${padrao.linha}:${padrao.mobilibus ? 'm' : padrao.sentido}`
    const grupo = grupos.get(chave)
    if (grupo) {
      grupo.padroes.push(padrao)
      if (padrao.mobilibus && extensao(padrao) < Math.min(...grupo.padroes.slice(0, -1).map(extensao)))
        grupo.destino = padrao.destino
    } else {
      grupos.set(chave, {
        chave,
        numero: padrao.linha,
        nome: linhas.get(padrao.linha)?.nome ?? '',
        destino: padrao.destino,
        padroes: [padrao],
      })
    }
  }
  return [...grupos.values()].toSorted(
    (a, b) => a.numero.localeCompare(b.numero, 'pt-BR', { numeric: true }) || a.chave.localeCompare(b.chave),
  )
}

/** Os padrões guardados na configuração, na ordem guardada, sem os que sumiram dos dados. */
export function padroesPorId(dados: DadosBH, ids: readonly string[]): Padrao[] {
  return ids.flatMap((id) => dados.padroes.find((p) => p.id === id) ?? [])
}

/** Os padrões da configuração prontos para a conta: índices e coordenadas do ponto, e o filtro do feed. */
export function montarAlvos(dados: DadosBH, pontoId: string, padraoIds: readonly string[]): AlvoDoGrupo[] {
  const ponto = dados.pontos.find((p) => p.id === pontoId)
  if (!ponto) return []
  return padroesPorId(dados, padraoIds)
    .map((padrao) => ({
      padrao,
      indices: indicesDoPonto(padrao, pontoId),
      ponto: { lat: ponto.lat, lon: ponto.lon },
      filtro: filtroDoPadrao(padrao, dados.padroes),
    }))
    .filter((a) => a.indices.length > 0)
}

// ---------- Recorte: só o que o ciclo precisa da linha escolhida ----------

/**
 * O pedaço do bh.json que o service worker usa a cada ciclo, salvo em `local:recorte` junto com a
 * configuração. Evita reler e processar o bh.json inteiro (2,9 MB) a cada 30 s.
 */
export interface Recorte {
  /** identidade do bh.json de onde saiu (ver VERSAO_DADOS em versao-dados.ts) */
  versao: string
  pontoId: string
  padraoIds: string[]
  /** os padrões da configuração, completos, na ordem guardada */
  padroes: Padrao[]
  /** só o ponto escolhido: a conta usa as coordenadas dele (GPS do caso 1.2) */
  pontos: Ponto[]
  /** filtro do feed de cada padrão, calculado com todos os padrões (o sentido único da linha depende deles) */
  filtros: Record<string, FiltroFeed>
}

export interface OrigemDoRecorte {
  pontoId: string
  padraoIds: readonly string[]
}

export function montarRecorte(dados: DadosBH, config: OrigemDoRecorte, versao: string): Recorte {
  const padroes = padroesPorId(dados, config.padraoIds)
  return {
    versao,
    pontoId: config.pontoId,
    padraoIds: [...config.padraoIds],
    padroes,
    pontos: dados.pontos.filter((p) => p.id === config.pontoId),
    filtros: Object.fromEntries(padroes.map((p) => [p.id, filtroDoPadrao(p, dados.padroes)])),
  }
}

/** O recorte salvo serve para esta configuração e para o bh.json empacotado? */
export function recorteServe(
  recorte: Recorte | null,
  config: OrigemDoRecorte,
  versao: string,
): recorte is Recorte {
  return (
    recorte !== null &&
    recorte.versao === versao &&
    recorte.pontoId === config.pontoId &&
    recorte.padraoIds.length === config.padraoIds.length &&
    recorte.padraoIds.every((id, i) => id === config.padraoIds[i])
  )
}

/** Os alvos da conta a partir do recorte: o mesmo que `montarAlvos` faria com o bh.json inteiro. */
export function alvosDoRecorte(recorte: Recorte): AlvoDoGrupo[] {
  const ponto = recorte.pontos.find((p) => p.id === recorte.pontoId)
  if (!ponto) return []
  return recorte.padroes
    .map((padrao) => ({
      padrao,
      indices: indicesDoPonto(padrao, recorte.pontoId),
      ponto: { lat: ponto.lat, lon: ponto.lon },
      filtro: recorte.filtros[padrao.id] ?? { nl: padrao.nl, sv: [1, 2] },
    }))
    .filter((a) => a.indices.length > 0)
}

/**
 * Usa o recorte salvo se ele serve; senão (ausente, bh.json de outra versão ou configuração trocada)
 * carrega o bh.json e monta outro. `remontado` diz se é preciso gravar.
 */
export async function garantirRecorte(
  salvo: Recorte | null,
  config: OrigemDoRecorte,
  versao: string,
  carregar: () => Promise<ResultadoDados>,
): Promise<{ ok: true; recorte: Recorte; remontado: boolean } | { ok: false; detalhe: string }> {
  if (recorteServe(salvo, config, versao)) return { ok: true, recorte: salvo, remontado: false }
  const carregados = await carregar()
  if (!carregados.ok) return carregados
  return { ok: true, recorte: montarRecorte(carregados.dados, config, versao), remontado: true }
}
