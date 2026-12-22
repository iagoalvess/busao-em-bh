import type { CSSProperties } from 'react'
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
import { Credito, Letreiro } from './componentes'

const MENSAGENS: Record<Exclude<Situacao['tipo'], 'chegadas'>, { titulo: string; texto: string }> = {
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
}: {
  caminhadaMin: number
  ponto: Pick<Ponto, 'nome'> | undefined
  padrao: Pick<Padrao, 'linha' | 'destino'> | undefined
  consulta: UltimaConsulta | null
  consultando: boolean
  agora: number
}) {
  const situacao = consulta?.situacao ?? null
  const chegadas = situacao?.tipo === 'chegadas' ? situacao.chegadas : null
  const noite = situacao?.tipo === 'fora-de-operacao'
  const foto = { '--foto': `url(/fotos/${noite ? 'noite' : 'dia'}.webp)` } as CSSProperties

  return (
    <>
      <div className="pop-foto" style={foto}>
        <i />
        <div className="pop-onde">
          <Letreiro numero={padrao?.linha ?? '?'} />
          <span>
            {ponto?.nome ?? 'Ponto não encontrado'}
            {padrao && <small>sentido {padrao.destino}</small>}
          </span>
        </div>
        <div>
          {chegadas ? (
            <Minutos chegadas={chegadas} />
          ) : situacao && situacao.tipo !== 'chegadas' ? (
            <>
              <div className="pop-num texto">{MENSAGENS[situacao.tipo].titulo}</div>
              <p>{MENSAGENS[situacao.tipo].texto}</p>
            </>
          ) : (
            <div className="pop-num texto">{consultando ? 'Procurando o busão…' : '—'}</div>
          )}
        </div>
        <Credito>
          {noite ? 'Belo Horizonte ao anoitecer' : 'Praça da Savassi'} · Foto de Pedro Vilela / Ministério do
          Turismo. Domínio público.
        </Credito>
      </div>
      {consulta?.alvoSemSinal && (
        <output className="pop-sumiu">{textoAlvoSemSinal(consulta.alvoSemSinal.segundos)}</output>
      )}
      {chegadas && <HoraDeSair chegadas={chegadas} caminhadaMin={caminhadaMin} agora={agora} />}
      <p className="pop-pe">
        {consultando ? 'Atualizando…' : consulta ? `Atualizado às ${formatarHora(consulta.instante)}` : ''}
      </p>
    </>
  )
}

function Minutos({ chegadas }: { chegadas: readonly Chegada[] }) {
  // O ônibus parado no ponto final só fica em destaque se for o único (caso 2.1).
  const proximo = chegadaDoBadge(chegadas)
  if (!proximo) return null
  const seguintes = chegadas
    .filter((c) => c !== proximo)
    .map((c) => `${minutosAte(c.segundos)} min${c.situacao === 'no-terminal' ? ' ou mais' : ''}`)
  const noPonto = proximo.situacao === 'no-ponto'
  const depois =
    seguintes.length > 0 ? `Depois, em ${seguintes.join(' e ')}.` : noPonto ? '' : 'É o único a caminho.'

  return (
    <>
      {noPonto || proximo.segundos < 60 ? (
        <div className="pop-num agora">Agora</div>
      ) : (
        <div className="pop-num">
          {minutosAte(proximo.segundos)} <small>min</small>
        </div>
      )}
      <p>
        {proximo.situacao === 'no-terminal'
          ? 'Ou mais: ele ainda não saiu do ponto final.'
          : `${noPonto ? 'Ele está no ponto. ' : ''}${depois}`}
      </p>
    </>
  )
}

function HoraDeSair({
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
