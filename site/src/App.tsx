import { useRef } from 'react'
import { Credito, Icone } from '@/entrypoints/popup/componentes'
import { Demonstracao, SeloDaBarra } from './componentes/Demonstracao'
import { Menu, type MenuAberto } from './componentes/Menu'

const LOJA = 'https://chromewebstore.google.com/detail/pogejglcemhnapdohibimdbdihnfkmga'

const FATOS = [
  { titulo: 'Sem distração', texto: 'Sem mapa, sem notícia e sem propaganda.' },
  {
    titulo: 'Posição de cada ônibus',
    texto: 'A conta é refeita a cada 30 segundos.',
  },
  { titulo: 'Sem cadastro', texto: 'Seu ponto e sua linha ficam no seu computador.' },
  { titulo: 'BH e Grande BH', texto: 'Linhas da capital e as que ligam BH às cidades vizinhas.' },
]

const PERGUNTAS = [
  { pergunta: 'É de graça?', resposta: 'É. Sem plano pago, sem anúncio e sem cadastro.' },
  {
    pergunta: 'Funciona fora de BH?',
    resposta:
      'Funciona nas linhas de Belo Horizonte e nas metropolitanas, que ligam BH a Contagem, Betim, Nova Lima, Neves e outras cidades da Grande BH. As linhas que rodam só dentro das outras cidades ainda não entram.',
  },
  {
    pergunta: 'O horário é garantido?',
    resposta:
      'Não. É uma estimativa, feita com a distância do ônibus até o seu ponto e com o tempo que ele costuma levar. Trânsito e semáforo podem mudar a conta.',
  },
  {
    pergunta: 'De onde vêm as informações?',
    resposta:
      'Da Prefeitura de Belo Horizonte, que publica a posição dos ônibus. Nas linhas metropolitanas, da página pública de horários da Mobilibus.',
  },
  {
    pergunta: 'Funciona no celular?',
    resposta: 'Não. Ele foi feito para quem passa o dia no computador.',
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
          <a className="brand" href="#inicio" aria-label="Uai, cadê o busão? · início">
            <Icone />
            Uai, cadê o busão?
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
              <p>
                Escolha seu ponto e sua linha. Os minutos que faltam aparecem no alto da tela do seu
                computador.
              </p>
              <a className="abrir" href="#instalar">
                <Icone tamanho={32} />
                Instalar de graça
              </a>
            </div>
            <Credito>
              Ônibus do MOVE · Foto de{' '}
              <a href="https://commons.wikimedia.org/wiki/File:Move_Articulado_BHTRANS.jpg">
                Felipe Fernandes Ladislau
              </a>
              . Recorte e redimensionamento sob{' '}
              <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.pt-br">CC BY-SA 4.0</a>.
            </Credito>
          </section>

          <section className="bloco" id="como">
            <h2 className="titulo">Você escolhe uma vez. Depois é só olhar.</h2>
            <p className="lead">
              Continue no que estava fazendo. O ícone conta os minutos e diz a hora de sair.
            </p>
            <Demonstracao />
          </section>

          <section className="bloco duo">
            <div className="projeto">
              <picture>
                <img src="/fotos/estacao.webp" alt="Praça da Estação" loading="lazy" />
              </picture>
              <div>
                <h2>Um número. Uma decisão.</h2>
                <p>Quantos minutos faltam e se já é hora de sair.</p>
              </div>
              <Credito>
                Praça da Estação · Foto de Pedro Vilela / Ministério do Turismo. Domínio público.
              </Credito>
            </div>
            <ul className="fatos">
              {FATOS.map((f) => (
                <li key={f.titulo}>
                  <h3>{f.titulo}</h3>
                  <p>{f.texto}</p>
                </li>
              ))}
            </ul>
          </section>

          <section className="bloco" id="instalar">
            <h2 className="titulo">Pronto para usar em quatro passos</h2>
            <p className="lead">É de graça e não pede cadastro.</p>
            <ol className="inst">
              <li>
                <div aria-hidden="true">
                  <span className="falso">Instalar</span>
                </div>
                <h3>Abra a página de instalação</h3>
                <p>Use o botão logo abaixo, no computador.</p>
              </li>
              <li>
                <div aria-hidden="true">
                  <span className="falso">Usar no Chrome</span>
                </div>
                <h3>Clique em “Usar no Chrome”</h3>
                <p>Depois confirme em “Adicionar extensão”.</p>
              </li>
              <li>
                <div aria-hidden="true">
                  <span className="falso">
                    <Icone tamanho={22} />
                    Busão
                    <svg
                      width="17"
                      height="17"
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    >
                      <path d="M8 3h8l-1 7 3 4H6l3-4zM12 14v7" />
                    </svg>
                  </span>
                </div>
                <h3>Deixe o ícone à vista</h3>
                <p>Clique na peça de quebra-cabeça, no alto da tela, e no alfinete do Busão.</p>
              </li>
              <li>
                <div aria-hidden="true">
                  <SeloDaBarra texto="4" grande />
                </div>
                <h3>Escolha ponto e linha</h3>
                <p>Clique no ícone e faça sua escolha. Os minutos começam a contar.</p>
              </li>
            </ol>
            <div className="centro">
              <a className="abrir" href={LOJA} target="_blank" rel="noopener noreferrer">
                <Icone tamanho={32} />
                Instalar de graça
              </a>
              <p>
                Funciona no Google Chrome e no Microsoft Edge, no computador.
                <br />
                No Edge, aceite quando ele perguntar se pode usar outras lojas.
              </p>
            </div>
          </section>

          <section className="bloco" id="perguntas">
            <h2 className="titulo">Perguntas frequentes</h2>
            <div className="pergs">
              {PERGUNTAS.map((p, i) => (
                <details key={p.pergunta} open={i === 0}>
                  <summary>{p.pergunta}</summary>
                  <p>{p.resposta}</p>
                </details>
              ))}
            </div>
          </section>

          <section className="projeto final">
            <picture>
              <source media="(max-width: 720px)" srcSet="/fotos/vista-noturna-celular.webp" />
              <img src="/fotos/vista-noturna.webp" alt="Belo Horizonte ao anoitecer" loading="lazy" />
            </picture>
            <div>
              <h2>Sai agora que dá tempo</h2>
              <p>Escolha seu ponto e deixe o ícone contar os minutos por você.</p>
              <a className="abrir" href="#instalar">
                <Icone tamanho={32} />
                Instalar de graça
              </a>
            </div>
            <Credito>
              Belo Horizonte ao anoitecer · Foto de Pedro Vilela / Ministério do Turismo. Domínio público.
            </Credito>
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
          </nav>
          <a className="rodape-feito" href="https://vida-em-bh.pages.dev/">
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
