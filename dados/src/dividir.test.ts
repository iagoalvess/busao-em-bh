import { expect, test } from 'vitest'
import type { DadosBH } from '../../extensao/utils/tipos-dados.ts'
import { dividirDados, semVariacao } from './dividir.ts'

const ponto = (id: string) => ({ id, nome: `Rua ${id}`, lat: -19.9, lon: -43.9 })
const padrao = (linha: string, sentido: 0 | 1, pontos: string[], destino: string) => ({
  id: `${linha}-01:${sentido}`,
  linha,
  sublinha: `${linha}-01`,
  nl: [1],
  sentido,
  destino,
  fator: 1,
  pontos,
  dist: pontos.map((_, i) => i * 100),
  perfis: [],
})
const DADOS: DadosBH = {
  versao: 'v',
  geradoEm: '',
  pontos: ['a', 'b', 'c'].map(ponto),
  linhas: [
    { numero: '9202', nome: 'Pompéia', cor: '' },
    { numero: '30', nome: 'Diamante', cor: '' },
  ],
  padroes: [padrao('9202', 0, ['a', 'b', 'c'], 'Pompeia (Principal)'), padrao('30', 1, ['b', 'a'], 'Centro')],
}

test('cada ponto traz só as linhas que dá para pegar ali, em ordem de número', () => {
  const { indice } = dividirDados(DADOS, {})
  const linhasDe = (id: string) =>
    indice.pontos.find((p) => p[0] === id)?.[4].map((i) => indice.opcoes[i]?.[0])
  expect(linhasDe('b')).toEqual(['30', '9202'])
  expect(linhasDe('a')).toEqual(['9202'])
  expect(linhasDe('c')).toBeUndefined()
})

test('o arquivo da linha leva só os pontos e o traçado dela', () => {
  const { linhas } = dividirDados(DADOS, { '30-01:1': 'xyz', '9202-01:0': 'abc' })
  const l30 = linhas.find((l) => l.linhas[0]?.numero === '30')
  expect(l30?.pontos.map((p) => p.id)).toEqual(['a', 'b'])
  expect(l30?.tracados).toEqual({ '30-01:1': 'xyz' })
})

test('a variação da viagem sai do destino', () => {
  expect(semVariacao('Fazendinha(Via Vila Aparecida)')).toBe('Fazendinha')
  expect(semVariacao('Estoril')).toBe('Estoril')
})

test('metropolitana: uma opção por ponto, com o destino da viagem mais curta', () => {
  const mobilibus = { projeto: 'x', rota: 'y', tracado: '' }
  const { indice } = dividirDados(
    {
      ...DADOS,
      linhas: [{ numero: '100 PL', nome: 'Betim', cor: '' }],
      padroes: [
        { ...padrao('100 PL', 0, ['a', 'b', 'c', 'a'], 'Ida e volta'), mobilibus },
        { ...padrao('100 PL', 1, ['a', 'b', 'c'], 'Só ida'), mobilibus },
      ],
    },
    {},
  )
  const destinosEm = (id: string) =>
    indice.pontos.find((p) => p[0] === id)?.[4].map((i) => indice.opcoes[i]?.[2])
  expect(destinosEm('a')).toEqual(['Só ida'])
  expect(destinosEm('c')).toEqual(['Ida e volta'])
})
