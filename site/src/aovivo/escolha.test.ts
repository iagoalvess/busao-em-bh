import { expect, test } from 'vitest'
import { lerEscolha } from './escolha'

test('lê a escolha guardada e ignora o que veio estragado', () => {
  const boa = { pontoId: '1', linha: { numero: '9202', sentido: 0 }, caminhadaMin: 8 }
  expect(lerEscolha(JSON.stringify(boa))).toEqual(boa)
  expect(lerEscolha(null)).toBeNull()
  expect(lerEscolha('{quebrado')).toBeNull()
  expect(lerEscolha('{"linha":null}')).toBeNull()
  expect(lerEscolha('{"pontoId":"1","linha":{"numero":"../x","sentido":0},"caminhadaMin":999}')).toEqual({
    pontoId: '1',
    linha: null,
    caminhadaMin: 5,
  })
})
