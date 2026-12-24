// Onde o ônibus está no desenho da linha. O feed dá latitude e longitude (com o erro do GPS) e o DT,
// os metros andados na viagem; juntos dizem em que passagem ele está quando a linha usa a mesma rua duas vezes.
import { decodificarPolyline, montarTracado, projetar, type Tracado } from '@/utils/rota'

export type Coordenada = [lon: number, lat: number]

export interface Trajeto {
  coordenadas: Coordenada[]
  tracado: Tracado
}

/** O DT e o traçado discordam um pouco: procura a posição a partir de alguns metros antes. */
const FOLGA_M = 600
/** Mais longe que isto do desenho, o ônibus está em desvio ou garagem. */
const FORA_DA_ROTA_M = 80

export function montarTrajeto(polyline: string): Trajeto {
  const pontos = decodificarPolyline(polyline)
  return { coordenadas: pontos.map((p) => [p.lon, p.lat]), tracado: montarTracado(pontos) }
}

/** Metros desde o início do desenho, ou null se está fora dele. `dt` e `fator` são os do padrão. */
export function metrosNoTrajeto(
  trajeto: Trajeto,
  lugar: { lat: number; lon: number },
  dt: number,
  fator: number,
): number | null {
  const p = projetar(trajeto.tracado, lugar, Math.max(0, dt / fator - FOLGA_M), FORA_DA_ROTA_M)
  return p && p.afastamentoM <= FORA_DA_ROTA_M ? p.metros : null
}

export function lugarEm({ tracado, coordenadas }: Trajeto, metros: number): Coordenada {
  const { acum } = tracado
  let i = acum.findIndex((m) => m >= metros)
  if (i < 0) i = acum.length - 1
  if (i === 0) return coordenadas[0]!
  const [a, b] = [coordenadas[i - 1]!, coordenadas[i]!]
  const inicio = acum[i - 1] ?? 0
  const f = Math.min(1, (metros - inicio) / ((acum[i] ?? 0) - inicio || 1))
  return [a[0] + f * (b[0] - a[0]), a[1] + f * (b[1] - a[1])]
}

/** O pedaço do desenho entre duas distâncias. */
export function pedaco(trajeto: Trajeto, de: number, ate: number): Coordenada[] {
  if (ate <= de) return []
  const meio = trajeto.coordenadas.filter((_, i) => {
    const m = trajeto.tracado.acum[i] ?? 0
    return m > de && m < ate
  })
  return [lugarEm(trajeto, de), ...meio, lugarEm(trajeto, ate)]
}
