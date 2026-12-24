// O que a página lembra da pessoa, só no navegador dela.
import { CAMINHADA_PADRAO_MIN } from '@/utils/regras'

export interface Escolha {
  pontoId: string
  /** número da linha e sentido; null = ainda não escolheu a linha */
  linha: { numero: string; sentido: 0 | 1 } | null
  caminhadaMin: number
}

const CHAVE = 'busao'

export function lerEscolha(texto: string | null): Escolha | null {
  try {
    const e = JSON.parse(texto ?? 'null') as Partial<Escolha> | null
    if (typeof e?.pontoId !== 'string') return null
    const l = e.linha
    const min = Number(e.caminhadaMin)
    return {
      pontoId: e.pontoId,
      linha:
        typeof l?.numero === 'string' && /^[\w-]+$/.test(l.numero) && (l.sentido === 0 || l.sentido === 1)
          ? { numero: l.numero, sentido: l.sentido }
          : null,
      caminhadaMin: Number.isInteger(min) && min >= 0 && min <= 60 ? min : CAMINHADA_PADRAO_MIN,
    }
  } catch {
    return null
  }
}

export function escolhaSalva(): Escolha | null {
  try {
    return lerEscolha(localStorage.getItem(CHAVE))
  } catch {
    return null
  }
}

export function salvarEscolha(escolha: Escolha | null) {
  try {
    if (escolha) localStorage.setItem(CHAVE, JSON.stringify(escolha))
    else localStorage.removeItem(CHAVE)
  } catch {
    // sem armazenamento: a escolha vale até fechar a página
  }
}
