import { beforeEach, describe, expect, it } from 'vitest'
import { fakeBrowser } from 'wxt/testing/fake-browser'
import { configuracao } from './armazenamento'

describe('migração da configuração', () => {
  beforeEach(() => fakeBrowser.reset())

  const resto = { pontoId: '103', caminhadaMin: 6, horarioHabitual: '18:00' }
  it.each([
    ['1 (um padrão só)', 1, { ...resto, padraoId: '9202-01:0' }, ['9202-01:0']],
    ['2 (minutos a pé e horário)', 2, { ...resto, padraoIds: ['a', 'b'] }, ['a', 'b']],
  ])('versão %s: fica só o ponto e a linha', async (_caso, v, antiga, padraoIds) => {
    await fakeBrowser.storage.local.set({ configuracao: antiga, configuracao$: { v } })
    await configuracao.migrate()
    expect(await configuracao.getValue()).toEqual({ pontoId: '103', padraoIds })
  })
})
