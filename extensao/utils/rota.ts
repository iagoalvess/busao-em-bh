// Geometria do traçado das linhas da Mobilibus (rmbh.json). O feed delas traz só latitude e longitude;
// aqui a posição vira "metros desde o início da viagem", o mesmo DT que o feed da PBH já entrega.
// Usado pela extensão (cada leitura) e pelo gerador (os pontos de cada padrão), com a mesma conta.
/** Latitude e longitude em graus (mesma forma do Coordenada de eta.ts). */
interface Coordenada {
  lat: number
  lon: number
}

const RAIO_DA_TERRA_M = 6_371_000
const RADIANO = Math.PI / 180

/** Traçado em metros num plano local (o erro é desprezível na escala de uma região metropolitana). */
export interface Tracado {
  /** origem do plano */
  lat0: number
  lon0: number
  x: number[]
  y: number[]
  /** metros acumulados até cada vértice */
  acum: number[]
}

/** Polyline codificada do Google (precisão 5), o formato do `shape` da Mobilibus. */
export function decodificarPolyline(codigo: string): Coordenada[] {
  const pontos: Coordenada[] = []
  let i = 0
  let lat = 0
  let lon = 0
  const proximo = (): number => {
    let resultado = 0
    let deslocamento = 0
    let byte: number
    do {
      byte = codigo.charCodeAt(i++) - 63
      resultado |= (byte & 0x1f) << deslocamento
      deslocamento += 5
    } while (byte >= 0x20 && i < codigo.length)
    return resultado & 1 ? ~(resultado >> 1) : resultado >> 1
  }
  while (i < codigo.length) {
    lat += proximo()
    lon += proximo()
    pontos.push({ lat: lat / 1e5, lon: lon / 1e5 })
  }
  return pontos
}

export function montarTracado(pontos: readonly Coordenada[]): Tracado {
  const lat0 = pontos[0]?.lat ?? 0
  const lon0 = pontos[0]?.lon ?? 0
  const escala = Math.cos(lat0 * RADIANO) * RADIANO * RAIO_DA_TERRA_M
  const x: number[] = []
  const y: number[] = []
  const acum: number[] = []
  for (const p of pontos) {
    const xi = (p.lon - lon0) * escala
    const yi = (p.lat - lat0) * RADIANO * RAIO_DA_TERRA_M
    const n = x.length
    acum.push(n === 0 ? 0 : (acum[n - 1] ?? 0) + Math.hypot(xi - (x[n - 1] ?? 0), yi - (y[n - 1] ?? 0)))
    x.push(xi)
    y.push(yi)
  }
  return { lat0, lon0, x, y, acum }
}

export interface Projecao {
  /** metros pelo traçado desde o início */
  metros: number
  /** distância em linha reta do ponto ao traçado */
  afastamentoM: number
}

/**
 * Projeta a coordenada no traçado a partir de `desdeM` metros. Fica com o primeiro trecho que chega a
 * menos de `raioM` (e desce até o mínimo local dele): numa linha que passa duas vezes pela mesma rua,
 * isso pega a passagem mais próxima à frente, não a da volta. Sem nenhum trecho no raio, o mais perto.
 * Com `rumo` (graus, 0 = norte, sentido horário), só valem trechos a até 90° dele: na ida e na volta
 * pela mesma avenida o ônibus aponta para lados opostos, e isso resolve já na primeira leitura.
 */
export function projetar(t: Tracado, p: Coordenada, desdeM = 0, raioM = 60, rumo?: number): Projecao | null {
  const n = t.x.length
  if (n < 2) return null
  const escala = Math.cos(t.lat0 * RADIANO) * RADIANO * RAIO_DA_TERRA_M
  const px = (p.lon - t.lon0) * escala
  const py = (p.lat - t.lat0) * RADIANO * RAIO_DA_TERRA_M

  const noTrecho = (k: number): Projecao => {
    const ax = t.x[k] ?? 0
    const ay = t.y[k] ?? 0
    const dx = (t.x[k + 1] ?? 0) - ax
    const dy = (t.y[k + 1] ?? 0) - ay
    const c2 = dx * dx + dy * dy
    const f = c2 === 0 ? 0 : Math.min(1, Math.max(0, ((px - ax) * dx + (py - ay) * dy) / c2))
    return {
      metros: (t.acum[k] ?? 0) + f * Math.sqrt(c2),
      afastamentoM: Math.hypot(ax + f * dx - px, ay + f * dy - py),
    }
  }

  let inicio = 0
  while (inicio < n - 2 && (t.acum[inicio + 1] ?? 0) <= desdeM) inicio++

  let melhor: Projecao | null = null
  for (let k = inicio; k < n - 1; k++) {
    const atual = noTrecho(k)
    if (atual.metros < desdeM) continue
    if (rumo !== undefined && foraDoRumo(t, k, rumo)) continue
    if (melhor && melhor.afastamentoM < raioM && atual.afastamentoM > melhor.afastamentoM) return melhor
    if (!melhor || atual.afastamentoM < melhor.afastamentoM) melhor = atual
  }
  return melhor
}

/** O trecho k aponta para mais de 90° do rumo? Trecho de comprimento zero não tem rumo: vale. */
function foraDoRumo(t: Tracado, k: number, rumo: number): boolean {
  const dx = (t.x[k + 1] ?? 0) - (t.x[k] ?? 0)
  const dy = (t.y[k + 1] ?? 0) - (t.y[k] ?? 0)
  if (dx === 0 && dy === 0) return false
  const doTrecho = (Math.atan2(dx, dy) * 180) / Math.PI
  return Math.abs(((((rumo - doTrecho) % 360) + 540) % 360) - 180) > 90
}
