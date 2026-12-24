import { useRef } from 'react'
import { Credito, Icone } from '@/entrypoints/popup/componentes'
import { Rastreador } from './aovivo/Rastreador'
import { SeloDaBarra } from './componentes/Demonstracao'
import { Janelinha } from './componentes/Janelinha'
import { Menu, type MenuAberto } from './componentes/Menu'

const LOJA = 'https://chromewebstore.google.com/detail/pogejglcemhnapdohibimdbdihnfkmga'

const PERGUNTAS: { pergunta: string; resposta: string; soPc?: boolean }[] = [
  {
    pergunta: 'Por que meu ônibus não aparece?',
    resposta:
      'Ele pode não ter saído ainda, já ter passado pelo seu ponto ou estar sem informar a posição. O mapa atualiza sozinho.',
  },
  {
    pergunta: 'Posso confiar no horário?',
    resposta:
      'É uma previsão, feita com a posição do ônibus e o tempo que ele costuma levar. O trânsito pode mudar a conta, então chegue um pouco antes.',
  },
  {
    pergunta: 'Tem ônibus metropolitano?',
    resposta:
      'Sim, as que ligam BH às cidades vizinhas, como Contagem, Betim e Nova Lima. As linhas que rodam só dentro dessas cidades ainda não.',
  },
  {
    pergunta: 'Preciso pagar ou instalar?',
    resposta: 'Não. É de graça, sem anúncio e sem cadastro, e funciona aqui mesmo na página.',
  },
  {
    pergunta: 'Adicionei ao navegador. Cadê o ícone?',
    resposta: 'Clique na peça de quebra-cabeça, no alto da tela, e depois no alfinete ao lado do Busão.',
    soPc: true,
  },
  {
    pergunta: 'O Busão é da Prefeitura?',
    resposta:
      'Não. É um projeto independente, que usa dados públicos da Prefeitura de BH e, nas linhas metropolitanas, da Mobilibus.',
  },
]

export function App() {
  const menu = useRef<MenuAberto>(null)
  return (
    <>
      <a href="#conteudo" className="pular">
        Pular para o conteúdo
      </a>
      <p className="notice">Ônibus de Belo Horizonte e da Grande BH</p>
      <div className="frame" id="inicio">
        <header>
          <a className="brand" href="#inicio" aria-label="Busão em BH · início">
            <Icone />
            Busão em BH
          </a>
          <button type="button" className="blue" onClick={() => menu.current?.abrir('links')}>
            Menu
          </button>
        </header>
        <main id="conteudo">
          <section className="projeto">
            <picture>
              <source media="(max-width: 720px)" srcSet="/fotos/move-celular.webp" />
              <img src="/fotos/move.webp" alt="Ônibus do MOVE em uma estação" />
            </picture>
            <div>
              <h1>Saiba quando seu ônibus chega</h1>
              <p>Escolha seu ponto e sua linha. Veja no mapa onde o ônibus está e quantos minutos faltam.</p>
              <div className="acoes">
                <a className="abrir" href="#ver">
                  <Icone tamanho={32} />
                  Ver meu ônibus
                </a>
                <a className="abrir segunda" href="#computador">
                  Adicionar ao navegador
                </a>
              </div>
            </div>
            <a className="na-tela" href="#computador">
              <span className="barra" aria-hidden="true">
                <i />
                <SeloDaBarra texto="6" />
              </span>
              <strong>No alto da sua tela</strong>
              <span>
                Veja os minutos enquanto usa o computador. <u>Ver como fica</u>
              </span>
            </a>
            <Credito>
              Ônibus do MOVE · Foto de{' '}
              <a href="https://commons.wikimedia.org/wiki/File:Move_Articulado_BHTRANS.jpg">
                Felipe Fernandes Ladislau
              </a>
              . Recorte e redimensionamento sob{' '}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br">CC BY-SA 4.0</a>.
            </Credito>
          </section>

          <section className="bloco" id="ver">
            <h2 className="titulo">Olha ele vindo</h2>
            <p className="lead">Escolha o ponto e acompanhe o ônibus até ele chegar.</p>
            <Rastreador />
            <p className="sob">A chegada é uma estimativa. Trânsito e semáforo podem mudar a conta.</p>
          </section>

          <section className="bloco" id="computador">
            <div className="pc">
              <div className="pc-texto">
                <h2>Passa o dia no computador?</h2>
                <p>Deixe o Busão no alto da tela. Ele conta os minutos enquanto você faz outra coisa.</p>
                <a className="abrir" href={LOJA} target="_blank" rel="noopener noreferrer">
                  <Icone tamanho={32} />
                  Adicionar ao navegador
                </a>
                {/* Tirar a segunda frase quando a 3.3.0, com o nome novo, estiver na loja. */}
                <small className="so-pc">
                  De graça, para Google Chrome e Microsoft Edge. Na loja, ainda se chama "Uai, cadê o busão?".
                </small>
                <small className="so-cel">Para adicionar, abra esta página no computador.</small>
              </div>
              <Janelinha />
            </div>
          </section>

          <section className="bloco" id="perguntas">
            <h2 className="titulo">Perguntas frequentes</h2>
            <div className="pergs">
              {PERGUNTAS.map((p, i) => (
                <details key={p.pergunta} open={i === 0} className={p.soPc ? 'so-pc' : undefined}>
                  <summary>{p.pergunta}</summary>
                  <p>{p.resposta}</p>
                </details>
              ))}
            </div>
          </section>
        </main>
      </div>

      <footer className="rodape">
        <div className="rodape-linha">
          <p className="rodape-selo">
            <span className="selo">
              <Icone />
            </span>
            Projeto independente, com dados públicos
          </p>
          <nav className="rodape-links" aria-label="Rodapé">
            <button type="button" onClick={() => menu.current?.abrir('sobre')}>
              Sobre
            </button>
            <button type="button" onClick={() => menu.current?.abrir('privacidade')}>
              Privacidade
            </button>
            <a href="mailto:contato@lab31.com.br?subject=Bus%C3%A3o%20em%20BH">Contato</a>
          </nav>
          <a className="rodape-feito" href="https://bh.lab31.com.br/">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <path d="M1 16Q6 0 12 16Q17 4 23 16M1 20Q6 4 12 20Q17 8 23 20" />
            </svg>
            Parte do Vida em BH
          </a>
        </div>
      </footer>
      <Menu ref={menu} />
    </>
  )
}
