import type { ReactNode } from 'react'
import type { UltimaConsulta } from '@/utils/armazenamento'
import type { Chegada } from '@/utils/eta'
import { formatarHora } from '@/utils/horario'
import {
  chegadaDoBadge,
  fraseDeSair,
  horaDeSair,
  minutosAte,
  onibusParaSair,
  textoAlvoSemSinal,
  type Situacao,
} from '@/utils/regras'
import type { Padrao, Ponto } from '@/utils/tipos-dados'
import { Letreiro } from './componentes'

/** Também na página (site/src/aovivo/Rastreador.tsx). */
export const MENSAGENS: Record<Exclude<Situacao['tipo'], 'chegadas'>, { titulo: string; texto: string }> = {
  'nenhum-a-caminho': {
    titulo: 'Nenhum a caminho',
    texto: 'Os ônibus da linha já passaram pelo seu ponto ou ainda não saíram.',
  },
  'sem-sinal': {
    titulo: 'Sem notícia do ônibus',
    texto: 'Os ônibus da linha não informam onde estão há mais de 3 minutos.',
  },
  'fora-do-ar': {
    titulo: 'Sem informação agora',
    texto: 'Não deu para saber onde os ônibus estão. Tentamos de novo em 30 segundos.',
  },
  'fora-de-operacao': {
    titulo: 'Fora do horário',
    texto: 'Nenhum ônibus desta linha está rodando agora.',
  },
}

export function Principal({
  caminhadaMin,
  ponto,
  padrao,
  consulta,
  consultando,
  agora,
  mapa,
}: {
  caminhadaMin: number
  ponto: Pick<Ponto, 'nome'> | undefined
  padrao: Pick<Padrao, 'linha' | 'destino'> | undefined
  consulta: UltimaConsulta | null
  consultando: boolean
  agora: number
  mapa: ReactNode
}) {
  const situacao = consulta?.situacao
  return (
    <>
      <div className="pop-onde">
        <Letreiro numero={padrao?.linha ?? '?'} />
        <span>
          {ponto?.nome ?? 'Ponto não encontrado'}
          {padrao && <small>sentido {padrao.destino}</small>}
        </span>
      </div>
      <div className="mapa">{mapa}</div>
      {situacao?.tipo === 'chegadas' ? (
        <>
          <Tempos chegadas={situacao.chegadas} />
          {consulta?.alvoSemSinal && (
            <output className="pop-sumiu">{textoAlvoSemSinal(consulta.alvoSemSinal.segundos)}</output>
          )}
          <HoraDeSair chegadas={situacao.chegadas} caminhadaMin={caminhadaMin} agora={agora} />
        </>
      ) : situacao ? (
        <div className="aviso">
          {MENSAGENS[situacao.tipo].titulo}
          <p>{MENSAGENS[situacao.tipo].texto}</p>
        </div>
      ) : (
        <p className="aviso">{consultando ? 'Procurando o busão…' : '—'}</p>
      )}
    </>
  )
}

/** O próximo em destaque e os seguintes ao lado, na mesma grade dos cartões de hora. */
export function Tempos({ chegadas }: { chegadas: readonly Chegada[] }) {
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

export function HoraDeSair({
  chegadas,
  caminhadaMin,
  agora,
}: {
  chegadas: readonly Chegada[]
  caminhadaMin: number
  agora: number
}) {
  const onibus = onibusParaSair(chegadas, caminhadaMin)
  const saida = onibus && horaDeSair(onibus.segundos, caminhadaMin, agora)
  return (
    <>
      <p className="pop-frase">{fraseDeSair(chegadas, caminhadaMin)}</p>
      {onibus && saida !== null && (
        <div className="pop-horas">
          <div>
            <small>Saia a pé às</small>
            <b>{saida - agora < 60_000 ? 'Agora' : formatarHora(saida)}</b>
          </div>
          <div>
            <small>Ônibus chega às</small>
            <b>{formatarHora(agora + onibus.segundos * 1000)}</b>
          </div>
        </div>
      )}
    </>
  )
}
