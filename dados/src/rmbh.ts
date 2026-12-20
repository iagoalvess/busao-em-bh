// Linhas da Região Metropolitana a partir da página pública de horários da Mobilibus
// (editor.mobilibus.com/web/bus2you/{projeto}), no formato DadosBH: extensao/public/dados/rmbh.json.
// O levantamento das fontes e dos endpoints está em docs/rmbh.md.
//
// Uso: npm run rmbh -w dados [-- --novo]   (--novo ignora o cache e baixa tudo de novo)
// Uma chamada por linha, uma por segundo (~13 min no metropolitano). O cache fica em dados/.cache/mobilibus/.

import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { decodificarPolyline, montarTracado, projetar } from '../../extensao/utils/rota.ts'
import type { DadosBH, Linha, Padrao, Ponto } from '../../extensao/utils/tipos-dados.ts'

const ENDERECO = 'https://editor.mobilibus.com'
/** Projetos com a chave publicada em página pública (docs/rmbh.md). */
export const PROJETOS = [{ chave: '1sb79', nome: 'Metropolitano (DER-MG)' }] as const
const INTERVALO_MS = 1000
const AGENTE = 'Mozilla/5.0 (compatible; cade-o-busao)'

const RAIZ_DADOS = resolve(import.meta.dirname, '..')
const CACHE = join(RAIZ_DADOS, '.cache', 'mobilibus')
const SAIDA = resolve(RAIZ_DADOS, '../extensao/public/dados/rmbh.json')

/** Uma linha da lista da página: `<option value="hf7q">3948 - Água Limpa / Belo Horizonte`. */
export interface RotaListada {
  rota: string
  numero: string
  nome: string
}

export function lerListaDeRotas(html: string): RotaListada[] {
  const rotas: RotaListada[] = []
  for (const m of html.matchAll(/<option value="([a-z0-9]+)">\s*([^<]+?)\s*</g)) {
    const [, rota = '', texto = ''] = m
    const corte = texto.indexOf(' - ')
    if (corte < 0) continue
    rotas.push({ rota, numero: texto.slice(0, corte).trim(), nome: texto.slice(corte + 3).trim() })
  }
  return rotas
}

/** Um sentido de `POST /web/get-route-info`. */
export interface SentidoMobilibus {
  dir: number
  tripId: number
  tripName: string
  shape: string
  totalTime: number
  stops: { stopId: number; stopName: string; lat: number; lon: number; dist: number; time: number }[]
}

export interface ConferenciaDist {
  padrao: string
  /** maior diferença, em metros, entre a nossa projeção e a `dist` da Mobilibus */
  maiorDiferencaM: number
  /** ponto mais longe do traçado, em metros */
  maiorAfastamentoM: number
}

/** Monta o padrão de um sentido. `dist` = projeção de cada ponto no traçado, a mesma conta do tempo real. */
export function montarPadrao(
  projeto: string,
  rota: RotaListada,
  s: SentidoMobilibus,
): { padrao: Padrao; conferencia: ConferenciaDist } | null {
  if (s.stops.length < 2 || !s.shape) return null
  const tracado = montarTracado(decodificarPolyline(s.shape))
  const dist: number[] = []
  let maiorDiferencaM = 0
  let maiorAfastamentoM = 0
  let desde = 0
  for (const p of s.stops) {
    const proj = projetar(tracado, p, desde)
    const metros = Math.round(proj?.metros ?? desde)
    dist.push(metros)
    desde = metros
    maiorAfastamentoM = Math.max(maiorAfastamentoM, proj?.afastamentoM ?? Infinity)
    maiorDiferencaM = Math.max(maiorDiferencaM, Math.abs(metros - p.dist * 1000))
  }
  const id = `${projeto}:${rota.rota}:${s.tripId}`
  return {
    padrao: {
      id,
      linha: rota.numero,
      sublinha: rota.numero,
      nl: [s.tripId],
      sentido: s.dir === 1 ? 1 : 0,
      destino: s.tripName.trim(),
      fator: 1,
      pontos: s.stops.map((p) => String(p.stopId)),
      dist,
      // Um perfil só (o dia inteiro): a Mobilibus dá um tempo programado por ponto, sem faixa horária.
      perfis: [{ faixa: [0, 1440], t: s.stops.map((p) => p.time) }],
      mobilibus: { projeto, rota: rota.rota, tracado: s.shape },
    },
    conferencia: {
      padrao: id,
      maiorDiferencaM: Math.round(maiorDiferencaM),
      maiorAfastamentoM: Math.round(maiorAfastamentoM),
    },
  }
}

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms))
const mediana = (v: number[]) => v.toSorted((a, b) => a - b)[Math.floor(v.length / 2)] ?? 0

async function pedir(caminho: string, corpo?: string): Promise<string> {
  for (let tentativa = 1; ; tentativa++) {
    const resposta = await fetch(ENDERECO + caminho, {
      method: corpo === undefined ? 'GET' : 'POST',
      headers: {
        'User-Agent': AGENTE,
        ...(corpo === undefined ? {} : { 'Content-Type': 'application/json;charset=utf-8' }),
      },
      body: corpo,
    })
    if (resposta.ok) return resposta.text()
    if (tentativa >= 3) throw new Error(`${caminho} respondeu ${resposta.status}`)
    await espera(5000 * tentativa)
  }
}

async function main() {
  const { values } = parseArgs({ options: { novo: { type: 'boolean' } } })
  const pontos = new Map<string, Ponto>()
  const linhas = new Map<string, Linha>()
  const padroes: Padrao[] = []
  const conferencias: ConferenciaDist[] = []
  const semDados: string[] = []

  for (const { chave, nome } of PROJETOS) {
    const pasta = join(CACHE, chave)
    mkdirSync(pasta, { recursive: true })
    const rotas = lerListaDeRotas(await pedir(`/web/bus2you/${chave}`))
    if (rotas.length < 100) throw new Error(`${chave}: só ${rotas.length} linhas na página; o formato mudou?`)
    console.log(`${nome} (${chave}): ${rotas.length} linhas`)

    for (const [n, rota] of rotas.entries()) {
      const arquivo = join(pasta, `${rota.rota}.json`)
      let texto: string
      if (!values.novo && existsSync(arquivo)) texto = readFileSync(arquivo, 'utf8')
      else {
        await espera(INTERVALO_MS)
        texto = await pedir('/web/get-route-info', rota.rota)
        writeFileSync(arquivo, texto)
        if (n % 50 === 0) console.log(`  ${n}/${rotas.length}`)
      }
      const sentidos = JSON.parse(texto) as SentidoMobilibus[]
      if (!Array.isArray(sentidos)) throw new Error(`${rota.rota}: resposta fora do formato`)
      let algum = false
      for (const s of sentidos) {
        const montado = montarPadrao(chave, rota, s)
        if (!montado) continue
        algum = true
        padroes.push(montado.padrao)
        conferencias.push(montado.conferencia)
        for (const p of s.stops) {
          const id = String(p.stopId)
          if (!pontos.has(id))
            pontos.set(id, {
              id,
              nome: p.stopName.trim(),
              lat: Math.round(p.lat * 1e5) / 1e5,
              lon: Math.round(p.lon * 1e5) / 1e5,
            })
        }
      }
      if (algum) linhas.set(rota.numero, { numero: rota.numero, nome: rota.nome, cor: '008888' })
      else semDados.push(`${rota.numero} (${rota.rota})`)
    }
  }

  const dados: DadosBH = {
    versao: `mobilibus-${new Date().toISOString().slice(0, 10)}`,
    geradoEm: new Date().toISOString(),
    pontos: [...pontos.values()],
    linhas: [...linhas.values()],
    padroes,
  }
  const json = JSON.stringify(dados)
  writeFileSync(SAIDA, json)

  const ordenadas = conferencias.toSorted((a, b) => b.maiorDiferencaM - a.maiorDiferencaM)
  console.log(`\n${SAIDA}`)
  console.log(`pontos: ${dados.pontos.length}  linhas: ${dados.linhas.length}  padrões: ${padroes.length}`)
  console.log(`tamanho: ${(Buffer.byteLength(json) / 1024 / 1024).toFixed(2)} MB`)
  console.log(`linhas sem sentido utilizável: ${semDados.length} ${semDados.join(' ')}`)
  console.log(
    `projeção x dist da Mobilibus: mediana da maior diferença por padrão ${mediana(conferencias.map((c) => c.maiorDiferencaM))} m; ` +
      `piores: ${ordenadas
        .slice(0, 5)
        .map((c) => `${c.padrao}=${c.maiorDiferencaM}`)
        .join(' ')}`,
  )
  console.log(
    `ponto mais longe do traçado: mediana ${mediana(conferencias.map((c) => c.maiorAfastamentoM))} m; ` +
      `acima de 100 m: ${conferencias.filter((c) => c.maiorAfastamentoM > 100).length} padrões`,
  )
}

if (import.meta.main) await main()
