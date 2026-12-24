import { useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { Letreiro } from '@/entrypoints/popup/componentes'
import { HoraDeSair, MENSAGENS } from '@/entrypoints/popup/Principal'
import { buscarPontos, linhasDoPonto, montarAlvos } from '@/utils/dados'
import type { Chegada } from '@/utils/eta'
import { CAMINHADA_PADRAO_MIN, chegadaDoBadge, minutosAte } from '@/utils/regras'
import { useAcompanhar } from './acompanhar'
import { carregarLinha, carregarPontos, type DadosDaLinha, type Opcao, type PontoComLinhas } from './dados'
import { escolhaSalva, salvarEscolha, type Escolha } from './escolha'
import { Mapa } from './Mapa'
import type { Cena } from './mapa-gl'
import { metrosNoTrajeto, montarTrajeto } from './trajeto'

/** Escolher ponto e linha e acompanhar o ônibus no mapa. Só começa a carregar quando chega perto da tela. */
export function Rastreador() {
  const raiz = useRef<HTMLDivElement>(null)
  const [ligado, setLigado] = useState(false)
  const [escolha, setEscolha] = useState<Escolha | null>(escolhaSalva)
  const [pontos, setPontos] = useState<PontoComLinhas[] | null>(null)
  const [linha, setLinha] = useState<{ numero: string; dados: DadosDaLinha } | null>(null)
  const [falhou, setFalhou] = useState(false)

  useEffect(() => {
    if (!raiz.current) return
    const vigia = new IntersectionObserver(([e]) => e?.isIntersecting && setLigado(true), {
      rootMargin: '400px',
    })
    vigia.observe(raiz.current)
    return () => vigia.disconnect()
  }, [])

  const numero = escolha?.linha?.numero
  useEffect(() => {
    if (!ligado || falhou) return
    let cancelado = false
    const falha = () => !cancelado && setFalhou(true)
    if (!pontos)
      carregarPontos()
        .then((p) => !cancelado && setPontos(p))
        .catch(falha)
    if (numero && linha?.numero !== numero)
      carregarLinha(numero)
        .then((dados) => !cancelado && setLinha({ numero, dados }))
        .catch(falha)
    return () => {
      cancelado = true
    }
  }, [ligado, numero, pontos, linha, falhou])

  const mudar = (nova: Escolha | null) => {
    setEscolha(nova)
    salvarEscolha(nova)
  }

  const ponto = pontos?.find((p) => p.id === escolha?.pontoId)
  const pontoId = escolha?.pontoId
  const sentido = escolha?.linha?.sentido
  const dados = linha && linha.numero === numero ? linha.dados : null

  // A linha pode ter várias sublinhas passando no ponto: todas contam, como na extensão.
  const alvos = useMemo(() => {
    if (!dados || !pontoId) return null
    const opcao = linhasDoPonto(dados, pontoId).find((o) => o.padroes[0]?.sentido === sentido)
    return opcao
      ? montarAlvos(
          dados,
          pontoId,
          opcao.padroes.map((p) => p.id),
        )
      : []
  }, [dados, pontoId, sentido])
  const { consulta, onibus, parado, continuar } = useAcompanhar(alvos)

  // O desenho é o da variação do próximo ônibus; sem ônibus, o da primeira.
  const padraoId = onibus[0]?.padraoId ?? alvos?.[0]?.padrao.id
  const trajeto = useMemo(() => {
    const codigo = padraoId ? dados?.tracados[padraoId] : undefined
    return codigo ? montarTrajeto(codigo) : null
  }, [dados, padraoId])
  const cena = useMemo((): Cena => {
    const alvo = alvos?.find((a) => a.padrao.id === padraoId)
    const lugar = ponto ? { lat: ponto.lat, lon: ponto.lon } : null
    const metros = (onde: { lat: number; lon: number }, dt: number) =>
      trajeto && alvo ? metrosNoTrajeto(trajeto, onde, dt, alvo.padrao.fator) : null
    const indice = onibus[0]?.indice ?? alvo?.indices[0] ?? 0
    return {
      ponto: lugar && [lugar.lon, lugar.lat],
      trajeto,
      metrosDoPonto: lugar && metros(lugar, alvo?.padrao.dist[indice] ?? 0),
      onibus: onibus.map((o) => ({
        id: o.veiculo,
        rotulo: o.segundos < 60 || o.situacao === 'no-ponto' ? 'já' : `${minutosAte(o.segundos)} min`,
        lugar: [o.lon, o.lat],
        metros: o.padraoId === padraoId ? metros(o, o.dt) : null,
      })),
    }
  }, [ponto, alvos, padraoId, trajeto, onibus])

  const corpo = (): ReactNode => {
    if (falhou)
      return (
        <>
          <h2>Algo deu errado</h2>
          <p>Não deu para carregar os pontos e as linhas.</p>
          <div className="pop-acoes">
            <button type="button" className="forte" onClick={() => setFalhou(false)}>
              Tentar de novo
            </button>
          </div>
        </>
      )
    if (!pontos) return <p className="pop-vazio">Carregando os pontos…</p>
    if (!ponto || !escolha)
      return (
        <EscolherPonto
          pontos={pontos}
          aoEscolher={(p) =>
            mudar({
              pontoId: p.id,
              linha: null,
              caminhadaMin: escolha?.caminhadaMin ?? CAMINHADA_PADRAO_MIN,
            })
          }
        />
      )
    const opcao = ponto.opcoes.find((o) => o[0] === numero && o[3] === sentido)
    if (!opcao)
      return (
        <EscolherLinha
          ponto={ponto}
          aoEscolher={([n, , , s]) => mudar({ ...escolha, linha: { numero: n, sentido: s } })}
          aoVoltar={() => mudar(null)}
        />
      )
    const situacao = consulta?.situacao
    return (
      <>
        <div className="trocas">
          <button type="button" className="troca" onClick={() => mudar(null)}>
            <span>
              <small>Seu ponto</small>
              {ponto.nome}
            </span>
            <span>Trocar</span>
          </button>
          <button type="button" className="troca" onClick={() => mudar({ ...escolha, linha: null })}>
            <Letreiro numero={opcao[0]} />
            <span className="troca-meio">sentido {opcao[2]}</span>
            <span>Trocar</span>
          </button>
        </div>
        <div aria-live="polite">
          {!situacao ? (
            <p className="aviso">Procurando o busão…</p>
          ) : situacao.tipo === 'chegadas' ? (
            <>
              <Tempos chegadas={situacao.chegadas} />
              <HoraDeSair
                chegadas={situacao.chegadas}
                caminhadaMin={escolha.caminhadaMin}
                agora={consulta.instante}
              />
            </>
          ) : (
            <div className="aviso">
              {MENSAGENS[situacao.tipo].titulo}
              <p>{MENSAGENS[situacao.tipo].texto}</p>
            </div>
          )}
        </div>
        <Caminhada
          minutos={escolha.caminhadaMin}
          aoMudar={(caminhadaMin) => mudar({ ...escolha, caminhadaMin })}
        />
        {parado && (
          <div className="pop-acoes">
            <button type="button" className="forte" onClick={continuar}>
              Continuar acompanhando
            </button>
          </div>
        )}
      </>
    )
  }

  return (
    <div className={`mapa${ponto ? '' : ' sem-escolha'}`} ref={raiz}>
      <Mapa ligado={ligado} cena={cena} />
      <div className="pop">{corpo()}</div>
    </div>
  )
}

function EscolherPonto({
  pontos,
  aoEscolher,
}: {
  pontos: PontoComLinhas[]
  aoEscolher: (ponto: PontoComLinhas) => void
}) {
  const [termo, setTermo] = useState('')
  const porId = useMemo(() => new Map(pontos.map((p) => [p.id, p])), [pontos])
  const achados = useMemo(
    () => buscarPontos(pontos, termo).flatMap((p) => porId.get(p.id) ?? []),
    [pontos, porId, termo],
  )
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
      {achados.length > 0 && (
        <ul className="pop-lista">
          {achados.map((p) => (
            <li key={p.id}>
              <button type="button" onClick={() => aoEscolher(p)}>
                <span>
                  {p.nome}
                  {/* Dois pontos podem ter o mesmo endereço, um de cada lado da rua. */}
                  <small>{resumoDasLinhas(p.opcoes)}</small>
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
      {termo.trim().length >= 2 && achados.length === 0 && (
        <p className="pop-vazio">Nenhum ponto com esse endereço. Tente outro trecho.</p>
      )}
    </>
  )
}

function resumoDasLinhas(opcoes: Opcao[]): string {
  const numeros = [...new Set(opcoes.map((o) => o[0]))]
  const resto = numeros.length - 5
  return numeros.slice(0, 5).join(', ') + (resto > 0 ? ` e mais ${resto}` : '')
}

function EscolherLinha({
  ponto,
  aoEscolher,
  aoVoltar,
}: {
  ponto: PontoComLinhas
  aoEscolher: (opcao: Opcao) => void
  aoVoltar: () => void
}) {
  return (
    <>
      <h2>E a sua linha?</h2>
      <p>{ponto.nome}</p>
      <ul className="pop-lista">
        {ponto.opcoes.map((o) => (
          <li key={`${o[0]}:${o[3]}`}>
            <button type="button" onClick={() => aoEscolher(o)}>
              <Letreiro numero={o[0]} />
              <span>
                {o[1]}
                <small>sentido {o[2]}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      <div className="pop-acoes">
        <button type="button" onClick={aoVoltar}>
          Voltar
        </button>
      </div>
    </>
  )
}

/** O próximo em destaque e os seguintes ao lado, na mesma grade dos cartões de hora. */
function Tempos({ chegadas }: { chegadas: readonly Chegada[] }) {
  const proximo = chegadaDoBadge(chegadas)
  if (!proximo) return null
  const seguintes = chegadas.filter((c) => c !== proximo).map((c) => minutosAte(c.segundos))
  const agora = proximo.segundos < 60 || proximo.situacao === 'no-ponto'
  return (
    <>
      <div className="tempos">
        <div className={`pop-num${agora ? ' agora' : ''}`}>
          {agora ? (
            'Agora'
          ) : (
            <>
              {minutosAte(proximo.segundos)} <small>min</small>
            </>
          )}
        </div>
        <div className="depois">
          <small>Depois</small>
          <b>{seguintes.length > 0 ? `${seguintes.join(' e ')} min` : 'só este'}</b>
        </div>
      </div>
      {proximo.situacao === 'no-terminal' && (
        <p className="tempos-nota">Ou mais: ele ainda não saiu do ponto final.</p>
      )}
    </>
  )
}

function Caminhada({ minutos, aoMudar }: { minutos: number; aoMudar: (minutos: number) => void }) {
  return (
    <div className="caminhada">
      <span>{minutos} min a pé até o ponto</span>
      <span>
        <button
          type="button"
          aria-label="Menos um minuto a pé"
          disabled={minutos <= 0}
          onClick={() => aoMudar(minutos - 1)}
        >
          −
        </button>
        <button
          type="button"
          aria-label="Mais um minuto a pé"
          disabled={minutos >= 60}
          onClick={() => aoMudar(minutos + 1)}
        >
          +
        </button>
      </span>
    </div>
  )
}
