import { useRef } from 'react'
import { Credito, Icone } from '@/entrypoints/popup/componentes'
import { Rastreador } from './aovivo/Rastreador'
import { SeloDaBarra } from './componentes/Demonstracao'
import { Janelinha } from './componentes/Janelinha'
import { Menu, type MenuAberto } from './componentes/Menu'

const LOJA = 'https://chromewebstore.google.com/detail/pogejglcemhnapdohibimdbdihnfkmga'

const FATOS = [
  { titulo: 'Só o seu ônibus', texto: 'O mapa mostra a sua linha. Sem notícia e sem propaganda.' },
  { titulo: 'Posição de cada ônibus', texto: 'A conta é refeita a cada 30 segundos.' },
  { titulo: 'Direto no celular', texto: 'Abra a página e pronto. Não precisa instalar nada.' },
  { titulo: 'Sem cadastro', texto: 'Seu ponto e sua linha ficam no seu aparelho.' },
]

const PERGUNTAS = [
  {
    pergunta: 'Preciso instalar alguma coisa?',
    resposta:
      'Não. O mapa funciona aqui na página, no celular e no computador. Adicionar ao navegador é só para quem quer ver os minutos no alto da tela do computador.',
  },
  {
    pergunta: 'Adicionei e o ícone não aparece. E agora?',
    resposta: 'Clique na peça de quebra-cabeça, no alto da tela, e depois no alfinete ao lado do Busão.',
  },
  { pergunta: 'É de graça?', resposta: 'É. Sem plano pago, sem anúncio e sem cadastro.' },
  {
    pergunta: 'O horário é garantido?',
    resposta:
      'Não. É uma estimativa, feita com a distância do ônibus até o seu ponto e com o tempo que ele costuma levar. Trânsito e semáforo podem mudar a conta.',
  },
  {
    pergunta: 'Funciona fora de BH?',
    resposta:
      'O mapa desta página tem as linhas de Belo Horizonte. A versão para o navegador do computador tem também as metropolitanas, que ligam BH a Contagem, Betim, Nova Lima, Neves e outras cidades da Grande BH.',
  },
  {
    pergunta: 'De onde vêm as informações?',
    resposta:
      'A posição dos ônibus é da Prefeitura de Belo Horizonte. Nas linhas metropolitanas, da página pública de horários da Mobilibus. O desenho das ruas é do OpenStreetMap, feito por voluntários.',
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

          <section className="bloco duo">
            <div className="projeto">
              <picture>
                <img src="/fotos/estacao.webp" alt="Praça da Estação" loading="lazy" />
              </picture>
              <div>
                <h2>Um número. Uma decisão.</h2>
                <p>Quantos minutos faltam e a que horas ele chega.</p>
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
