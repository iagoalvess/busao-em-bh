import { useEffect, useState } from 'react'
import { Topo } from '@/entrypoints/popup/componentes'
import { Principal } from '@/entrypoints/popup/Principal'
import type { UltimaConsulta } from '@/utils/armazenamento'
import { textoBadge } from '@/utils/regras'
import { COMECO, PASSO_MS, SeloDaBarra, semMovimento, umMinutoDepois } from './Demonstracao'

/** A janelinha do computador, com a tela de verdade da extensão e horários de exemplo. */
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
      <div className="barra">
        <i />
        <SeloDaBarra texto={textoBadge(consulta.situacao)} />
      </div>
      <div className="pc-folha">
        <div className="pop">
          <Topo titulo="div" />
          <Principal
            caminhadaMin={5}
            ponto={{ nome: 'Avenida Amazonas 1518' }}
            padrao={{ linha: '9202', destino: 'Pompéia' }}
            consulta={consulta}
            consultando={false}
            agora={relogio.agora}
          />
        </div>
      </div>
    </div>
  )
}
