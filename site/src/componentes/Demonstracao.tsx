import { useEffect, useState } from 'react'
import { Ajustes } from '@/entrypoints/popup/Ajustes'
import { Configurar } from '@/entrypoints/popup/Configurar'
import { Principal } from '@/entrypoints/popup/Principal'
import { Topo } from '@/entrypoints/popup/componentes'
import type { Configuracao, UltimaConsulta } from '@/utils/armazenamento'
import { linhasDoPonto, padroesPorId } from '@/utils/dados'
import { textoBadge } from '@/utils/regras'
import { DADOS, PONTO_INICIAL } from './amostra'

type Tela = 'ponto' | 'linha' | 'tempo' | 'principal' | 'ajustes'

const PASSOS: { tela: Tela; titulo: string; texto: string }[] = [
  { tela: 'ponto', titulo: 'Escolha o ponto', texto: 'Procure pelo endereço, do jeito que você fala.' },
  { tela: 'linha', titulo: 'Escolha a linha', texto: 'Só aparecem as que passam no seu ponto.' },
  { tela: 'tempo', titulo: 'Diga quanto anda', texto: 'Os minutos a pé até o ponto entram na conta.' },
  { tela: 'principal', titulo: 'Saia na hora certa', texto: 'Veja quando o ônibus chega e quando levantar.' },
]

const MINUTO_MS = 60_000
/** Cada minuto da demonstração dura isto. */
const PASSO_MS = 3000
const COMECO = { agora: Date.UTC(2026, 11, 22, 18, 46), minutos: [8, 16, 27] }

function umMinutoDepois({ agora, minutos }: typeof COMECO): typeof COMECO {
  const restantes = minutos.map((m) => m - 1).filter((m) => m >= 0)
  while (restantes.length < 3) restantes.push((restantes.at(-1) ?? 0) + 10)
  return { agora: agora + MINUTO_MS, minutos: restantes }
}

/** O ícone como fica na barra do navegador, com o selo dos minutos. */
export function SeloDaBarra({ texto, grande = false }: { texto: string; grande?: boolean }) {
  return (
    <span className={`selo-barra ${grande ? 'grande' : ''}`}>
      <img src="/icone-barra.svg" alt="" />
      {texto && <b>{texto}</b>}
    </span>
  )
}

/** As telas de verdade da extensão, com pontos e linhas de amostra e um relógio que corre sozinho. */
export function Demonstracao() {
  const [tela, setTela] = useState<Tela>('principal')
  const [config, setConfig] = useState<Configuracao>(() => ({
    pontoId: PONTO_INICIAL,
    padraoIds: ['9202'],
    caminhadaMin: 5,
    horarioHabitual: null,
  }))
  const [relogio, setRelogio] = useState(COMECO)
  const [mexendo, setMexendo] = useState(false)
  /** Muda quando a pessoa clica num passo, para a tela de escolha recomeçar dali. */
  const [vez, setVez] = useState(0)

  const andando = tela === 'principal' && !mexendo
  useEffect(() => {
    if (!andando || matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = setInterval(() => setRelogio(umMinutoDepois), PASSO_MS)
    return () => clearInterval(id)
  }, [andando])

  const ponto = DADOS.pontos.find((p) => p.id === config.pontoId)
  const padrao = padroesPorId(DADOS, config.padraoIds)[0]
  const opcao = linhasDoPonto(DADOS, config.pontoId).find((o) => o.numero === padrao?.linha)
  const consulta: UltimaConsulta = {
    instante: relogio.agora,
    situacao: {
      tipo: 'chegadas',
      chegadas: relogio.minutos.map((m, i) => ({
        veiculo: String(i),
        segundos: m * 60,
        metros: m * 300,
        situacao: 'a-caminho',
        padraoId: padrao?.id ?? '',
        indice: 0,
      })),
    },
  }

  return (
    <div className="demo">
      <div className="passos">
        {PASSOS.map((p) => (
          <button
            key={p.tela}
            type="button"
            aria-pressed={tela === p.tela}
            onClick={() => {
              setTela(p.tela)
              setVez((v) => v + 1)
            }}
          >
            <b>{p.titulo}</b>
            <span>{p.texto}</span>
          </button>
        ))}
      </div>
      <div
        className="janela"
        onPointerEnter={() => setMexendo(true)}
        onPointerLeave={() => setMexendo(false)}
        onFocus={() => setMexendo(true)}
        onBlur={() => setMexendo(false)}
      >
        <div className="barra" aria-hidden="true">
          <i />
          <svg width="22" height="22" viewBox="0 0 24 24" fill="currentColor">
            <path d="M10 3a2.3 2.3 0 0 1 4.5 1H19a1 1 0 0 1 1 1v4.5a2.5 2.5 0 1 1 0 5V20a1 1 0 0 1-1 1h-4.5a2.5 2.5 0 1 0-5 0H5a1 1 0 0 1-1-1v-4.5a2.5 2.5 0 1 0 0-5V5a1 1 0 0 1 1-1h5z" />
          </svg>
          <SeloDaBarra texto={textoBadge(consulta.situacao)} />
        </div>
        <div className="folha">
          <i />
          <div className="pop">
            <Topo titulo="div" aoAbrirAjustes={tela === 'principal' ? () => setTela('ajustes') : undefined} />
            {tela === 'principal' ? (
              <Principal
                caminhadaMin={config.caminhadaMin}
                ponto={ponto}
                padrao={padrao}
                consulta={consulta}
                consultando={false}
                agora={relogio.agora}
              />
            ) : tela === 'ajustes' ? (
              <Ajustes
                config={config}
                resumo={[padrao?.linha, ponto?.nome].filter(Boolean).join(' · ')}
                aoMudar={setConfig}
                aoTrocarPonto={() => setTela('ponto')}
                aoVoltar={() => setTela('principal')}
              />
            ) : (
              <Configurar
                key={vez}
                dados={DADOS}
                atual={config}
                inicio={
                  tela === 'ponto'
                    ? { termo: 'avenida' }
                    : { ponto, opcao: tela === 'tempo' ? opcao : undefined }
                }
                aoMudarPasso={setTela}
                aoSalvar={(nova) => {
                  setConfig(nova)
                  setRelogio(COMECO)
                  setTela('principal')
                }}
                aoCancelar={() => setTela('principal')}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
