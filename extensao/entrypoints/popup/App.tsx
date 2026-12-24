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
import { Configurar } from './Configurar'
import { Topo } from './componentes'
import { MapaDoPonto } from './MapaDoPonto'
import { Principal } from './Principal'

const SEM_ONIBUS: never[] = []
type Tela = 'principal' | 'configurar'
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

  const salvarEscolha = async (nova: Configuracao) => {
    if (nova.padraoIds.join() !== config?.padraoIds.join() || nova.pontoId !== config?.pontoId) {
      await ultimaConsulta.setValue(null)
      setConsulta(null)
    }
    // Junto vai o recorte da linha, que o service worker usa a cada ciclo.
    if (dados?.ok) await salvarConfiguracao(nova, dados.dados)
    else await configuracao.setValue(nova)
    setConfig(nova)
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
    // O ponto ou a linha guardados podem ter sumido numa atualização dos dados: escolhe de novo.
    if (!config || !ponto || !padrao || tela === 'configurar') {
      return (
        <Configurar
          dados={dados.dados}
          aoSalvar={(c) => void salvarEscolha(c)}
          aoCancelar={ponto && padrao ? () => setTela('principal') : undefined}
        />
      )
    }
    return (
      <Principal
        ponto={ponto}
        padrao={padrao}
        consulta={consulta}
        consultando={consultando}
        agora={agora}
        mapa={<MapaDoPonto ponto={ponto} padroes={padroes} onibus={consulta?.onibus ?? SEM_ONIBUS} />}
      />
    )
  }

  const naPrincipal = ponto && padrao && tela === 'principal'
  return (
    <main className="pop">
      <Topo aoTrocar={naPrincipal ? () => setTela('configurar') : undefined} />
      {corpo()}
    </main>
  )
}
