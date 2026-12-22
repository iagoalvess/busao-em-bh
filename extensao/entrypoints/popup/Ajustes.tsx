import type { Configuracao } from '@/utils/armazenamento'
import { CamposPreferencias } from './componentes'

export function Ajustes({
  config,
  resumo,
  aoMudar,
  aoTrocarPonto,
  aoVoltar,
}: {
  config: Configuracao
  /** linha e ponto escolhidos, ex.: "9202 · Avenida Amazonas 1518" */
  resumo: string
  aoMudar: (config: Configuracao) => void
  aoTrocarPonto: () => void
  aoVoltar: () => void
}) {
  return (
    <>
      <h2>Ajustes</h2>
      <p>{resumo}</p>
      <CamposPreferencias
        caminhadaMin={config.caminhadaMin}
        horarioHabitual={config.horarioHabitual}
        aoMudar={(m) => aoMudar({ ...config, ...m })}
      />
      <div className="pop-acoes">
        <button type="button" className="volta" onClick={aoVoltar}>
          Voltar
        </button>
        <button type="button" className="forte" onClick={aoTrocarPonto}>
          Trocar ponto ou linha
        </button>
      </div>
    </>
  )
}
