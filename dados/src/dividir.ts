// A divisão dos dados para a página, sem abrir arquivos.
import type { DadosBH, Padrao } from '../../extensao/utils/tipos-dados.ts'
import type { DadosDaLinha, Indice } from '../../site/src/aovivo/dados.ts'

/** "Pompeia (Principal)" → "Pompeia": o parêntese é a variação da viagem, não o destino. */
export const semVariacao = (destino: string) => destino.replace(/\s*\(.*$/, '').trim() || destino

const metros = (p: Padrao) => p.dist.at(-1) ?? 0

export function dividirDados(
  dados: DadosBH,
  tracados: Record<string, string>,
): { indice: Indice; linhas: DadosDaLinha[] } {
  const padroes: Padrao[] = dados.padroes.map((p) => ({ ...p, destino: semVariacao(p.destino) }))
  const nomes = new Map(dados.linhas.map((l) => [l.numero, l.nome]))
  const opcoes: Indice['opcoes'] = []
  const posicao = new Map<string, number>()
  const doPonto = new Map<string, Set<number>>()
  const daLinha = new Map<string, Padrao[]>()
  const curta = new Map<string, [ponto: string, padrao: Padrao]>()

  /** posição em `opcoes`, criando se for a primeira vez */
  const opcaoDe = (p: Padrao) => {
    // Metropolitana: o destino depende do ponto, então também separa.
    const chave = `${p.linha}:${p.sentido}:${p.mobilibus ? p.destino : ''}`
    let i = posicao.get(chave)
    if (i === undefined) {
      i = opcoes.push([p.linha, nomes.get(p.linha) ?? '', p.destino, p.sentido]) - 1
      posicao.set(chave, i)
    }
    return i
  }

  for (const p of padroes) {
    daLinha.set(p.linha, [...(daLinha.get(p.linha) ?? []), p])
    // No último ponto o ônibus termina: não dá para pegar ali (mesma regra de linhasDoPonto).
    // Metropolitana: uma opção por linha em cada ponto, com o destino da viagem mais curta (linhasDoPonto).
    for (const id of new Set(p.pontos.slice(0, -1))) {
      if (p.mobilibus) {
        const chave = `${id}|${p.linha}`
        const atual = curta.get(chave)
        if (!atual || metros(p) < metros(atual[1])) curta.set(chave, [id, p])
      } else doPonto.set(id, (doPonto.get(id) ?? new Set()).add(opcaoDe(p)))
    }
  }
  for (const [id, p] of curta.values()) doPonto.set(id, (doPonto.get(id) ?? new Set()).add(opcaoDe(p)))

  const porNumero = (a: number, b: number) =>
    (opcoes[a]?.[0] ?? '').localeCompare(opcoes[b]?.[0] ?? '', 'pt-BR', { numeric: true })
  return {
    indice: {
      opcoes,
      pontos: dados.pontos.flatMap((p) => {
        const passam = doPonto.get(p.id)
        return passam ? [[p.id, p.nome, p.lat, p.lon, [...passam].toSorted(porNumero)]] : []
      }),
    },
    linhas: [...daLinha].map(([numero, meus]) => {
      const ids = new Set(meus.flatMap((p) => p.pontos))
      return {
        versao: dados.versao,
        geradoEm: dados.geradoEm,
        linhas: dados.linhas.filter((l) => l.numero === numero),
        pontos: dados.pontos.filter((p) => ids.has(p.id)),
        padroes: meus,
        tracados: Object.fromEntries(meus.flatMap((p) => (tracados[p.id] ? [[p.id, tracados[p.id]!]] : []))),
      }
    }),
  }
}
