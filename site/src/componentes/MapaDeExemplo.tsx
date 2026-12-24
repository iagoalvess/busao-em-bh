import { useEffect, useMemo, useRef, useState } from 'react'
import { Mapa } from '@/mapa/Mapa'
import type { Cena } from '@/mapa/mapa-gl'
import { lugarEm, metrosNoTrajeto, montarTrajeto, type Trajeto } from '@/mapa/trajeto'
import { linhasDoPonto } from '@/utils/dados'
import { carregarLinha } from '../aovivo/dados'

const LINHA = '9202'
const PONTO_ID = '14793370'
/** 18 km/h: onde desenhar um ônibus que está a tantos minutos. */
const METROS_POR_MIN = 300

interface Exemplo {
  ponto: { lat: number; lon: number }
  trajeto: Trajeto
  metrosDoPonto: number
}

async function carregar(): Promise<Exemplo | null> {
  const dados = await carregarLinha(LINHA)
  const ponto = dados.pontos.find((p) => p.id === PONTO_ID)
  const padrao = linhasDoPonto(dados, PONTO_ID).find((o) => o.padroes[0]?.sentido === 0)?.padroes[0]
  const codigo = padrao && dados.tracados[padrao.id]
  if (!ponto || !codigo) return null
  const trajeto = montarTrajeto(codigo)
  const dt = padrao.dist[padrao.pontos.indexOf(PONTO_ID)] ?? 0
  const metrosDoPonto = metrosNoTrajeto(trajeto, ponto, dt, padrao.fator)
  return metrosDoPonto === null ? null : { ponto, trajeto, metrosDoPonto }
}

/** O mapa da extensão com ruas e trajeto reais e ônibus de exemplo, nos minutos que a tela mostra. */
export function MapaDeExemplo({ minutos, agora }: { minutos: number[]; agora: number }) {
  const raiz = useRef<HTMLDivElement>(null)
  const [ligado, setLigado] = useState(false)
  const [exemplo, setExemplo] = useState<Exemplo | null>(null)

  useEffect(() => {
    if (!raiz.current) return
    const vigia = new IntersectionObserver(([e]) => e?.isIntersecting && setLigado(true), {
      rootMargin: '200px',
    })
    vigia.observe(raiz.current)
    return () => vigia.disconnect()
  }, [])
  useEffect(() => {
    if (ligado) carregar().then(setExemplo, () => {})
  }, [ligado])

  const cena = useMemo((): Cena => {
    if (!exemplo) return { ponto: null, trajeto: null, metrosDoPonto: null, onibus: [] }
    const { ponto, trajeto, metrosDoPonto } = exemplo
    return {
      ponto: [ponto.lon, ponto.lat],
      trajeto,
      metrosDoPonto,
      onibus: minutos.map((m) => {
        const metros = Math.max(0, metrosDoPonto - m * METROS_POR_MIN)
        // A hora de chegada identifica o ônibus de um minuto para o outro.
        return {
          id: String(agora + m * 60_000),
          rotulo: m < 1 ? 'já' : `${m} min`,
          lugar: lugarEm(trajeto, metros),
          metros,
        }
      }),
    }
  }, [exemplo, minutos, agora])

  return (
    <div ref={raiz}>
      <Mapa ligado={ligado} compacto cena={cena} />
    </div>
  )
}
