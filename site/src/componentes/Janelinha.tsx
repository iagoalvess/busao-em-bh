import { useEffect, useState } from 'react'
import { Topo } from '@/entrypoints/popup/componentes'
import { Principal } from '@/entrypoints/popup/Principal'
import type { UltimaConsulta } from '@/utils/armazenamento'
import { textoBadge } from '@/utils/regras'
import { COMECO, PASSO_MS, SeloDaBarra, semMovimento, umMinutoDepois } from './Demonstracao'
import { MapaDeExemplo } from './MapaDeExemplo'

const Traco = ({ d, tamanho = 18 }: { d: string; tamanho?: number }) => (
  <svg
    width={tamanho}
    height={tamanho}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d={d} />
  </svg>
)

const RESULTADOS = [
  'Pão de queijo mineiro: receita',
  'Polvilho doce ou azedo?',
  'Quanto tempo no forno?',
  'O melhor queijo para a massa',
]

/** Um navegador aberto em outra coisa, com a janelinha do Busão por cima: a tela de verdade da extensão e horários de exemplo. */
export function Janelinha() {
  const [relogio, setRelogio] = useState(COMECO)
  useEffect(() => {
    if (semMovimento()) return
    const id = setInterval(() => setRelogio(umMinutoDepois), PASSO_MS)
    return () => clearInterval(id)
  }, [])
  const consulta: UltimaConsulta = {
    instante: relogio.agora,
    situacao: {
      tipo: 'chegadas',
      chegadas: relogio.minutos.map((m, i) => ({
        veiculo: String(i),
        segundos: m * 60,
        metros: m * 300,
        situacao: 'a-caminho',
        padraoId: '',
        indice: 0,
      })),
    },
  }
  return (
    <div className="pc-tela" inert aria-hidden="true">
      <div className="nav-abas">
        <span className="nav-aba">
          <Traco tamanho={14} d="M11 4a7 7 0 1 0 0 14a7 7 0 0 0 0-14M20 20l-4-4" />
          pão de queijo
          <Traco tamanho={13} d="M6 6l12 12M18 6L6 18" />
        </span>
        <Traco tamanho={15} d="M12 5v14M5 12h14" />
        <span className="nav-janela">
          <Traco tamanho={15} d="M5 12h14" />
          <Traco tamanho={15} d="M6 6h12v12H6z" />
          <Traco tamanho={15} d="M6 6l12 12M18 6L6 18" />
        </span>
      </div>
      <div className="nav-barra">
        <Traco d="M19 12H5M11 6l-6 6l6 6" />
        <Traco d="M5 12h14M13 6l6 6l-6 6" />
        <Traco d="M20 11a8 8 0 1 0-2.3 6M20 5v6h-6" />
        <span className="nav-endereco">
          <Traco tamanho={14} d="M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" />
          google.com/search?q=pão+de+queijo
        </span>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor">
          <path d="M10 3a2.3 2.3 0 0 1 4.5 1H19a1 1 0 0 1 1 1v4.5a2.5 2.5 0 1 1 0 5V20a1 1 0 0 1-1 1h-4.5a2.5 2.5 0 1 0-5 0H5a1 1 0 0 1-1-1v-4.5a2.5 2.5 0 1 0 0-5V5a1 1 0 0 1 1-1h5z" />
        </svg>
        <SeloDaBarra texto={textoBadge(consulta.situacao)} />
      </div>
      <div className="pc-folha">
        <div className="nav-pagina">
          <span className="nav-busca">pão de queijo</span>
          {RESULTADOS.map((titulo) => (
            <div key={titulo}>
              <b>{titulo}</b>
              <i />
              <i />
            </div>
          ))}
        </div>
        <div className="pop">
          <Topo titulo="div" />
          <Principal
            caminhadaMin={5}
            ponto={{ nome: 'Avenida Amazonas 1518' }}
            padrao={{ linha: '9202', destino: 'Pompéia' }}
            consulta={consulta}
            consultando={false}
            agora={relogio.agora}
            mapa={<MapaDeExemplo minutos={relogio.minutos} agora={relogio.agora} />}
          />
        </div>
      </div>
    </div>
  )
}
