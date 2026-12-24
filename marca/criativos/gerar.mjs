// Gera as imagens de divulgação: node marca/criativos/gerar.mjs
// Fotografa as telas de verdade em site/telas.html e monta as peças de pecas.html.
// Usa o Chrome e o ffmpeg instalados (a loja só aceita PNG de 24 bits, sem transparência).
import { execFileSync, spawn } from 'node:child_process'
import { copyFileSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const AQUI = import.meta.dirname
const RAIZ = join(AQUI, '../..')
const CHROME = process.env.CHROME ?? 'C:/Program Files/Google/Chrome/Application/chrome.exe'
const PORTA = 9437
const espera = (ms) => new Promise((r) => setTimeout(r, ms))

const LOJA = join(AQUI, 'chrome-web-store')
const POST = join(AQUI, 'linkedin')
const PECAS = [
  ['01-icone', 1280, 800, LOJA],
  ['02-popup', 1280, 800, LOJA],
  ['03-configurar', 1280, 800, LOJA],
  ['promo-440', 440, 280, LOJA],
  ['marquee-1400', 1400, 560, LOJA],
  ['compartilhar', 1200, 630, join(RAIZ, 'site/public')],
  ['01-icone', 1080, 1350, POST, '&em-pe'],
  ['02-popup', 1080, 1350, POST, '&em-pe'],
  ['03-configurar', 1080, 1350, POST, '&em-pe'],
]
for (const pasta of [LOJA, POST, join(AQUI, 'telas')]) mkdirSync(pasta, { recursive: true })

const temp = mkdtempSync(join(tmpdir(), 'busao-'))
const site = spawn(process.execPath, [join(RAIZ, 'node_modules/vite/bin/vite.js'), '--port', '4181', '--strictPort'], { cwd: join(RAIZ, 'site'), stdio: 'ignore' })
const chrome = spawn(CHROME, ['--headless=new', '--hide-scrollbars', '--no-first-run', `--remote-debugging-port=${PORTA}`, `--user-data-dir=${temp}`, 'about:blank'], { stdio: 'ignore' })
try {
  let aba
  for (let i = 0; i < 40 && !aba; i++) {
    await espera(250)
    aba = await fetch(`http://127.0.0.1:${PORTA}/json/list`).then((r) => r.json()).then((l) => l.find((t) => t.type === 'page')).catch(() => null)
  }
  const ws = new WebSocket(aba.webSocketDebuggerUrl)
  await new Promise((r) => (ws.onopen = r))
  const respostas = new Map()
  let n = 0
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data)
    respostas.get(m.id)?.(m)
  }
  const cmd = (method, params = {}) =>
    new Promise((ok, falha) => {
      respostas.set(++n, (m) => (m.error || m.result?.exceptionDetails ? falha(new Error(JSON.stringify(m))) : ok(m.result)))
      ws.send(JSON.stringify({ id: n, method, params }))
    })
  const js = async (expression) => (await cmd('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true })).result.value
  const abre = async (url, width, height, deviceScaleFactor = 1) => {
    await cmd('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
    await cmd('Page.navigate', { url })
    await espera(900)
    await js('document.fonts.ready.then(() => 1)')
  }
  const foto = async (destino, clip) => {
    const { data } = await cmd('Page.captureScreenshot', { format: 'png', captureBeyondViewport: !!clip, ...(clip && { clip: { ...clip, scale: 1 } }) })
    const bruta = join(temp, 'bruta.png')
    writeFileSync(bruta, Buffer.from(data, 'base64'))
    execFileSync('ffmpeg', ['-loglevel', 'error', '-y', '-i', bruta, '-pix_fmt', 'rgb24', destino])
    console.log(destino)
  }

  await cmd('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-color-scheme', value: 'light' }, { name: 'prefers-reduced-motion', value: 'reduce' }] })
  // A primeira visita aquece o Vite, que pode recarregar a página ao preparar as dependências.
  await abre('http://localhost:4181/telas.html', 1280, 900, 3)
  await espera(5000)
  await abre('http://localhost:4181/telas.html', 1280, 900, 3)
  // Cantos retos na foto; quem arredonda é a peça.
  await js(`document.head.append(Object.assign(document.createElement('style'), { textContent: '.pop, .pop::before { border-radius: 0 !important; box-shadow: none !important } .folha { border-radius: 0 !important } .mapa-fonte span { display: inline !important; padding: 5px 10px } .mapa-fonte button { display: none !important }' }))`)
  for (const [nome, passo] of [['minutos', 2], ['linha', 1]]) {
    const caixa = await js(`(async () => {
      while (!document.querySelector('.passos button')) await new Promise((r) => setTimeout(r, 100))
      document.querySelectorAll('.passos button')[${passo}].click()
      document.activeElement?.blur()
      const pop = document.querySelector('.demo .pop')
      pop.scrollIntoView({ block: 'center' })
      await new Promise((r) => setTimeout(r, ${passo === 2 ? 6000 : 700})) // as ruas do mapa vêm da internet
      const c = pop.getBoundingClientRect()
      return { x: c.x + scrollX, y: c.y + scrollY, width: c.width, height: c.height }
    })()`)
    await foto(join(AQUI, 'telas', `${nome}.png`), caixa)
  }
  copyFileSync(join(AQUI, 'telas/minutos.png'), join(RAIZ, 'docs/img/popup.png'))

  for (const [nome, w, h, pasta, extra = ''] of PECAS) {
    await abre(`${pathToFileURL(join(AQUI, 'pecas.html'))}?p=${nome}${extra}`, w, h)
    await foto(join(pasta, `${nome}.png`))
  }
  // O ícone da loja é o mesmo do pacote: 96 px de desenho e 16 px de margem transparente.
  copyFileSync(join(RAIZ, 'extensao/public/icon/128.png'), join(LOJA, 'icone-128.png'))
} finally {
  chrome.kill()
  site.kill()
}
