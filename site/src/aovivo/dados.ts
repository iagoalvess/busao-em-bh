// Os arquivos de site/public/dados, gerados por dados/src/site.ts (que também importa estes tipos, sem o @/).
import type { DadosBH, Ponto } from '../../../extensao/utils/tipos-dados.ts'

/** Uma linha num sentido: número, nome, destino e sentido. */
export type Opcao = [numero: string, nome: string, destino: string, sentido: 0 | 1]

export interface Indice {
  opcoes: Opcao[]
  /** `opcoes`: posições em Indice.opcoes das linhas que passam no ponto */
  pontos: [id: string, nome: string, lat: number, lon: number, opcoes: number[]][]
}

/** Uma linha inteira, com o desenho de cada padrão (polyline codificada; o das metropolitanas vem no padrão). */
export interface DadosDaLinha extends DadosBH {
  tracados: Record<string, string>
}

export interface PontoComLinhas extends Ponto {
  opcoes: Opcao[]
}

async function ler<T>(caminho: string): Promise<T> {
  const r = await fetch(caminho)
  if (!r.ok) throw new Error(`${caminho}: HTTP ${r.status}`)
  return (await r.json()) as T
}

export async function carregarPontos(): Promise<PontoComLinhas[]> {
  const indice = await ler<Indice>('/dados/indice.json')
  return indice.pontos.map(([id, nome, lat, lon, opcoes]) => ({
    id,
    nome,
    lat,
    lon,
    opcoes: opcoes.flatMap((i) => (indice.opcoes[i] ? [indice.opcoes[i]] : [])),
  }))
}

/** "100 PL" → "100-PL.json" */
export const arquivoDaLinha = (numero: string) => `${numero.replaceAll(' ', '-')}.json`

export const carregarLinha = (numero: string) => ler<DadosDaLinha>(`/dados/linhas/${arquivoDaLinha(numero)}`)
