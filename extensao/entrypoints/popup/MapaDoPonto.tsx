import { useEffect, useMemo, useState } from 'react'
import { browser } from 'wxt/browser'
import { montarCena, type OnibusNoMapa } from '@/mapa/cena'
import { Mapa } from '@/mapa/Mapa'
import { montarTrajeto } from '@/mapa/trajeto'
import type { Padrao, Ponto } from '@/utils/tipos-dados'

let tracados: Promise<Record<string, string>> | null = null
/** O desenho das linhas de BH; o das metropolitanas já vem no próprio padrão. */
const carregarTracados = () =>
  (tracados ??= fetch((browser.runtime.getURL as (c: string) => string)('/dados/tracados.json')).then(
    (r) => r.json() as Promise<Record<string, string>>,
  ))

/** O mapa do popup. Sem o desenho da linha, mostra o ponto e os ônibus mesmo assim. */
export function MapaDoPonto({
  ponto,
  padroes,
  onibus,
}: {
  ponto: Ponto | undefined
  padroes: readonly Padrao[]
  onibus: readonly OnibusNoMapa[]
}) {
  const [deBH, setDeBH] = useState<Record<string, string>>({})
  useEffect(() => {
    carregarTracados().then(setDeBH, () => {})
  }, [])
  const padrao = padroes.find((p) => p.id === onibus[0]?.padraoId) ?? padroes[0]
  const codigo = padrao && (padrao.mobilibus?.tracado ?? deBH[padrao.id])
  const trajeto = useMemo(() => (codigo ? montarTrajeto(codigo) : null), [codigo])
  const cena = useMemo(() => montarCena(ponto, padrao, trajeto, onibus), [ponto, padrao, trajeto, onibus])
  return <Mapa ligado compacto cena={cena} />
}
