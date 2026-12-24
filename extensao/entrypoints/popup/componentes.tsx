import type { ReactNode } from 'react'
import { NOME_DO_PRODUTO } from '@/utils/produto'

/** O ícone do Busão: o ônibus subindo a ladeira. Mesmo desenho de marca/icone.svg. */
export function Icone({ tamanho }: { tamanho?: number }) {
  return (
    <svg
      viewBox="0 0 100 100"
      width={tamanho}
      height={tamanho}
      fill="currentColor"
      fillRule="evenodd"
      aria-hidden="true"
    >
      <path d="M2 96L98 63V96Z" />
      <g transform="rotate(-19 50 50)">
        <path d="M18 20H78Q88 20 90 30L93 46V60H85A12 12 0 0 0 61 60H39A12 12 0 0 0 15 60H8V30Q8 20 18 20ZM16 29V42H29V29ZM34 29V42H47V29ZM52 29V42H65V29ZM70 29V42H84L82 32Q81 29 78 29Z" />
        <path d="M18.5 61a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0ZM23.94 61a3.06 3.06 0 1 0 6.12 0a3.06 3.06 0 1 0-6.12 0ZM64.5 61a8.5 8.5 0 1 0 17 0a8.5 8.5 0 1 0-17 0ZM69.94 61a3.06 3.06 0 1 0 6.12 0a3.06 3.06 0 1 0-6.12 0Z" />
      </g>
    </svg>
  )
}

/** Nome do produto no alto de todas as telas, com o botão de trocar ponto ou linha na principal. */
export function Topo({ aoTrocar, titulo: Titulo = 'h1' }: { aoTrocar?: () => void; titulo?: 'h1' | 'div' }) {
  return (
    <div className="pop-topo">
      <Icone tamanho={26} />
      <Titulo>{NOME_DO_PRODUTO}</Titulo>
      {aoTrocar && (
        <button
          type="button"
          className="redondo"
          onClick={aoTrocar}
          aria-label="Trocar ponto ou linha"
          title="Trocar ponto ou linha"
        >
          <svg
            width="19"
            height="19"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M4 8h15M15 4l4 4l-4 4M20 16H5M9 12l-4 4l4 4" />
          </svg>
        </button>
      )}
    </div>
  )
}

/** Crédito da foto: ⓘ no canto, com o texto ao passar o mouse, focar ou tocar. */
export function Credito({ children }: { children: ReactNode }) {
  return (
    <div className="attr">
      <button type="button" className="info" aria-label="Crédito da foto">
        <svg viewBox="0 0 18 18" width="18" height="18" fill="none" aria-hidden="true">
          <circle cx="9" cy="9" r="7.75" stroke="currentColor" strokeWidth="1.35" />
          <circle cx="9" cy="5.65" r="1" fill="currentColor" />
          <path d="M9 8.4v4.15" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
        </svg>
      </button>
      <span>{children}</span>
    </div>
  )
}

/** Número da linha como no letreiro do ônibus: preto com âmbar. */
export function Letreiro({ numero }: { numero: string }) {
  return <b className="pop-letreiro">{numero}</b>
}
