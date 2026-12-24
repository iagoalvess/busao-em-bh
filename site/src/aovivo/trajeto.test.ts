import { expect, test } from 'vitest'
import { codificarPolyline } from '../../../dados/src/tracados.ts'
import { lugarEm, metrosNoTrajeto, montarTrajeto, pedaco } from './trajeto'

// Vai ~2,1 km para o leste e volta pela mesma rua.
const IDA_E_VOLTA = montarTrajeto(
  codificarPolyline([
    { lat: -19.92, lon: -43.95 },
    { lat: -19.92, lon: -43.94 },
    { lat: -19.92, lon: -43.93 },
    { lat: -19.92, lon: -43.94 },
    { lat: -19.92, lon: -43.95 },
  ]),
)
const TOTAL = IDA_E_VOLTA.tracado.acum.at(-1)!
const NO_MEIO = { lat: -19.9201, lon: -43.94 }

test('o DT separa a ida da volta na mesma rua', () => {
  expect(metrosNoTrajeto(IDA_E_VOLTA, NO_MEIO, TOTAL * 0.25, 1)).toBeCloseTo(TOTAL * 0.25, -1)
  expect(metrosNoTrajeto(IDA_E_VOLTA, NO_MEIO, TOTAL * 0.75, 1)).toBeCloseTo(TOTAL * 0.75, -1)
})

test('longe do desenho não tem posição nele', () => {
  expect(metrosNoTrajeto(IDA_E_VOLTA, { lat: -19.93, lon: -43.94 }, 1000, 1)).toBeNull()
})

test('o pedaço começa no ônibus e termina no ponto', () => {
  const p = pedaco(IDA_E_VOLTA, 100, TOTAL / 2)
  expect(p[0]).toEqual(lugarEm(IDA_E_VOLTA, 100))
  expect(p.at(-1)![0]).toBeCloseTo(-43.93, 5)
  expect(pedaco(IDA_E_VOLTA, 200, 100)).toEqual([])
})
