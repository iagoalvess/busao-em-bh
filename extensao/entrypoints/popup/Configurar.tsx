import { useMemo, useState } from 'react'
import type { Configuracao } from '@/utils/armazenamento'
import { buscarPontos, linhasDoPonto } from '@/utils/dados'
import type { DadosBH, Ponto } from '@/utils/tipos-dados'
import { Letreiro } from './componentes'

export type Passo = 'ponto' | 'linha'

/** Primeira configuração (e "trocar ponto ou linha"): ponto → linha. */
export function Configurar({
  dados,
  inicio,
  aoMudarPasso,
  aoSalvar,
  aoCancelar,
}: {
  dados: DadosBH
  /** Onde começar já preenchido. Só a demonstração do site usa. */
  inicio?: { termo?: string; ponto?: Ponto }
  aoMudarPasso?: (passo: Passo) => void
  aoSalvar: (config: Configuracao) => void
  aoCancelar?: () => void
}) {
  const [termo, setTermo] = useState(inicio?.termo ?? '')
  const [ponto, setPonto] = useState<Ponto | null>(inicio?.ponto ?? null)

  const resultados = useMemo(() => buscarPontos(dados.pontos, termo), [dados.pontos, termo])
  const opcoes = useMemo(() => (ponto ? linhasDoPonto(dados, ponto.id) : []), [dados, ponto])

  const irPara = (novo: Ponto | null) => {
    setPonto(novo)
    aoMudarPasso?.(novo ? 'linha' : 'ponto')
  }

  if (!ponto) {
    return (
      <>
        <h2>Qual é o seu ponto?</h2>
        <p>Procure pelo endereço.</p>
        <input
          type="search"
          className="pop-busca"
          placeholder="Ex.: Afonso Pena 1500"
          aria-label="Procurar ponto"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
        />
        <ul className="pop-lista">
          {resultados.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => irPara(p)}>
                {p.nome}
              </button>
            </li>
          ))}
        </ul>
        {termo.trim().length >= 2 && resultados.length === 0 && (
          <p className="pop-vazio">Nenhum ponto com esse endereço. Tente outro trecho.</p>
        )}
        {aoCancelar && (
          <div className="pop-acoes">
            <button type="button" onClick={aoCancelar}>
              Cancelar
            </button>
          </div>
        )}
      </>
    )
  }

  return (
    <>
      <h2>E a sua linha?</h2>
      <p>{ponto.nome}</p>
      {opcoes.length === 0 && <p className="pop-vazio">Nenhuma linha passa neste ponto.</p>}
      <ul className="pop-lista">
        {opcoes.map((opcao) => (
          <li key={opcao.chave}>
            <button
              type="button"
              onClick={() => aoSalvar({ pontoId: ponto.id, padraoIds: opcao.padroes.map((p) => p.id) })}
            >
              <Letreiro numero={opcao.numero} />
              <span>
                {opcao.nome}
                <small>sentido {opcao.destino}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="pop-acoes">
        <button type="button" onClick={() => irPara(null)}>
          Voltar
        </button>
      </div>
    </>
  )
}
