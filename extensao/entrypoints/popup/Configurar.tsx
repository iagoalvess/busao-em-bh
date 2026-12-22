import { useMemo, useState } from 'react'
import type { Configuracao } from '@/utils/armazenamento'
import { buscarPontos, linhasDoPonto, type OpcaoDeLinha } from '@/utils/dados'
import { CAMINHADA_PADRAO_MIN } from '@/utils/regras'
import type { DadosBH, Ponto } from '@/utils/tipos-dados'
import { CamposPreferencias, Letreiro } from './componentes'

export type Passo = 'ponto' | 'linha' | 'tempo'

/** Primeira configuração (e "trocar ponto ou linha"): ponto → linha → caminhada. */
export function Configurar({
  dados,
  atual,
  inicio,
  aoMudarPasso,
  aoSalvar,
  aoCancelar,
}: {
  dados: DadosBH
  atual: Configuracao | null
  /** Onde começar já preenchido. Só a demonstração do site usa. */
  inicio?: { termo?: string; ponto?: Ponto; opcao?: OpcaoDeLinha }
  aoMudarPasso?: (passo: Passo) => void
  aoSalvar: (config: Configuracao) => void
  aoCancelar?: () => void
}) {
  const [termo, setTermo] = useState(inicio?.termo ?? '')
  const [ponto, setPonto] = useState<Ponto | null>(inicio?.ponto ?? null)
  const [escolhida, setEscolhida] = useState<OpcaoDeLinha | null>(inicio?.opcao ?? null)
  const [caminhadaMin, setCaminhadaMin] = useState(atual?.caminhadaMin ?? CAMINHADA_PADRAO_MIN)
  const [horarioHabitual, setHorarioHabitual] = useState(atual?.horarioHabitual ?? null)

  const resultados = useMemo(() => buscarPontos(dados.pontos, termo), [dados.pontos, termo])
  const opcoes = useMemo(() => (ponto ? linhasDoPonto(dados, ponto.id) : []), [dados, ponto])

  const irPara = (novoPonto: Ponto | null, novaLinha: OpcaoDeLinha | null) => {
    setPonto(novoPonto)
    setEscolhida(novaLinha)
    aoMudarPasso?.(!novoPonto ? 'ponto' : !novaLinha ? 'linha' : 'tempo')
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
              <button type="button" onClick={() => irPara(p, null)}>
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

  if (!escolhida) {
    return (
      <>
        <h2>E a sua linha?</h2>
        <p>{ponto.nome}</p>
        {opcoes.length === 0 && <p className="pop-vazio">Nenhuma linha passa neste ponto.</p>}
        <ul className="pop-lista">
          {opcoes.map((opcao) => (
            <li key={opcao.chave}>
              <button type="button" onClick={() => irPara(ponto, opcao)}>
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
          <button type="button" className="volta" onClick={() => irPara(null, null)}>
            Voltar
          </button>
        </div>
      </>
    )
  }

  return (
    <>
      <h2>Quanto tempo a pé?</h2>
      <p>De onde você fica até o ponto.</p>
      <CamposPreferencias
        caminhadaMin={caminhadaMin}
        horarioHabitual={horarioHabitual}
        aoMudar={(m) => {
          if (m.caminhadaMin !== undefined) setCaminhadaMin(m.caminhadaMin)
          if (m.horarioHabitual !== undefined) setHorarioHabitual(m.horarioHabitual)
        }}
      />
      <div className="pop-acoes">
        <button type="button" className="volta" onClick={() => irPara(ponto, null)}>
          Voltar
        </button>
        <button
          type="button"
          className="forte"
          onClick={() =>
            aoSalvar({
              pontoId: ponto.id,
              padraoIds: escolhida.padroes.map((p) => p.id),
              caminhadaMin,
              horarioHabitual,
            })
          }
        >
          Começar
        </button>
      </div>
    </>
  )
}
