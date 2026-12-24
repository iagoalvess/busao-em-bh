import { expect, test } from 'vitest'
import { decodificarPolyline } from '../../extensao/utils/rota.ts'
import { codificarPolyline, montarTracados } from './tracados.ts'

const PONTOS = [
  { lat: -19.91918, lon: -43.93841 },
  { lat: -19.92228, lon: -43.92555 },
  { lat: -19.92228, lon: -43.92555 },
  { lat: -19.9118, lon: -43.90477 },
]

test('o traçado codificado volta igual ao ser lido pela extensão', () => {
  const lidos = decodificarPolyline(codificarPolyline(PONTOS))
  expect(lidos).toHaveLength(PONTOS.length)
  lidos.forEach((p, i) => {
    expect(p.lat).toBeCloseTo(PONTOS[i]!.lat, 5)
    expect(p.lon).toBeCloseTo(PONTOS[i]!.lon, 5)
  })
})

test('padrão sem shape fica de fora', () => {
  const padroes = [
    { id: 'a', shapeId: '1' },
    { id: 'b', shapeId: 'não existe' },
  ]
  expect(Object.keys(montarTracados(padroes, new Map([['1', PONTOS]])))).toEqual(['a'])
})
