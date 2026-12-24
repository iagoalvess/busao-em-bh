// Separado de dados.ts para o gerador da página (dados/src/site.ts) poder usar, sem o wxt.
import type { DadosBH } from './tipos-dados.ts'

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
