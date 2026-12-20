// Linhas metropolitanas: a projeção no traçado (gerador e extensão usam a mesma conta) e a leitura do
// tempo real da Mobilibus. Fixture: resposta real de get-route-info da linha 3948 (20/12/2026).
import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { memoriaVazia } from './eta'
import { juntarDados } from './dados'
import { montarTracado, projetar } from './rota'
import { lerVeiculos } from './feed-mobilibus'
import { passoDoCiclo } from './passo'
import { lerListaDeRotas, montarPadrao, unificarPontos, type SentidoMobilibus } from '../../dados/src/rmbh'

const sentidos = JSON.parse(
  readFileSync(new URL('../../dados/fixtures/mobilibus-3948.json', import.meta.url), 'utf8'),
) as SentidoMobilibus[]
const rota = { rota: 'hf7q', numero: '3948', nome: 'Água Limpa / Belo Horizonte' }
const [ida, volta] = sentidos.map((s) => montarPadrao('1sb79', rota, s))
const AGORA = Date.UTC(2026, 11, 21, 10, 0)

describe('montarPadrao', () => {
  it('projeta os pontos no traçado, em ordem, perto da distância da própria Mobilibus', () => {
    for (const m of [ida, volta]) {
      expect(m).not.toBeNull()
      const { dist } = m!.padrao
      expect(dist.every((d, i) => i === 0 || d >= (dist[i - 1] ?? 0))).toBe(true)
      // a Mobilibus mede pela rua também: até 3% de diferença no fim de ~50 km
      expect(m!.conferencia.maiorDiferencaM).toBeLessThan(1500)
      expect(m!.conferencia.maiorAfastamentoM).toBeLessThan(60)
    }
    expect(ida!.padrao).toMatchObject({ id: '1sb79:hf7q:2722285', linha: '3948', sentido: 1, nl: [2722285] })
    expect(ida!.padrao.perfis[0]?.t.at(-1)).toBe(6215)
  })

  it('lê a lista de linhas da página', () => {
    const html =
      '<option value="hf7q">3948 - Água Limpa / Belo Horizonte</option><option value="">Escolha</option>'
    expect(lerListaDeRotas(html)).toEqual([rota])
  })
})

describe('lerVeiculos', () => {
  const padrao = ida!.padrao
  const parada = sentidos[0]!.stops[30]!
  const veiculo = (extra: object) => ({
    id: '95078',
    lat: parada.lat,
    lon: parada.lon,
    pt: AGORA - 20_000,
    tid: 2722285,
    ...extra,
  })

  it('vira DT pela projeção, no padrão da viagem', () => {
    const r = lerVeiculos([veiculo({})], [padrao], memoriaVazia(), AGORA)
    expect(r.ok && r.totalLinhas).toBeNull()
    if (!r.ok) throw new Error('feed')
    expect(r.leituras).toHaveLength(1)
    expect(Math.abs((r.leituras[0]?.distancia ?? 0) - (padrao.dist[30] ?? 0))).toBeLessThan(20)
    expect(r.leituras[0]).toMatchObject({ veiculo: '1sb79:95078', nl: 2722285, sv: 2 })
  })

  it('leitura velha ou fora da rota conta como sem sinal; viagem de outro sentido fica de fora', () => {
    const r = lerVeiculos(
      [
        veiculo({ pt: AGORA - 3 * 3_600_000 }),
        veiculo({ id: '2', lat: -19.8, lon: -44.2 }),
        veiculo({ id: '3', tid: 2722286 }),
      ],
      [padrao],
      memoriaVazia(),
      AGORA,
    )
    expect(r).toMatchObject({ ok: true, leituras: [], semSinal: 2, daLinha: 3 })
  })

  it('o ciclo não descarta a resposta (sem controle de resposta parcial)', () => {
    const feed = lerVeiculos([veiculo({})], [padrao], memoriaVazia(), AGORA)
    const passo = passoDoCiclo(
      { memoria: memoriaVazia(), totais: [], manual: { ate: null, alvo: null, habitualParadoAte: null } },
      [],
      feed,
      AGORA,
    )
    expect(passo.descartado).toBe(false)
    expect(passo.estado.totais).toEqual([])
  })
})

describe('juntarDados', () => {
  it('linha metropolitana com número de BH ganha " RM"; ponto repetido fica uma vez', () => {
    const ponto = { id: '1', nome: 'P', lat: 0, lon: 0 }
    const bh = {
      versao: 'a',
      geradoEm: '',
      pontos: [ponto],
      linhas: [{ numero: '101', nome: 'BH', cor: '' }],
      padroes: [],
    }
    const rm = {
      versao: 'b',
      geradoEm: '',
      pontos: [ponto, { ...ponto, id: '2' }],
      linhas: [
        { numero: '101', nome: 'Neves', cor: '' },
        { numero: '3948', nome: 'Água Limpa', cor: '' },
      ],
      padroes: [ida!.padrao, { ...ida!.padrao, id: 'x', linha: '101', sublinha: '101' }],
    }
    const j = juntarDados(bh, rm)
    expect(j.pontos.map((p) => p.id)).toEqual(['1', '2'])
    expect(j.linhas.map((l) => l.numero)).toEqual(['101', '101 RM', '3948'])
    expect(j.padroes.map((p) => p.linha)).toEqual(['3948', '101 RM'])
  })
})

describe('projetar com rumo', () => {
  // Ida e volta pela mesma rua: ~1,1 km para o norte e de volta para o sul.
  const tracado = montarTracado([
    { lat: -19.9, lon: -43.9 },
    { lat: -19.89, lon: -43.9 },
    { lat: -19.9, lon: -43.9 },
  ])
  const meio = { lat: -19.895, lon: -43.9 }

  it('sem rumo fica com a primeira passagem; com rumo, com a do lado para onde o ônibus aponta', () => {
    const primeira = projetar(tracado, meio)!.metros
    expect(primeira).toBeCloseTo(556, -1)
    expect(projetar(tracado, meio, 0, 60, 0)!.metros).toBeCloseTo(primeira, 0)
    expect(projetar(tracado, meio, 0, 60, 180)!.metros).toBeCloseTo(primeira + 1112, -1)
  })
})

describe('unificarPontos', () => {
  it('ponto metropolitano a até 10 m de um de BH passa a usar o código de BH; o do outro lado da rua não', () => {
    const deBH = [{ id: 'bh1', nome: 'Avenida X 100', lat: -19.9, lon: -43.9 }]
    const mesmo = { id: 'm1', nome: 'Av. X, 100', lat: -19.90005, lon: -43.9 } // ~5,5 m
    const outroLado = { id: 'm2', nome: 'Av. X, 101', lat: -19.9002, lon: -43.9 } // ~22 m
    const padroes = [{ ...ida!.padrao, pontos: ['m1', 'm2'] }]
    const r = unificarPontos([mesmo, outroLado], padroes, deBH)
    expect(r.unificados).toBe(1)
    expect(r.pontos.map((p) => p.id)).toEqual(['m2'])
    expect(padroes[0]!.pontos).toEqual(['bh1', 'm2'])
  })
})
