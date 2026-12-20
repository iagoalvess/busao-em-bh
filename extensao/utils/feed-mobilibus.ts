// Tempo real das linhas da Região Metropolitana: a mesma chamada da página pública de horários da
// Mobilibus (editor.mobilibus.com/web/bus2you/{projeto}). Diferenças para o feed da PBH (docs/rmbh.md):
// - é por linha, não um arquivo da cidade toda;
// - traz latitude, longitude, hora da leitura (`pt`) e a viagem (`tid`), sem o DT: o DT é a projeção
//   da posição no traçado do padrão (rota.ts), a partir do DT anterior do mesmo ônibus;
// - não traz velocidade nem o total de linhas (sem controle de resposta parcial).
import type { MemoriaEta } from './eta'
import { IDADE_MAXIMA_MS, type LeituraOnibus, type ResultadoFeed } from './feed'
import { epochDaHoraDeBrasilia } from './horario'
import { decodificarPolyline, montarTracado, projetar, type Tracado } from './rota'
import type { Padrao } from './tipos-dados'

export const ENDERECO_MOBILIBUS = 'https://editor.mobilibus.com/web/get-route-realtime-info'
const FUTURO_TOLERADO_MS = 60_000
const TEMPO_LIMITE_MS = 15_000
/** Leitura mais longe que isto do traçado não está na rota (garagem, desvio): fica de fora. */
export const FORA_DA_ROTA_M = 150
/**
 * Recuo aceito na projeção (ruído do GPS) antes de procurar do início do traçado. Pequeno de propósito:
 * em linha de ida e volta pela mesma avenida, a volta passa por cima da ida; com um recuo maior, a
 * projeção ficava na ida e "andava para trás" junto com o ônibus (validação de 20/12/2026, docs/rmbh.md).
 */
const RECUO_M = 50

export interface VeiculoMobilibus {
  id: string
  lat: number
  lon: number
  /** hora da leitura, epoch ms (já corrigida: a Mobilibus manda a hora de Brasília como UTC) */
  pt: number
  /** viagem (tripId do padrão) */
  tid: number
  /** rumo em graus (0 = norte); o `dir` da Mobilibus, conferido contra o movimento real em 20/12/2026 */
  rumo?: number
}

const tracados = new Map<string, Tracado>()
function tracadoDo(padrao: Padrao): Tracado | null {
  if (!padrao.mobilibus) return null
  let t = tracados.get(padrao.id)
  if (!t) {
    t = montarTracado(decodificarPolyline(padrao.mobilibus.tracado))
    tracados.set(padrao.id, t)
  }
  return t
}

/** DT do ônibus no padrão: projeção à frente do DT anterior; se não cair na rota, do início (viagem nova). */
export function dtNoPadrao(
  padrao: Padrao,
  v: Pick<VeiculoMobilibus, 'lat' | 'lon' | 'rumo'>,
  dtAnterior: number | null,
): number | null {
  const t = tracadoDo(padrao)
  if (!t) return null
  // Ordem: à frente do DT anterior e no rumo do ônibus; do início, no rumo; e, se o rumo não servir
  // (ônibus parado, rumo velho), as mesmas duas sem ele.
  const desde = dtAnterior === null ? null : Math.max(0, dtAnterior - RECUO_M)
  const rumos = v.rumo === undefined ? [undefined] : [v.rumo, undefined]
  for (const rumo of rumos) {
    for (const inicio of desde === null ? [0] : [desde, 0]) {
      const proj = projetar(t, v, inicio, undefined, rumo)
      if (proj && proj.afastamentoM <= FORA_DA_ROTA_M) return Math.round(proj.metros)
    }
  }
  return null
}

/** Converte a resposta da Mobilibus nas leituras que o resto da conta já entende. Não lança exceção. */
export function lerVeiculos(
  veiculos: readonly VeiculoMobilibus[],
  padroes: readonly Padrao[],
  memoria: MemoriaEta,
  agora: number,
): ResultadoFeed {
  const porTid = new Map(padroes.flatMap((p) => p.nl.map((tid) => [tid, p] as const)))
  const leituras: LeituraOnibus[] = []
  let semSinal = 0
  for (const v of veiculos) {
    const padrao = porTid.get(v.tid)
    if (!padrao) continue
    if (!Number.isFinite(v.lat) || !Number.isFinite(v.lon) || !Number.isFinite(v.pt)) continue
    const veiculo = `${padrao.mobilibus?.projeto ?? ''}:${v.id}`
    const anterior = memoria.veiculos[veiculo]
    const dt = dtNoPadrao(padrao, v, anterior && anterior.nl === v.tid ? anterior.dt : null)
    if (agora - v.pt > IDADE_MAXIMA_MS || v.pt - agora > FUTURO_TOLERADO_MS || dt === null) {
      semSinal++
      continue
    }
    leituras.push({
      veiculo,
      nl: v.tid,
      sv: padrao.sentido === 1 ? 2 : 1,
      distancia: dt,
      instante: v.pt,
      lat: v.lat,
      lon: v.lon,
      velocidade: Number.NaN,
    })
  }
  return { ok: true, leituras, daLinha: veiculos.length, semSinal, totalLinhas: null }
}

/** Busca os ônibus das linhas dos padrões (uma chamada por linha) e lê. Erros viram resultado tipado. */
export async function buscarFeedMobilibus(
  padroes: readonly Padrao[],
  memoria: MemoriaEta,
  agora: number,
  buscar: typeof fetch = fetch,
): Promise<ResultadoFeed> {
  const linhas = new Map<string, { project: string; route: string; routeName: string }>()
  for (const p of padroes) {
    if (!p.mobilibus) continue
    const { projeto, rota } = p.mobilibus
    linhas.set(`${projeto}:${rota}`, { project: projeto, route: rota, routeName: p.linha })
  }
  const veiculos: VeiculoMobilibus[] = []
  for (const corpo of linhas.values()) {
    let resposta: Response
    try {
      resposta = await buscar(ENDERECO_MOBILIBUS, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json;charset=utf-8' },
        body: JSON.stringify({ ...corpo, stopId: 0 }),
        cache: 'no-store',
        signal: AbortSignal.timeout(TEMPO_LIMITE_MS),
      })
    } catch (erro) {
      return { ok: false, erro: 'rede', detalhe: erro instanceof Error ? erro.message : String(erro) }
    }
    if (!resposta.ok) return { ok: false, erro: 'http', detalhe: `HTTP ${resposta.status}` }
    try {
      const json = (await resposta.json()) as { vehicles?: unknown }
      if (!Array.isArray(json.vehicles))
        return { ok: false, erro: 'formato', detalhe: 'Resposta sem "vehicles"' }
      for (const v of json.vehicles as Record<string, unknown>[]) {
        veiculos.push({
          id: String(v.id ?? ''),
          lat: Number(v.lat),
          lon: Number(v.lon),
          pt: epochDaHoraDeBrasilia(Number(v.pt)),
          tid: Number(v.tid),
          ...(typeof v.dir === 'number' ? { rumo: v.dir } : {}),
        })
      }
    } catch (erro) {
      return { ok: false, erro: 'formato', detalhe: erro instanceof Error ? erro.message : String(erro) }
    }
  }
  return lerVeiculos(veiculos, padroes, memoria, agora)
}
