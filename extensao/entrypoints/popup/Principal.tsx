import type { ReactNode } from 'react'
import type { UltimaConsulta } from '@/utils/armazenamento'
import type { Chegada } from '@/utils/eta'
import { formatarHora } from '@/utils/horario'
import { chegadaDoBadge, minutosAte, textoAlvoSemSinal, type Situacao } from '@/utils/regras'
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
  ponto,
  padrao,
  consulta,
  consultando,
  agora,
  mapa,
}: {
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
          <Chegadas chegadas={situacao.chegadas} agora={agora} />
          {consulta?.alvoSemSinal && (
            <output className="pop-sumiu">{textoAlvoSemSinal(consulta.alvoSemSinal.segundos)}</output>
          )}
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

/** Um cartão por ônibus: em quantos minutos e a que horas chega. O primeiro é o mesmo do ícone. */
export function Chegadas({ chegadas, agora }: { chegadas: readonly Chegada[]; agora: number }) {
  const proximo = chegadaDoBadge(chegadas)
  if (!proximo) return null
  return (
    <ul className="chegadas">
      {[proximo, ...chegadas.filter((c) => c !== proximo)].map((c) => {
        const ja = c.segundos < 60 || c.situacao === 'no-ponto'
        return (
          <li key={c.veiculo}>
            <b>{ja ? 'Já' : <Tempo minutos={minutosAte(c.segundos)} />}</b>
            <span>
              {c.situacao === 'no-terminal'
                ? 'ainda não saiu'
                : ja
                  ? 'chegando'
                  : `às ${formatarHora(agora + c.segundos * 1000)}`}
            </span>
          </li>
        )
      })}
    </ul>
  )
}

/** "8 min"; a partir de 100, "1h45", que cabe no cartão (acontece nas linhas metropolitanas). */
function Tempo({ minutos }: { minutos: number }) {
  if (minutos < 100)
    return (
      <>
        {minutos}
        <small> min</small>
      </>
    )
  return (
    <>
      {Math.floor(minutos / 60)}
      <small>h</small>
      {String(minutos % 60).padStart(2, '0')}
    </>
  )
}
