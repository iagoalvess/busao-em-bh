import { browser } from 'wxt/browser'
import { configuracao, estadoManual } from '@/utils/armazenamento'
import { ALARME_ACOMPANHAR, executarCiclo, sincronizarAlarmes } from '@/utils/ciclo'

// Service worker fino: as regras ficam em utils/ (regras.ts, eta.ts, feed.ts).
export default defineBackground(() => {
  browser.alarms.onAlarm.addListener((alarme) => {
    if (alarme.name === ALARME_ACOMPANHAR) void executarCiclo()
  })

  // Configuração ou acompanhamento mudou no popup: religa ou desliga os alarmes.
  configuracao.watch(() => void sincronizarAlarmes())
  estadoManual.watch((novo, antigo) => {
    if (novo.ate !== antigo.ate) void sincronizarAlarmes()
  })

  browser.runtime.onStartup.addListener(() => void sincronizarAlarmes())
  browser.runtime.onInstalled.addListener(() => {
    // Até a 3.0.0 havia um alarme para o horário habitual; quem atualiza ainda pode tê-lo agendado.
    void browser.alarms.clear('despertar')
    void sincronizarAlarmes()
  })
})
