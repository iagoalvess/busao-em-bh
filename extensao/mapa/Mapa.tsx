import { useEffect, useRef, useState } from 'react'
import type { Tema } from './estilo-mapa'
import type { Cena, Folga, MapaDoBusao } from './mapa-gl'

// Função, não constante: o build do site roda este arquivo no Node para deixar o texto pronto no HTML.
const sistemaClaro = () => matchMedia('(prefers-color-scheme: light)')
/** O tema escolhido na página ou, na extensão, o do sistema. */
const temaAtual = (): Tema => {
  const tema = document.documentElement.dataset.tema
  return (tema ? tema === 'claro' : sistemaClaro().matches) ? 'claro' : 'escuro'
}
const folgaCompacta = (): Folga => ({ top: 40, right: 44, bottom: 54, left: 44 })
/** No computador o cartão fica por cima do mapa, à esquerda; no celular, embaixo. */
const folga = (): Folga =>
  matchMedia('(max-width: 820px)').matches
    ? { top: 55, right: 95, bottom: 65, left: 45 }
    : { top: 90, right: 90, bottom: 80, left: 430 }

/** `ligado`: a seção chegou perto da tela; só então a biblioteca do mapa é baixada. */
export function Mapa({
  ligado,
  compacto = false,
  cena,
}: {
  ligado: boolean
  /** o do popup: pequeno e sem botões */
  compacto?: boolean
  cena: Cena
}) {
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
        novo = new Classe(caixa.current, temaAtual(), compacto ? folgaCompacta : folga, compacto)
        setMapa(novo)
      })
      // Sem WebGL ou sem rede: a página continua com os minutos.
      .catch(() => setFalhou(true))
    const aoTrocarTema = () => novo?.trocarTema(temaAtual())
    const sistema = sistemaClaro()
    const vigia = new MutationObserver(aoTrocarTema)
    sistema.addEventListener('change', aoTrocarTema)
    vigia.observe(document.documentElement, { attributeFilter: ['data-tema'] })
    return () => {
      cancelado = true
      vigia.disconnect()
      sistema.removeEventListener('change', aoTrocarTema)
      novo?.remover()
      setMapa(null)
    }
  }, [ligado, compacto])

  useEffect(() => mapa?.mostrar(cena), [mapa, cena])

  return (
    <>
      <div className="mapa-tela" ref={caixa} aria-hidden="true" inert={falhou} />
      {falhou && <p className="mapa-falhou">Não deu para abrir o mapa. Os minutos continuam aqui.</p>}
      {mapa && !compacto && (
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
      {mapa && <Fonte />}
    </>
  )
}

/**
 * O crédito que a licença das ruas exige. Pode recolher depois de 5 s, desde que o ⓘ fique no mapa:
 * https://osmfoundation.org/wiki/Licence/Attribution_Guidelines
 */
function Fonte() {
  const [aberta, setAberta] = useState(true)
  useEffect(() => {
    const id = setTimeout(() => setAberta(false), 5000)
    return () => clearTimeout(id)
  }, [])
  return (
    <div className={`mapa-fonte${aberta ? '' : ' recolhida'}`}>
      <span>
        ©{' '}
        <a href="https://www.openmaptiles.org/" target="_blank" rel="noopener noreferrer">
          OpenMapTiles
        </a>{' '}
        ©{' '}
        <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">
          OpenStreetMap
        </a>
      </span>
      <button
        type="button"
        aria-label="Fonte do mapa"
        aria-expanded={aberta}
        onClick={() => setAberta(!aberta)}
      >
        <svg viewBox="0 0 18 18" width="16" height="16" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="7.75" stroke="currentColor" strokeWidth="1.35" />
          <circle cx="9" cy="5.65" r="1" fill="currentColor" />
          <path d="M9 8.4v4.15" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      </button>
    </div>
  )
}
