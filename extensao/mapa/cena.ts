// O que o mapa mostra, montado a partir da última consulta. O mesmo na extensão e na página.
import type { MemoriaEta } from '@/utils/eta'
import { minutosAte, type Situacao } from '@/utils/regras'
import type { Padrao, Ponto } from '@/utils/tipos-dados'
import type { Cena } from './mapa-gl'
import { metrosNoTrajeto, type Trajeto } from './trajeto'

export interface OnibusNoMapa {
  veiculo: string
  segundos: number
  noPonto: boolean
  padraoId: string
  /** índice do ponto da pessoa no padrão */
  indice: number
  lat: number
  lon: number
  dt: number
}

/** As chegadas mostradas, com a última posição de cada ônibus. */
export function onibusNoMapa(situacao: Situacao, memoria: MemoriaEta): OnibusNoMapa[] {
  if (situacao.tipo !== 'chegadas') return []
  return situacao.chegadas.flatMap((c) => {
    const v = memoria.veiculos[c.veiculo]
    return v
      ? [
          {
            veiculo: c.veiculo,
            segundos: c.segundos,
            noPonto: c.situacao === 'no-ponto',
            padraoId: c.padraoId,
            indice: c.indice,
            lat: v.lat,
            lon: v.lon,
            dt: v.dt,
          },
        ]
      : []
  })
}

/** `padrao` e `trajeto` são os da variação do próximo ônibus. */
export function montarCena(
  ponto: Ponto | undefined,
  padrao: Padrao | undefined,
  trajeto: Trajeto | null,
  onibus: readonly OnibusNoMapa[],
): Cena {
  const metros = (onde: { lat: number; lon: number }, dt: number) =>
    trajeto && padrao ? metrosNoTrajeto(trajeto, onde, dt, padrao.fator) : null
  const indice = onibus[0]?.indice ?? (ponto ? padrao?.pontos.indexOf(ponto.id) : 0) ?? 0
  return {
    ponto: ponto ? [ponto.lon, ponto.lat] : null,
    trajeto,
    metrosDoPonto: ponto ? metros(ponto, padrao?.dist[indice] ?? 0) : null,
    onibus: onibus.map((o) => ({
      id: o.veiculo,
      rotulo: o.segundos < 60 || o.noPonto ? 'já' : `${minutosAte(o.segundos)} min`,
      lugar: [o.lon, o.lat],
      metros: o.padraoId === padrao?.id ? metros(o, o.dt) : null,
    })),
  }
}
