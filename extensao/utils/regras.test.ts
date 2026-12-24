import { describe, expect, it } from 'vitest'
import { RECORTES, alvoDo, instante, leiturasDo } from './__fixtures__/recortes'
import { atualizarMemoria, estimarChegadasDoGrupo, memoriaVazia, type Chegada, type MemoriaEta } from './eta'
import {
  acompanhando,
  aoAbrirPopup,
  atualizarAlvo,
  classificarSituacao,
  type Alvo,
  coresDoBadge,
  textoAlvoSemSinal,
  textoBadge,
} from './regras'

const br = (h: number, m: number) => Date.UTC(2026, 11, 1, h + 3, m) // horário de Brasília
const chegada = (veiculo: string, segundos: number, extra: Partial<Chegada> = {}): Chegada => ({
  veiculo,
  segundos,
  metros: 1000,
  situacao: 'a-caminho',
  padraoId: 'P',
  indice: 5,
  ...extra,
})

describe('acompanhamento', () => {
  it('abrir o popup liga por 30 min e depois para sozinho', () => {
    const parado = { ate: null, alvo: null }
    expect(acompanhando(parado, br(12, 0))).toBe(false)
    const estado = aoAbrirPopup(parado, br(12, 0))
    expect(estado).toEqual({ ate: br(12, 30), alvo: null })
    expect(acompanhando(estado, br(12, 29))).toBe(true)
    expect(acompanhando(estado, br(12, 30))).toBe(false)
  })

  it('abrir de novo estende para agora + 30 min e segue o mesmo ônibus', () => {
    const alvo = { veiculo: 'A', segundos: 300, padraoId: 'P', indice: 5, vistoEm: br(12, 9) }
    expect(aoAbrirPopup({ ate: br(12, 20), alvo }, br(12, 10))).toEqual({ ate: br(12, 40), alvo })
    expect(aoAbrirPopup({ ate: br(12, 20), alvo }, br(12, 21))).toEqual({ ate: br(12, 51), alvo: null })
  })
})

describe('atualizarAlvo', () => {
  const agora = br(12, 0)
  const alvo = { veiculo: 'A', segundos: 120, padraoId: 'P', indice: 5, vistoEm: agora }
  const memoriaCom = (passou: number[]): MemoriaEta => ({
    eventos: {},
    veiculos: {
      A: {
        instante: agora,
        dt: 0,
        lat: 0,
        lon: 0,
        nl: 1,
        sv: 1,
        padraoId: 'P',
        cruzamento: null,
        passou,
        ignorado: false,
      },
    },
  })

  it('segue o ônibus mais próximo e atualiza enquanto ele aparece', () => {
    expect(atualizarAlvo(null, [chegada('A', 300)], memoriaVazia(), agora)).toMatchObject({
      alvo: { veiculo: 'A', segundos: 300, vistoEm: agora },
      passou: false,
    })
  })

  it('"passou" vem só da memória do veículo (regra híbrida)', () => {
    expect(atualizarAlvo(alvo, [chegada('B', 600)], memoriaCom([5]), agora + 30_000)).toEqual({
      alvo: null,
      passou: true,
      semSinal: false,
    })
  })

  it('sumiu sem passar: segue com ele, fica sem sinal depois de 60 s e troca de alvo depois de 3 min', () => {
    const memoria = memoriaCom([])
    const outros = [chegada('B', 600)]
    expect(atualizarAlvo(alvo, outros, memoria, agora + 30_000)).toEqual({
      alvo,
      passou: false,
      semSinal: false,
    })
    expect(atualizarAlvo(alvo, outros, memoria, agora + 61_000)).toEqual({
      alvo,
      passou: false,
      semSinal: true,
    })
    expect(atualizarAlvo(alvo, outros, memoria, agora + 181_000)).toMatchObject({
      alvo: { veiculo: 'B' },
      passou: false,
    })
  })
})

describe('textoAlvoSemSinal', () => {
  it('diz a última previsão do ônibus que sumiu, em minutos', () => {
    expect(textoAlvoSemSinal(150)).toBe('O busão que vinha a 3 min parou de dar sinal. Fica de olho na rua.')
    expect(textoAlvoSemSinal(20)).toBe('O busão que estava chegando parou de dar sinal. Fica de olho na rua.')
  })
})

describe('recorte real do pico: o ônibus seguido some antes de chegar', () => {
  it('fica "sem sinal" depois de 60 s sumido, nunca "passou" sumido e passa depois de voltar', () => {
    // 8208-01:1, NV 11377: fora de 7 respostas completas seguidas (17:21–17:24) antes de chegar às 17:24:38.
    const r = RECORTES.someAntesDeChegar!
    const e = r.esperado[0]!
    const grupo = alvoDo(r, [e.indicePonto])
    const porHr = new Map(leiturasDo(r).map((l) => [l.instante, l]))
    let memoria = memoriaVazia()
    let alvo: Alvo | null = null
    const ciclos = (r.coletas ?? []).map(([coleta, hrOnibus]) => {
      const agora = instante(coleta)
      const lida = hrOnibus === null ? undefined : porHr.get(instante(hrOnibus))
      const leituras = lida ? [lida] : []
      memoria = atualizarMemoria(memoria, [grupo], leituras, agora)
      const resultado = atualizarAlvo(
        alvo,
        estimarChegadasDoGrupo([grupo], leituras, memoria, agora),
        memoria,
        agora,
      )
      alvo = resultado.alvo
      return { agora, presente: lida !== undefined, ...resultado }
    })

    const sumido = ciclos.filter((c) => !c.presente)
    expect(sumido.length).toBeGreaterThanOrEqual(3)
    expect(sumido.some((c) => c.semSinal)).toBe(true)
    expect(ciclos.filter((c) => c.semSinal && c.presente)).toEqual([])
    expect(ciclos.filter((c) => c.passou && c.agora < instante(e.chegadaFisica))).toEqual([])
    expect(ciclos.some((c) => c.passou && c.agora > instante(e.saidaFisica))).toBe(true)
  })
})

describe('classificarSituacao', () => {
  const lido = { ok: true as const, leituras: [], daLinha: 3, semSinal: 0, totalLinhas: 2500 }
  it('separa os estados da tela', () => {
    expect(classificarSituacao({ ok: false, erro: 'http', detalhe: 'HTTP 403' }, []).tipo).toBe('fora-do-ar')
    expect(classificarSituacao(lido, [chegada('A', 60)]).tipo).toBe('chegadas')
    expect(classificarSituacao({ ...lido, daLinha: 0 }, []).tipo).toBe('fora-de-operacao')
    expect(classificarSituacao({ ...lido, semSinal: 2 }, []).tipo).toBe('sem-sinal')
    expect(classificarSituacao(lido, []).tipo).toBe('nenhum-a-caminho')
  })
})

describe('textoBadge', () => {
  it('mostra os minutos do próximo, "já" com menos de 1 min e "?" em erro', () => {
    expect(textoBadge({ tipo: 'chegadas', chegadas: [chegada('A', 240)] })).toBe('4')
    expect(textoBadge({ tipo: 'chegadas', chegadas: [chegada('A', 720)] })).toBe('12')
    expect(textoBadge({ tipo: 'chegadas', chegadas: [chegada('A', 59)] })).toBe('já')
    expect(textoBadge({ tipo: 'fora-do-ar', detalhe: '' })).toBe('?')
  })

  it('"já" para o ônibus no ponto, mesmo com previsão de 90 s', () => {
    expect(textoBadge({ tipo: 'chegadas', chegadas: [chegada('A', 90, { situacao: 'no-ponto' })] })).toBe(
      'já',
    )
  })

  it('o ônibus parado no terminal só vai para o badge se for o único', () => {
    const terminal = chegada('T', 360, { situacao: 'no-terminal' })
    expect(textoBadge({ tipo: 'chegadas', chegadas: [terminal, chegada('A', 540)] })).toBe('9')
    expect(textoBadge({ tipo: 'chegadas', chegadas: [terminal] })).toBe('6')
  })
})

describe('coresDoBadge', () => {
  it('cinza quando o feed cai ou não há sinal, âmbar no resto', () => {
    expect(coresDoBadge({ tipo: 'fora-do-ar', detalhe: '' }).fundo).toBe('#A7A59D')
    expect(coresDoBadge({ tipo: 'sem-sinal' }).fundo).toBe('#A7A59D')
    expect(coresDoBadge({ tipo: 'chegadas', chegadas: [chegada('A', 240)] }).fundo).toBe('#FFB020')
  })
})
