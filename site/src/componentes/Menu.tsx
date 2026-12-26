import { useImperativeHandle, useRef, useState, type Ref } from 'react'

type Tela = 'links' | 'sobre' | 'privacidade'
type Tema = 'auto' | 'claro' | 'escuro'
export interface MenuAberto {
  abrir: (tela: Tela) => void
}

const TEMAS: { id: Tema; nome: string; desenho: string }[] = [
  { id: 'auto', nome: 'Tema automático', desenho: 'M3 5h18v11H3zM8 20h8M12 16v4' },
  {
    id: 'claro',
    nome: 'Tema claro',
    desenho:
      'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  },
  { id: 'escuro', nome: 'Tema escuro', desenho: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z' },
]

const LINKS = [
  { href: '#inicio', nome: 'Início' },
  { href: '#ver', nome: 'Ver meu ônibus' },
  { href: '#computador', nome: 'No computador' },
  { href: '#perguntas', nome: 'Perguntas' },
]

function temaSalvo(): Tema {
  try {
    const t = localStorage.getItem('tema')
    if (t === 'claro' || t === 'escuro') return t
  } catch {
    // sem armazenamento: fica no automático
  }
  return 'auto'
}

/** O script do index.html aplica o tema antes da primeira pintura e escuta este evento para reaplicar. */
function salvarTema(tema: Tema) {
  try {
    if (tema === 'auto') localStorage.removeItem('tema')
    else localStorage.setItem('tema', tema)
  } catch {
    // sem armazenamento: a escolha não fica guardada
  }
  dispatchEvent(new Event('tema'))
}

export function Menu({ ref }: { ref: Ref<MenuAberto> }) {
  const dialogo = useRef<HTMLDialogElement>(null)
  const [tela, setTela] = useState<Tela>('links')
  const [tema, setTema] = useState<Tema>('auto')
  const fechar = () => dialogo.current?.close()

  useImperativeHandle(ref, () => ({
    abrir: (nova) => {
      setTela(nova)
      setTema(temaSalvo())
      dialogo.current?.showModal()
      // No ✕, senão o anel de foco parece um segundo tema ativo.
      dialogo.current?.querySelector<HTMLElement>('.menu-x')?.focus()
    },
  }))

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- clique no fundo; o Esc já fecha o dialog
    <dialog
      ref={dialogo}
      className="menu"
      aria-label="Menu"
      onClick={(e) => {
        if (e.target === e.currentTarget) fechar()
      }}
    >
      <div className="menu-topo">
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- o desenho do seletor é o mesmo dos outros projetos */}
        <div className="tema" role="group" aria-label="Tema">
          {TEMAS.map((t) => (
            <button
              key={t.id}
              type="button"
              aria-label={t.nome}
              aria-pressed={tema === t.id}
              onClick={() => {
                salvarTema(t.id)
                setTema(t.id)
              }}
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <path d={t.desenho} />
              </svg>
            </button>
          ))}
        </div>
        <button type="button" className="menu-x" aria-label="Fechar menu" onClick={fechar}>
          ✕
        </button>
      </div>
      {tela === 'links' && (
        <>
          <nav className="menu-links">
            {LINKS.map((l) => (
              <a key={l.href} href={l.href} onClick={fechar}>
                {l.nome}
              </a>
            ))}
          </nav>
          <div className="menu-pe">
            <button type="button" onClick={() => setTela('sobre')}>
              Sobre
            </button>
            <button type="button" onClick={() => setTela('privacidade')}>
              Privacidade
            </button>
            <a href="https://bh.lab31.com.br/">Outros projetos de BH</a>
          </div>
        </>
      )}
      {tela === 'sobre' && (
        <div className="menu-texto">
          <h2>Sobre o Busão</h2>
          <p>
            O Busão em BH mostra no mapa onde o seu ônibus está, quantos minutos faltam e a que horas ele
            chega.
          </p>
          <p>É um projeto independente. Não é da Prefeitura, do DER-MG nem das empresas de ônibus.</p>
          <p>
            A posição dos ônibus, os pontos e as linhas de BH são da{' '}
            <a href="https://dados.pbh.gov.br/">Prefeitura de Belo Horizonte / SUMOB</a> (licença CC BY). As
            linhas metropolitanas vêm da página pública de horários da Mobilibus.
          </p>
          <p>
            O desenho das ruas é do <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, pelo{' '}
            <a href="https://openfreemap.org">OpenFreeMap</a>.
          </p>
        </div>
      )}
      {tela === 'privacidade' && (
        <div className="menu-texto">
          <h2>Privacidade</h2>
          <p>Seu ponto, sua linha e seus horários ficam guardados só no seu aparelho. Não há cadastro.</p>
          <p>
            No mapa desta página, nosso servidor recebe qual é a linha, mas não o seu ponto, e busca os ônibus
            na Prefeitura de Belo Horizonte ou, nas linhas metropolitanas, na Mobilibus. O desenho das ruas
            vem do OpenFreeMap.
          </p>
          <p>
            Na versão para o navegador, seu computador consulta direto a Prefeitura ou, nas linhas
            metropolitanas, a Mobilibus.
          </p>
          <p>Para apagar tudo, limpe os dados deste site no navegador ou remova o Busão dele.</p>
          <p>
            <a href="/privacidade">Ler a política completa</a>
          </p>
        </div>
      )}
    </dialog>
  )
}
