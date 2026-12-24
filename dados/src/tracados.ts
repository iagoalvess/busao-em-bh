// O desenho de cada padrão no mapa, em polyline codificada (precisão 5), o mesmo formato que as linhas
// metropolitanas já usam e que extensao/utils/rota.ts lê.
export interface PontoDoTracado {
  lat: number
  lon: number
}

export function codificarPolyline(pontos: readonly PontoDoTracado[]): string {
  let codigo = ''
  let lat = 0
  let lon = 0
  const numero = (diferenca: number) => {
    let v = diferenca < 0 ? ~(diferenca << 1) : diferenca << 1
    while (v >= 0x20) {
      codigo += String.fromCharCode((0x20 | (v & 0x1f)) + 63)
      v >>= 5
    }
    codigo += String.fromCharCode(v + 63)
  }
  for (const p of pontos) {
    const novaLat = Math.round(p.lat * 1e5)
    const novaLon = Math.round(p.lon * 1e5)
    numero(novaLat - lat)
    numero(novaLon - lon)
    lat = novaLat
    lon = novaLon
  }
  return codigo
}

/** id do padrão → traçado. Padrão cujo shape não existe fica de fora. */
export function montarTracados(
  padroes: readonly { id: string; shapeId: string }[],
  shapes: ReadonlyMap<string, readonly PontoDoTracado[]>,
): Record<string, string> {
  return Object.fromEntries(
    padroes.flatMap((p) => {
      const shape = shapes.get(p.shapeId)
      return shape && shape.length > 1 ? [[p.id, codificarPolyline(shape)]] : []
    }),
  )
}
