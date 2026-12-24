// O acompanhamento na página: a mesma conta da extensão (passoDoCiclo), com o feed vindo de
// functions/api/onibus.js. Consulta só com a página à vista e por 30 min, para não gastar à toa.
import { useCallback, useEffect, useState } from 'react'
import type { UltimaConsulta } from '@/utils/armazenamento'
import { memoriaVazia, type AlvoDoGrupo, type SituacaoOnibus } from '@/utils/eta'
import { buscarFeed } from '@/utils/feed'
import { passoDoCiclo, type EstadoDoCiclo } from '@/utils/passo'

const INTERVALO_MS = 30_000
/** Com o próximo ônibus a mais de 15 min, consulta na metade do ritmo. */
const INTERVALO_LONGE_MS = 60_000
const LONGE_S = 15 * 60
const DURACAO_MS = 30 * 60_000

export interface OnibusNoMapa {
  veiculo: string
  segundos: number
  situacao: SituacaoOnibus
  padraoId: string
  /** índice do ponto da pessoa no padrão */
  indice: number
  lat: number
  lon: number
  dt: number
}

export interface Acompanhamento {
  consulta: UltimaConsulta | null
  onibus: OnibusNoMapa[]
  /** passou dos 30 min: parou de consultar até a pessoa pedir */
  parado: boolean
  continuar: () => void
}

const SEM_NADA: { consulta: UltimaConsulta | null; onibus: OnibusNoMapa[] } = { consulta: null, onibus: [] }

/** `alvos` null: nada escolhido ainda. Trocar o array recomeça do zero. */
export function useAcompanhar(alvos: AlvoDoGrupo[] | null): Acompanhamento {
  const [resultado, setResultado] = useState(SEM_NADA)
  const [parado, setParado] = useState(false)

  // Outra linha: não mostra o resultado da anterior enquanto a primeira consulta não volta.
  const [alvosVistos, setAlvosVistos] = useState(alvos)
  if (alvos !== alvosVistos) {
    setAlvosVistos(alvos)
    setResultado(SEM_NADA)
    setParado(false)
  }

  useEffect(() => {
    if (!alvos?.length || parado) return
    const nl = [...new Set(alvos.flatMap((a) => a.filtro.nl))].toSorted((a, b) => a - b)
    const endereco = `/api/onibus?nl=${nl.join(',')}`
    const fim = Date.now() + DURACAO_MS
    let estado: EstadoDoCiclo = {
      memoria: memoriaVazia(),
      totais: [],
      manual: { ate: null, alvo: null, habitualParadoAte: null },
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    let ocupado = false
    let ultima = 0
    let cancelado = false

    const consultar = async () => {
      clearTimeout(timer)
      if (ocupado || document.hidden) return
      if (Date.now() > fim) {
        setParado(true)
        return
      }
      ocupado = true
      // Os dois sentidos: a troca de SV sem zerar o DT só aparece assim (extensao/utils/ciclo.ts).
      const feed = await buscarFeed({ nl, sv: [1, 2] }, Date.now(), fetch, endereco)
      ocupado = false
      if (cancelado) return
      const agora = Date.now()
      ultima = agora
      const passo = passoDoCiclo(estado, alvos, feed, agora)
      let espera = INTERVALO_MS
      if (!passo.descartado && passo.situacao) {
        estado = passo.estado
        const chegadas = passo.situacao.tipo === 'chegadas' ? passo.situacao.chegadas : []
        if ((chegadas[0]?.segundos ?? 0) > LONGE_S) espera = INTERVALO_LONGE_MS
        setResultado({
          consulta: { instante: agora, situacao: passo.situacao },
          onibus: chegadas.flatMap(({ veiculo, segundos, situacao, padraoId, indice }) => {
            const v = estado.memoria.veiculos[veiculo]
            return v
              ? [{ veiculo, segundos, situacao, padraoId, indice, lat: v.lat, lon: v.lon, dt: v.dt }]
              : []
          }),
        })
      }
      timer = setTimeout(() => void consultar(), espera)
    }

    const aoMudarVisibilidade = () => {
      if (document.hidden) clearTimeout(timer)
      else if (Date.now() - ultima >= INTERVALO_MS) void consultar()
      else timer = setTimeout(() => void consultar(), INTERVALO_MS - (Date.now() - ultima))
    }
    document.addEventListener('visibilitychange', aoMudarVisibilidade)
    void consultar()
    return () => {
      cancelado = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', aoMudarVisibilidade)
    }
  }, [alvos, parado])

  const continuar = useCallback(() => setParado(false), [])
  return { ...resultado, parado, continuar }
}
