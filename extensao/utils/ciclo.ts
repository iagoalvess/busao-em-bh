// Uma rodada de consulta: feed → tempo → ícone e alarme. Usada pelo service worker e pelo popup.
import { browser } from 'wxt/browser'
import { onibusNoMapa } from '../mapa/cena'
import {
  configuracao,
  estadoManual,
  memoriaEta,
  recorte as recorteItem,
  totaisFeed,
  ultimaConsulta,
  type UltimaConsulta,
} from './armazenamento'
import { alvosDoRecorte, carregarDados, garantirRecorte } from './dados'
import { buscarFeed } from './feed'
import { buscarFeedMobilibus } from './feed-mobilibus'
import { passoDoCiclo } from './passo'
import { VERSAO_DADOS } from './versao-dados'
import { acompanhando, aoAbrirPopup, coresDoBadge, textoBadge } from './regras'

export const ALARME_ACOMPANHAR = 'acompanhar'

/** Liga o alarme de 30 s só enquanto acompanha; devolve se está acompanhando. */
export async function sincronizarAlarmes(agora = Date.now()): Promise<boolean> {
  const [config, manual] = await Promise.all([configuracao.getValue(), estadoManual.getValue()])
  const ativo = config !== null && acompanhando(manual, agora)
  if (ativo) {
    const existente = await browser.alarms.get(ALARME_ACOMPANHAR)
    if (!existente)
      await browser.alarms.create(ALARME_ACOMPANHAR, { periodInMinutes: 0.5, delayInMinutes: 0.5 })
  } else {
    await browser.alarms.clear(ALARME_ACOMPANHAR)
    await browser.action.setBadgeText({ text: '' })
  }
  return ativo
}

/** Abrir o popup: liga (ou estende) o acompanhamento por 30 min e religa o alarme. */
export async function ligarAoAbrir(agora = Date.now()): Promise<void> {
  if (!(await configuracao.getValue())) return
  await estadoManual.setValue(aoAbrirPopup(await estadoManual.getValue(), agora))
  await sincronizarAlarmes(agora)
}

/** Consulta o feed, calcula e guarda a situação. Atualiza o ícone enquanto acompanha. */
export async function executarCiclo(agora = Date.now()): Promise<UltimaConsulta | null> {
  const config = await configuracao.getValue()
  if (!config) return null

  // Só o recorte da linha escolhida; o bh.json inteiro só é aberto se o recorte não servir
  // (ausente, dados de outra versão ou configuração trocada).
  const obtido = await garantirRecorte(await recorteItem.getValue(), config, VERSAO_DADOS, carregarDados)
  if (!obtido.ok) {
    const consulta: UltimaConsulta = {
      instante: agora,
      situacao: { tipo: 'fora-do-ar', detalhe: obtido.detalhe },
    }
    await ultimaConsulta.setValue(consulta)
    return consulta
  }
  if (obtido.remontado) await recorteItem.setValue(obtido.recorte)
  const alvos = alvosDoRecorte(obtido.recorte)
  const linha = alvos[0]?.padrao.linha
  if (linha === undefined) {
    const detalhe = 'O ponto ou a linha escolhidos não existem mais nos dados. Escolha de novo.'
    const consulta: UltimaConsulta = { instante: agora, situacao: { tipo: 'fora-do-ar', detalhe } }
    await ultimaConsulta.setValue(consulta)
    return consulta
  }

  // Lê os dois sentidos dos NL do grupo: a troca de SV sem zerar o DT (2.3) só aparece assim.
  const nl = [...new Set(alvos.flatMap((a) => a.filtro.nl))]
  const [memoria, totais, manual] = await Promise.all([
    memoriaEta.getValue(),
    totaisFeed.getValue(),
    estadoManual.getValue(),
  ])
  // Linha da Região Metropolitana: tempo real da Mobilibus, por linha, com o DT pela projeção no traçado.
  const feed = alvos[0]?.padrao.mobilibus
    ? await buscarFeedMobilibus(
        alvos.map((a) => a.padrao),
        memoria,
        agora,
      )
    : await buscarFeed({ nl, sv: [1, 2] }, agora)
  const passo = passoDoCiclo({ memoria, totais, manual }, alvos, feed, agora)
  // Resposta parcial: nada muda (nem badge, nem memória). Sem consulta anterior, o popup avisa que não
  // deu e que tenta de novo, em vez de ficar sem resposta.
  if (passo.descartado || !passo.situacao)
    return (
      (await ultimaConsulta.getValue()) ?? {
        instante: agora,
        situacao: { tipo: 'fora-do-ar', detalhe: 'Resposta parcial do feed' },
      }
    )

  const alvo = passo.estado.manual.alvo
  const consulta: UltimaConsulta = {
    instante: agora,
    situacao: passo.situacao,
    onibus: onibusNoMapa(passo.situacao, passo.estado.memoria),
    ...(passo.alvoSemSinal && alvo ? { alvoSemSinal: { segundos: alvo.segundos } } : {}),
  }
  await Promise.all([
    memoriaEta.setValue(passo.estado.memoria),
    totaisFeed.setValue(passo.estado.totais),
    estadoManual.setValue(passo.estado.manual),
    ultimaConsulta.setValue(consulta),
  ])

  if (!(await sincronizarAlarmes(agora))) return consulta

  const cores = coresDoBadge(consulta.situacao)
  await browser.action.setBadgeBackgroundColor({ color: cores.fundo })
  await browser.action.setBadgeTextColor?.({ color: cores.texto })
  await browser.action.setBadgeText({ text: textoBadge(consulta.situacao) })
  return consulta
}
