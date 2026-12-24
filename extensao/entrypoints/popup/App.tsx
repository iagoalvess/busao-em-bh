import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  configuracao,
  salvarConfiguracao,
  ultimaConsulta,
  type Configuracao,
  type UltimaConsulta,
} from '@/utils/armazenamento'
import { executarCiclo, ligarAoAbrir } from '@/utils/ciclo'
import { carregarDados, padroesPorId, type ResultadoDados } from '@/utils/dados'
import { Ajustes } from './Ajustes'
import { Configurar } from './Configurar'
import { Topo } from './componentes'
import { MapaDoPonto } from './MapaDoPonto'
import { Principal } from './Principal'

const SEM_ONIBUS: never[] = []
type Tela = 'principal' | 'ajustes' | 'configurar'
const INTERVALO_MS = 30_000

export function App() {
  const [dados, setDados] = useState<ResultadoDados | null>(null)
  const [config, setConfig] = useState<Configuracao | null | undefined>(undefined)
  const [consulta, setConsulta] = useState<UltimaConsulta | null>(null)
  const [consultando, setConsultando] = useState(false)
  const [tela, setTela] = useState<Tela>('principal')
  const [agora, setAgora] = useState(() => Date.now())

  // Carrega o que está guardado e acompanha as mudanças (o service worker também escreve).
  useEffect(() => {
    void carregarDados().then(setDados)
    void configuracao.getValue().then(setConfig)
    void ultimaConsulta.getValue().then(setConsulta)
    const desligar = [configuracao.watch(setConfig), ultimaConsulta.watch(setConsulta)]
    return () => desligar.forEach((f) => f())
  }, [])

  const consultar = useCallback(async () => {
    setConsultando(true)
    try {
      const nova = await executarCiclo()
      if (nova) setConsulta(nova)
    } finally {
      setAgora(Date.now())
      setConsultando(false)
    }
  }, [])

  // Com configuração, abrir liga (ou estende) o acompanhamento por 30 min e consulta na hora, o que já
  // atualiza o ícone. Depois consulta a cada 30 s enquanto o popup está aberto.
  const chaveConsulta = config ? `${config.padraoIds.join(',')}|${config.pontoId}` : null
  useEffect(() => {
    if (!chaveConsulta) return
    const primeira = setTimeout(() => void ligarAoAbrir().then(consultar), 0)
    const id = setInterval(() => void consultar(), INTERVALO_MS)
    return () => {
      clearTimeout(primeira)
      clearInterval(id)
    }
  }, [chaveConsulta, consultar])

  // Grava a configuração e, junto, o recorte da linha que o service worker usa a cada ciclo.
  const guardar = async (nova: Configuracao) => {
    if (dados?.ok) await salvarConfiguracao(nova, dados.dados)
    else await configuracao.setValue(nova)
    setConfig(nova)
  }

  const salvarEscolha = async (nova: Configuracao) => {
    if (nova.padraoIds.join() !== config?.padraoIds.join() || nova.pontoId !== config?.pontoId) {
      await ultimaConsulta.setValue(null)
      setConsulta(null)
    }
    await guardar(nova)
    setTela('principal')
  }

  const ponto = dados?.ok && config ? dados.dados.pontos.find((p) => p.id === config.pontoId) : undefined
  const padroes = useMemo(
    () => (dados?.ok && config ? padroesPorId(dados.dados, config.padraoIds) : []),
    [dados, config],
  )
  const padrao = padroes[0]

  // Chamada como função, não como componente, para não remontar as telas a cada atualização.
  const corpo = () => {
    if (dados === null || config === undefined) return <p className="pop-vazio">Carregando…</p>
    if (!dados.ok) {
      return (
        <>
          <h2>Algo deu errado</h2>
          <p>Não deu para abrir a lista de pontos e linhas. Feche e abra de novo.</p>
        </>
      )
    }
    if (!config || tela === 'configurar') {
      return (
        <Configurar
          dados={dados.dados}
          atual={config}
          aoSalvar={(c) => void salvarEscolha(c)}
          aoCancelar={config ? () => setTela('principal') : undefined}
        />
      )
    }
    if (tela === 'ajustes') {
      return (
        <Ajustes
          config={config}
          resumo={[padrao?.linha, ponto?.nome].filter(Boolean).join(' · ')}
          aoMudar={(c) => void guardar(c)}
          aoTrocarPonto={() => setTela('configurar')}
          aoVoltar={() => setTela('principal')}
        />
      )
    }
    return (
      <Principal
        caminhadaMin={config.caminhadaMin}
        ponto={ponto}
        padrao={padrao}
        consulta={consulta}
        consultando={consultando}
        agora={agora}
        mapa={<MapaDoPonto ponto={ponto} padroes={padroes} onibus={consulta?.onibus ?? SEM_ONIBUS} />}
      />
    )
  }

  const naPrincipal = dados?.ok && config && tela === 'principal'
  return (
    <main className="pop">
      <Topo aoAbrirAjustes={naPrincipal ? () => setTela('ajustes') : undefined} />
      {corpo()}
    </main>
  )
}
