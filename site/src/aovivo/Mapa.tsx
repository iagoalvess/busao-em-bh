import { useEffect, useRef, useState } from 'react'
import type { Tema } from './estilo-mapa'
import type { Cena, Folga, MapaDoBusao } from './mapa-gl'

const temaAtual = (): Tema => (document.documentElement.dataset.tema === 'claro' ? 'claro' : 'escuro')
/** No computador o cartão fica por cima do mapa, à esquerda; no celular, embaixo. */
const folga = (): Folga =>
  matchMedia('(max-width: 820px)').matches
    ? { top: 55, right: 95, bottom: 65, left: 45 }
    : { top: 90, right: 90, bottom: 80, left: 430 }

/** `ligado`: a seção chegou perto da tela; só então a biblioteca do mapa é baixada. */
export function Mapa({ ligado, cena }: { ligado: boolean; cena: Cena }) {
  const caixa = useRef<HTMLDivElement>(null)
  const [mapa, setMapa] = useState<MapaDoBusao | null>(null)
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    if (!ligado) return
    let novo: MapaDoBusao | null = null
    let cancelado = false
    void import('./mapa-gl')
      .then(({ MapaDoBusao: Classe }) => {
        if (cancelado || !caixa.current) return
        novo = new Classe(caixa.current, temaAtual(), folga)
        setMapa(novo)
      })
      // Sem WebGL ou sem rede: a página continua com os minutos.
      .catch(() => setFalhou(true))
    const vigia = new MutationObserver(() => novo?.trocarTema(temaAtual()))
    vigia.observe(document.documentElement, { attributeFilter: ['data-tema'] })
    return () => {
      cancelado = true
      vigia.disconnect()
      novo?.remover()
      setMapa(null)
    }
  }, [ligado])

  useEffect(() => mapa?.mostrar(cena), [mapa, cena])

  return (
    <>
      <div className="mapa-tela" ref={caixa} aria-hidden="true" inert={falhou} />
      {falhou && <p className="mapa-falhou">Não deu para abrir o mapa. Os minutos continuam aqui.</p>}
      {mapa && (
        <div className="mapa-zoom">
          <button type="button" aria-label="Aproximar" onClick={() => mapa.aproximar(1)}>
            +
          </button>
          <button type="button" aria-label="Afastar" onClick={() => mapa.aproximar(-1)}>
            −
          </button>
          <button type="button" aria-label="Centralizar no trajeto" onClick={() => mapa.enquadrar()}>
            <svg
              width="19"
              height="19"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              aria-hidden="true"
            >
              <circle cx="12" cy="12" r="6" />
              <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
            </svg>
          </button>
        </div>
      )}
      <p className="mapa-fonte">
        <a href="https://openfreemap.org">OpenFreeMap</a> ©{' '}
        <a href="https://www.openmaptiles.org/">OpenMapTiles</a> · dados{' '}
        <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>
      </p>
    </>
  )
}
