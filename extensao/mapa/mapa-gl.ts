// O mapa em si (MapLibre). Carregado só quando a seção chega perto da tela: ver Mapa.tsx.
import { LngLatBounds, Map as MapaGl, Marker, setWorkerUrl, type GeoJSONSource } from 'maplibre-gl'
import enderecoDoWorker from 'maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url'
import 'maplibre-gl/dist/maplibre-gl.css'
import { estiloDoMapa, linhaGeo, type Tema } from './estilo-mapa'
import { lugarEm, pedaco, type Coordenada, type Trajeto } from './trajeto'

setWorkerUrl(enderecoDoWorker)

/** Praça Sete: o que aparece antes da escolha. */
const CENTRO: Coordenada = [-43.9386, -19.9191]
type Limites = [Coordenada, Coordenada]
/** BH inteira com folga: a oeste sobra mais, porque na página o cartão cobre a esquerda do mapa. */
const LIMITES_BH: Limites = [
  [-44.25, -20.13],
  [-43.72, -19.68],
]
/** Na extensão entram as linhas metropolitanas. */
const LIMITES_RMBH: Limites = [
  [-44.65, -20.5],
  [-43.35, -19.3],
]
const DESLIZE_MS = 4000
/** Pulo maior que isto entre duas leituras não é trajeto: vai direto. */
const DESLIZE_MAXIMO_M = 1500

export interface OnibusDoMapa {
  id: string
  rotulo: string
  lugar: Coordenada
  /** metros no trajeto mostrado; null = fora dele (outra variação da linha ou desvio) */
  metros: number | null
}

export interface Cena {
  ponto: Coordenada | null
  /** o mesmo objeto enquanto o desenho for o mesmo */
  trajeto: Trajeto | null
  metrosDoPonto: number | null
  onibus: OnibusDoMapa[]
}

export interface Folga {
  top: number
  right: number
  bottom: number
  left: number
}

const DESENHO_DO_ONIBUS =
  '<svg viewBox="0 12 100 62" fill-rule="evenodd"><path d="M18 20H78Q88 20 90 30L93 46V60H85A12 12 0 0 0 61 60H39A12 12 0 0 0 15 60H8V30Q8 20 18 20ZM16 29V42H29V29ZM34 29V42H47V29ZM52 29V42H65V29ZM70 29V42H84L82 32Q81 29 78 29Z"/><path d="M18.5 61a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0ZM64.5 61a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0Z"/></svg>'

const semMovimento = () => matchMedia('(prefers-reduced-motion: reduce)').matches

function elemento(classe: string, html: string) {
  const e = document.createElement('div')
  e.className = classe
  e.innerHTML = html
  return e
}

interface Marcado {
  marcador: Marker
  rotulo: HTMLElement
  metros: number | null
  quadro: number
}

export class MapaDoBusao {
  private readonly mapa: MapaGl
  private readonly folga: () => Folga
  private readonly onibus = new Map<string, Marcado>()
  private readonly doPonto = new Marker({
    element: elemento('mapa-ponto', '<i></i><b>Seu ponto</b>'),
    anchor: 'top',
    offset: [0, -10],
  })
  private cena: Cena = { ponto: null, trajeto: null, metrosDoPonto: null, onibus: [] }
  private falta: Coordenada[] = []
  private tema: Tema

  /** `compacto`: o do popup, onde a página não rola e a roda do mouse pode aproximar direto. */
  constructor(caixa: HTMLElement, tema: Tema, folga: () => Folga, compacto: boolean) {
    this.tema = tema
    this.folga = folga
    this.mapa = new MapaGl({
      container: caixa,
      style: estiloDoMapa(tema, [], []),
      center: CENTRO,
      zoom: 12.4,
      // Na extensão há linhas metropolitanas, com ônibus a mais de 60 km.
      minZoom: compacto ? 8 : 10,
      maxBounds: compacto ? LIMITES_RMBH : LIMITES_BH,
      maxZoom: 17,
      attributionControl: false,
      dragRotate: false,
      pitchWithRotate: false,
      // Sem isto, rolar a página por cima do mapa prende a pessoa nele. O aviso que vem junto
      // ("segure Ctrl…") fica escondido em mapa.css.
      cooperativeGestures: !compacto,
    })
    this.mapa.touchZoomRotate.disableRotation()
    this.mapa.jumpTo({ padding: folga() })
    // Sem as ruas (OpenFreeMap fora do ar), o trajeto e os ônibus continuam sobre o fundo liso.
    this.mapa.on('error', () => {})
    this.mapa.on('style.load', () => this.redesenhar())
  }

  mostrar(cena: Cena) {
    const antes = this.cena
    this.cena = cena
    if (cena.ponto) this.doPonto.setLngLat(cena.ponto).addTo(this.mapa)
    else this.doPonto.remove()

    const presentes = new Set(cena.onibus.map((o) => o.id))
    for (const [id, m] of this.onibus) {
      if (presentes.has(id)) continue
      cancelAnimationFrame(m.quadro)
      m.marcador.remove()
      this.onibus.delete(id)
    }
    const mesmoTrajeto = antes.trajeto === cena.trajeto
    for (const o of cena.onibus) this.mover(o, mesmoTrajeto)
    this.redesenhar()

    // Só mexe no enquadramento quando muda o que se olha: não briga com quem arrastou o mapa.
    const mudou =
      antes.ponto?.join() !== cena.ponto?.join() ||
      !mesmoTrajeto ||
      antes.onibus[0]?.id !== cena.onibus[0]?.id
    if (mudou) this.enquadrar()
  }

  enquadrar() {
    const { ponto, onibus } = this.cena
    const duration = semMovimento() ? 0 : 800
    if (!ponto) {
      this.mapa.easeTo({ center: CENTRO, zoom: 12.4, padding: this.folga(), duration })
      return
    }
    // O ponto e os dois próximos: com mais, uma linha longa encolhe tudo.
    const caixa = new LngLatBounds(ponto, ponto)
    for (const o of onibus.slice(0, 2)) caixa.extend(o.lugar)
    this.mapa.setPadding({ top: 0, right: 0, bottom: 0, left: 0 })
    this.mapa.fitBounds(caixa, { padding: this.folga(), duration, maxZoom: 15 })
  }

  aproximar(passo: 1 | -1) {
    this.mapa.zoomTo(this.mapa.getZoom() + passo, { duration: semMovimento() ? 0 : 250 })
  }

  trocarTema(tema: Tema) {
    if (tema === this.tema) return
    this.tema = tema
    this.mapa.setStyle(estiloDoMapa(tema, this.cena.trajeto?.coordenadas ?? [], this.falta))
  }

  remover() {
    for (const m of this.onibus.values()) cancelAnimationFrame(m.quadro)
    this.mapa.remove()
  }

  private mover(o: OnibusDoMapa, mesmoTrajeto: boolean) {
    let m = this.onibus.get(o.id)
    if (!m) {
      const caixa = elemento('mapa-onibus', `<i>${DESENHO_DO_ONIBUS}</i><b></b>`)
      m = {
        marcador: new Marker({ element: caixa, offset: [0, 8] }).setLngLat(o.lugar).addTo(this.mapa),
        rotulo: caixa.querySelector('b')!,
        metros: null,
        quadro: 0,
      }
      this.onibus.set(o.id, m)
    }
    m.rotulo.textContent = o.rotulo
    cancelAnimationFrame(m.quadro)

    const { trajeto } = this.cena
    const de = m.metros
    const ate = o.metros
    const andou = de !== null && ate !== null ? ate - de : 0
    m.metros = ate
    if (!trajeto || !mesmoTrajeto || andou <= 0 || andou > DESLIZE_MAXIMO_M || semMovimento()) {
      m.marcador.setLngLat(ate !== null && trajeto ? lugarEm(trajeto, ate) : o.lugar)
      return
    }
    const marcado = m
    const inicio = performance.now()
    const quadro = (agora: number) => {
      const f = Math.min(1, (agora - inicio) / DESLIZE_MS)
      marcado.marcador.setLngLat(lugarEm(trajeto, de! + andou * f))
      if (f < 1) marcado.quadro = requestAnimationFrame(quadro)
    }
    marcado.quadro = requestAnimationFrame(quadro)
  }

  /** O trajeto inteiro em cinza e, por cima, o que falta para o próximo ônibus chegar ao ponto. */
  private redesenhar() {
    const { trajeto, metrosDoPonto, onibus } = this.cena
    const proximo = onibus[0]?.metros ?? null
    this.falta =
      trajeto && metrosDoPonto !== null && proximo !== null ? pedaco(trajeto, proximo, metrosDoPonto) : []
    this.mapa.getSource<GeoJSONSource>('rota')?.setData(linhaGeo(trajeto?.coordenadas ?? []))
    this.mapa.getSource<GeoJSONSource>('falta')?.setData(linhaGeo(this.falta))
  }
}
