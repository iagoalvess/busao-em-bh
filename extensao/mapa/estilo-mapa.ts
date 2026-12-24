// O mapa de ruas com as cores do Busão. Ruas do OpenFreeMap (dados do OpenStreetMap), sem chave.
import type { Feature } from 'geojson'
import type { ExpressionSpecification, StyleSpecification } from 'maplibre-gl'
import type { Coordenada } from './trajeto'

export type Tema = 'claro' | 'escuro'

const CORES = {
  claro: {
    fundo: '#ececec',
    verde: '#dfdfdf',
    agua: '#cfcfcf',
    predio: '#e4e4e4',
    rua: '#ffffff',
    avenida: '#ffffff',
    nome: '#5c5c5c',
    contorno: '#f3f3f3',
    rota: '#979797',
    falta: '#111111',
  },
  escuro: {
    fundo: '#141414',
    verde: '#1b1b1b',
    agua: '#262626',
    predio: '#191919',
    rua: '#2a2a2a',
    avenida: '#3a3a3a',
    nome: '#a9a9a9',
    contorno: '#141414',
    rota: '#6f6f6f',
    falta: '#ffffff',
  },
}

export const linhaGeo = (coordenadas: Coordenada[]): Feature => ({
  type: 'Feature',
  properties: {},
  geometry: { type: 'LineString', coordinates: coordenadas },
})

const porZoom = (...pares: number[]) =>
  ['interpolate', ['exponential', 1.5], ['zoom'], ...pares] as unknown as ExpressionSpecification
const REDONDA = { 'line-cap': 'round', 'line-join': 'round' } as const
const RUAS_MENORES = ['minor', 'service', 'tertiary']
const AVENIDAS = ['secondary', 'primary', 'trunk', 'motorway']

export function estiloDoMapa(tema: Tema, rota: Coordenada[], falta: Coordenada[]): StyleSpecification {
  const c = CORES[tema]
  const ruas = { source: 'ruas' } as const
  return {
    version: 8,
    glyphs: 'https://tiles.openfreemap.org/fonts/{fontstack}/{range}.pbf',
    sources: {
      ruas: { type: 'vector', url: 'https://tiles.openfreemap.org/planet' },
      rota: { type: 'geojson', data: linhaGeo(rota) },
      falta: { type: 'geojson', data: linhaGeo(falta) },
    },
    layers: [
      { id: 'fundo', type: 'background', paint: { 'background-color': c.fundo } },
      { ...ruas, id: 'verde', type: 'fill', 'source-layer': 'landcover', paint: { 'fill-color': c.verde } },
      { ...ruas, id: 'parque', type: 'fill', 'source-layer': 'park', paint: { 'fill-color': c.verde } },
      { ...ruas, id: 'agua', type: 'fill', 'source-layer': 'water', paint: { 'fill-color': c.agua } },
      {
        ...ruas,
        id: 'predio',
        type: 'fill',
        'source-layer': 'building',
        minzoom: 14,
        paint: { 'fill-color': c.predio },
      },
      {
        ...ruas,
        id: 'rua',
        type: 'line',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', RUAS_MENORES]],
        layout: REDONDA,
        paint: { 'line-color': c.rua, 'line-width': porZoom(12, 0.5, 14, 2.2, 16, 8) },
      },
      {
        ...ruas,
        id: 'avenida',
        type: 'line',
        'source-layer': 'transportation',
        filter: ['in', ['get', 'class'], ['literal', AVENIDAS]],
        layout: REDONDA,
        paint: { 'line-color': c.avenida, 'line-width': porZoom(12, 1.8, 14, 5, 16, 14) },
      },
      {
        id: 'rota',
        type: 'line',
        source: 'rota',
        layout: REDONDA,
        paint: { 'line-color': c.rota, 'line-width': 3.5 },
      },
      // Os nomes ficam embaixo do trecho que falta: cobriam a linha preta no celular.
      {
        ...ruas,
        id: 'nome',
        type: 'symbol',
        'source-layer': 'transportation_name',
        filter: ['in', ['get', 'class'], ['literal', ['tertiary', ...AVENIDAS]]],
        layout: {
          'symbol-placement': 'line',
          'text-field': ['get', 'name'],
          'text-font': ['Noto Sans Regular'],
          'text-size': 11,
        },
        paint: { 'text-color': c.nome, 'text-halo-color': c.contorno, 'text-halo-width': 1.5 },
      },
      {
        id: 'falta-contorno',
        type: 'line',
        source: 'falta',
        layout: REDONDA,
        paint: { 'line-color': c.contorno, 'line-width': 10 },
      },
      {
        id: 'falta',
        type: 'line',
        source: 'falta',
        layout: REDONDA,
        paint: { 'line-color': c.falta, 'line-width': 6 },
      },
    ],
  }
}
