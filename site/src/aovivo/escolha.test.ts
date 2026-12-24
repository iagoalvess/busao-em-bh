import { expect, test } from 'vitest'
import { lerEscolha } from './escolha'

test('lê a escolha guardada e ignora o que veio estragado', () => {
  const boa = { pontoId: '1', linha: { numero: '9202', sentido: 0 } }
  // Até 24/12/2026 guardava também os minutos a pé.
  expect(lerEscolha(JSON.stringify({ ...boa, caminhadaMin: 8 }))).toEqual(boa)
  expect(lerEscolha(null)).toBeNull()
  expect(lerEscolha('{quebrado')).toBeNull()
  expect(lerEscolha('{"linha":null}')).toBeNull()
  expect(lerEscolha('{"pontoId":"1","linha":{"numero":"../x","sentido":0}}')).toEqual({
    pontoId: '1',
    linha: null,
  })
})
