// Divide os dados da extensão em arquivos pequenos para a página (site/public/dados, fora do git):
// - indice.json: os pontos e, em cada um, as linhas que passam (o que a busca precisa);
// - linhas/<numero>.json: tudo de uma linha, com o traçado, no formato DadosBH.
// Roda antes do dev e do build do site. Formatos: site/src/aovivo/dados.ts.
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import type { DadosBH } from '../../extensao/utils/tipos-dados.ts'
import type { DadosDaLinha, Indice } from '../../site/src/aovivo/dados.ts'
import { dividirDados } from './dividir.ts'

const RAIZ = resolve(import.meta.dirname, '../..')
const SAIDA = join(RAIZ, 'site/public/dados')
const ler = <T>(arquivo: string) => JSON.parse(readFileSync(join(RAIZ, arquivo), 'utf8')) as T

const { indice, linhas }: { indice: Indice; linhas: DadosDaLinha[] } = dividirDados(
  ler<DadosBH>('extensao/public/dados/bh.json'),
  ler<Record<string, string>>('extensao/public/dados/tracados.json'),
)
rmSync(SAIDA, { recursive: true, force: true })
mkdirSync(join(SAIDA, 'linhas'), { recursive: true })
writeFileSync(join(SAIDA, 'indice.json'), JSON.stringify(indice))
for (const l of linhas) {
  const numero = l.linhas[0]?.numero ?? ''
  if (!/^[\w-]+$/.test(numero)) throw new Error(`número de linha não serve de nome de arquivo: "${numero}"`)
  writeFileSync(join(SAIDA, 'linhas', `${numero}.json`), JSON.stringify(l))
}
console.log(`site/public/dados: ${indice.pontos.length} pontos, ${linhas.length} linhas`)
