// Regras puras do acompanhamento: quando consultar e o que mostrar no ícone e no popup.
import type { Chegada, MemoriaEta } from './eta'
import type { ResultadoFeed } from './feed'
import { PARAMETROS_ETA } from './parametros'

const MINUTO_MS = 60_000
/** Quanto dura o acompanhamento depois de abrir o popup. */
export const DURACAO_MANUAL_MS = 30 * MINUTO_MS

// ---------- Quando acompanhar ----------

/** O estado do acompanhamento guardado (o mesmo de EstadoManual, sem depender do armazenamento). */
export interface EstadoDoManual {
  /** acompanha até este instante; null = nunca abriu */
  ate: number | null
  alvo: Alvo | null
}

export const acompanhando = ({ ate }: Pick<EstadoDoManual, 'ate'>, agora: number): boolean =>
  ate !== null && ate > agora

/** Abrir o popup liga o acompanhamento por 30 min, ou estende se já estava ligado (com o mesmo ônibus). */
export function aoAbrirPopup(estado: EstadoDoManual, agora: number): EstadoDoManual {
  return { ate: agora + DURACAO_MANUAL_MS, alvo: acompanhando(estado, agora) ? estado.alvo : null }
}

export interface Alvo {
  veiculo: string
  segundos: number
  /** padrão e índice do ponto em que o ônibus seguido foi visto */
  padraoId: string
  indice: number
  /** última vez que apareceu na lista */
  vistoEm: number
}

/**
 * Segue o ônibus mais próximo enquanto acompanha. "Passou" vem só da regra híbrida (memória do
 * veículo, caso 1.2). Se ele some sem ter passado, continua sendo seguido por até 3 min e, depois
 * de 60 s sumido, fica "sem sinal". Passado esse prazo, segue o próximo da lista.
 */
export function atualizarAlvo(
  alvo: Alvo | null,
  chegadas: readonly Chegada[],
  memoria: MemoriaEta,
  agora: number,
): { alvo: Alvo | null; passou: boolean; semSinal: boolean } {
  const seguir = (c: Chegada): Alvo => ({
    veiculo: c.veiculo,
    segundos: c.segundos,
    padraoId: c.padraoId,
    indice: c.indice,
    vistoEm: agora,
  })
  const mesmo = alvo ? chegadas.find((c) => c.veiculo === alvo.veiculo) : undefined
  if (mesmo) return { alvo: seguir(mesmo), passou: false, semSinal: false }
  if (alvo) {
    const v = memoria.veiculos[alvo.veiculo]
    if (v && v.padraoId === alvo.padraoId && v.passou.includes(alvo.indice)) {
      return { alvo: null, passou: true, semSinal: false }
    }
    const sumido = agora - (alvo.vistoEm ?? agora)
    if (sumido <= PARAMETROS_ETA.alvoSumidoMaxMs) {
      return { alvo, passou: false, semSinal: sumido > PARAMETROS_ETA.alvoSemSinalMs }
    }
  }
  const primeiro = chegadas[0]
  return { alvo: primeiro ? seguir(primeiro) : null, passou: false, semSinal: false }
}

/**
 * Frase do popup para o ônibus seguido que sumiu sem ter passado (caso 2.4, "sem sinal").
 * `segundos`: a última previsão dele, de quando ainda aparecia.
 */
export function textoAlvoSemSinal(segundos: number): string {
  const minutos = minutosAte(segundos)
  const quem = minutos < 1 ? 'O busão que estava chegando' : `O busão que vinha a ${minutos} min`
  return `${quem} parou de dar sinal. Fica de olho na rua.`
}

// ---------- O que mostrar ----------

export type Situacao =
  | { tipo: 'chegadas'; chegadas: Chegada[] }
  | { tipo: 'nenhum-a-caminho' }
  | { tipo: 'sem-sinal' }
  | { tipo: 'fora-do-ar'; detalhe: string }
  | { tipo: 'fora-de-operacao' }

export function classificarSituacao(feed: ResultadoFeed, chegadas: Chegada[]): Situacao {
  if (!feed.ok) return { tipo: 'fora-do-ar', detalhe: feed.detalhe }
  if (chegadas.length > 0) return { tipo: 'chegadas', chegadas }
  if (feed.daLinha === 0) return { tipo: 'fora-de-operacao' }
  if (feed.leituras.length === 0 && feed.semSinal > 0) return { tipo: 'sem-sinal' }
  return { tipo: 'nenhum-a-caminho' }
}

export const minutosAte = (segundos: number): number => Math.max(0, Math.round(segundos / 60))

/** Ônibus do badge: o primeiro que não está parado no terminal; o do terminal só se for o único (2.1). */
export function chegadaDoBadge(chegadas: readonly Chegada[]): Chegada | undefined {
  return chegadas.find((c) => c.situacao !== 'no-terminal') ?? chegadas[0]
}

/**
 * Texto do badge: "4", "12", "já" (< 1 min ou no ponto), "?" em erro ou sem sinal, "–" sem
 * ônibus, vazio fora de operação.
 */
export function textoBadge(situacao: Situacao): string {
  switch (situacao.tipo) {
    case 'chegadas': {
      const chegada = chegadaDoBadge(situacao.chegadas)
      if (!chegada) return '–'
      return chegada.segundos < 60 || chegada.situacao === 'no-ponto'
        ? 'já'
        : String(minutosAte(chegada.segundos))
    }
    case 'fora-do-ar':
    case 'sem-sinal':
      return '?'
    case 'nenhum-a-caminho':
      return '–'
    case 'fora-de-operacao':
      return ''
  }
}

/** Âmbar do letreiro; cinza com "?" quando o feed cai ou não há sinal (PLANO §4). */
export function coresDoBadge(situacao: Situacao): { fundo: string; texto: string } {
  return situacao.tipo === 'fora-do-ar' || situacao.tipo === 'sem-sinal'
    ? { fundo: '#A7A59D', texto: '#0B0B0B' }
    : { fundo: '#FFB020', texto: '#0B0B0B' }
}
