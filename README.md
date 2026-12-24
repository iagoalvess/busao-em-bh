# Uai, cadê o busão?

Extensão do Chrome (e do Edge) para quem pega ônibus em Belo Horizonte ou nas linhas metropolitanas da Grande BH e passa o dia no computador. Você escolhe o seu ponto e a sua linha, e o ícone na barra mostra quantos minutos faltam para o ônibus chegar. O popup mostra o ônibus vindo no mapa e a hora de sair, levando em conta quanto tempo você leva a pé até o ponto. Não tem cadastro nem coleta de dados: a extensão lê direto os dados abertos da Prefeitura e, nas linhas metropolitanas (DER-MG), a página pública de horários da Mobilibus.

Na página, [cadeobusao.pages.dev](https://cadeobusao.pages.dev), dá para ver os ônibus de BH no mapa sem instalar nada, no celular e no computador.

![Popup com a linha 9202 na Avenida Amazonas 1518, sentido Pompéia: 8 min, depois 16 e 27 min, "Pode esperar mais um pouco.", "Saia a pé às 15:49" e "Ônibus chega às 15:54"](docs/img/popup.png)

## Como instalar

Pela **[Chrome Web Store](https://chromewebstore.google.com/detail/pogejglcemhnapdohibimdbdihnfkmga)**:

1. Abra a página da extensão e clique em **Usar no Chrome** (no Edge, permita extensões de outras lojas quando ele perguntar).
2. Confirme em **Adicionar extensão**.
3. Fixe o ícone: clique na peça de quebra-cabeça ao lado da barra de endereço e no alfinete do Busão.
4. Abra o popup, busque o ponto pelo endereço (ex.: "Av. Amazonas 1518"), escolha a linha e diga quantos minutos você leva até o ponto.

As atualizações chegam sozinhas pela loja.

**Sem a loja**, pelo arquivo: baixe o `.zip` da [última versão](https://github.com/iagoalvess/cade-o-busao/releases/latest), descompacte, abra `chrome://extensions`, ative o **Modo do desenvolvedor** e clique em **Carregar sem compactação** escolhendo a pasta. Computadores de empresa às vezes bloqueiam o modo do desenvolvedor.

## Como funciona

- **Quando consulta:** abrir o popup liga o acompanhamento por 30 minutos. Se você informar um horário habitual (ex.: 18:00), ele também liga sozinho, de 30 min antes até 1 h depois. Fora disso, a extensão não consulta nada.
- **O que consulta:** enquanto acompanha, a cada 30 segundos, o feed de posição dos ônibus da PBH (`temporeal.pbh.gov.br`), que traz a linha, o sentido e quantos metros cada ônibus já andou na viagem. Nas linhas metropolitanas, a posição vem da página pública da Mobilibus (`editor.mobilibus.com`), uma chamada por linha, com latitude e longitude; a extensão projeta a posição no traçado da linha para saber quantos metros o ônibus já andou ([`docs/rmbh.md`](docs/rmbh.md)).
- **A conta:** para cada ônibus que ainda não passou pelo seu ponto, a extensão calcula a distância que falta pela rota (com as distâncias do GTFS) e converte em tempo pela tabela de horários daquele trecho e daquela faixa do dia. Esse tempo é corrigido pelo atraso recente do próprio ônibus, medido entre leituras seguidas. Sem tabela para o trecho, usa 15 km/h.
- **O que mostra:** o ícone ganha um selo âmbar com os minutos do próximo ônibus (`já` quando falta menos de 1 min); o popup mostra o próximo ("Agora" quando já está chegando), os 2 seguintes e a hora de sair. Não há notificação do Chrome: quando o primeiro ônibus que dá para pegar fica a até a sua caminhada mais 2 min, o popup avisa que é hora de sair.
- **Quando não dá:** sem leitura recente ou com o feed fora do ar, o selo mostra `?` e o popup explica; se nenhum ônibus vem antes do seu ponto, aparece "nenhum a caminho".

### Na página

A Prefeitura não deixa outro site ler o feed pelo navegador (falta o CORS). Por isso a página usa uma função pequena no Cloudflare, [`functions/api/onibus.js`](functions/api/onibus.js): ela busca o arquivo, guarda por 20 segundos e devolve só os ônibus da linha pedida. A conta dos minutos é a mesma da extensão e roda no navegador. O mapa usa MapLibre com as ruas do OpenFreeMap. As linhas metropolitanas ficam só na extensão.

A previsão é uma estimativa a partir da posição que os ônibus informam, não um horário garantido. A validação dos dados (o que é cada campo do feed, a calibração da distância e os limites) está em [`docs/fase-0.md`](docs/fase-0.md). Algoritmo final: ver [`docs/algoritmo-eta.md`](docs/algoritmo-eta.md).

## Privacidade

- Não há conta. A configuração (ponto, linha, caminhada e horário) fica salva só no seu navegador.
- **Na página:** a nossa função recebe o código da linha, nunca o ponto. As ruas do mapa vêm do OpenFreeMap, que recebe o IP e a área vista.
- **Na extensão:** as chamadas de rede são para o feed público da PBH, para as ruas do mapa (OpenFreeMap, só com o popup aberto) e, nas linhas metropolitanas, para a página pública da Mobilibus (com o código da linha), e só enquanto o acompanhamento está ligado.
- Permissões: `storage`, `alarms` e acesso apenas a `https://temporeal.pbh.gov.br/*` e `https://editor.mobilibus.com/*`. A extensão não lê abas, histórico nem outros sites.
- Política de privacidade completa: [cadeobusao.pages.dev/privacidade](https://cadeobusao.pages.dev/privacidade).

## Estrutura do repositório

```
extensao/   a extensão (WXT, React, TypeScript, Manifest V3)
  entrypoints/   service worker (background.ts) e popup
  utils/         leitura do feed, conta do tempo, regras do ícone e do popup e armazenamento
  mapa/          o mapa com os ônibus, usado no popup e na página
  public/        ícones, fontes e dados: bh.json, rmbh.json e tracados.json (o desenho das linhas)
dados/      scripts que transformam o GTFS da PBH (bh.json) e as linhas metropolitanas da Mobilibus (rmbh.json) nos JSON da extensão
functions/  a função do Cloudflare que entrega à página os ônibus de uma linha
site/       página com o mapa ao vivo (Vite, React), no Cloudflare Pages
marca/      identidade visual: manual, cores, ícones e imagens de divulgação
docs/       validação dos dados, decisões e imagens do README
```

## Como desenvolver

Requer Node 22.18 ou mais novo.

```sh
npm install                 # instala os três pacotes (npm workspaces)
npm run dev -w extensao     # extensão em modo de desenvolvimento
npm run dev -w site         # página, com a função rodando junto
npm run gerar -w dados      # gera extensao/public/dados/bh.json a partir do GTFS
npm run rmbh -w dados       # gera extensao/public/dados/rmbh.json (linhas metropolitanas, ~40 min, com cache)

npm run lint                # oxlint
npm run format              # Prettier (format:check só confere)
npm run typecheck           # tsc --noEmit em cada pacote
npm run test                # Vitest
npm run build               # extensão em extensao/.output/chrome-mv3 e site em site/dist
```

Para testar a build no navegador: `chrome://extensions` → Modo do desenvolvedor → **Carregar sem compactação** → `extensao/.output/chrome-mv3`.

## Dados e licenças

- **Código:** [MIT](LICENSE). Pode usar, copiar e adaptar, mantendo o aviso de autoria.
- **Dados:** Prefeitura de Belo Horizonte / SUMOB, Portal de Dados Abertos ([dados.pbh.gov.br](https://dados.pbh.gov.br)), conjuntos "GTFS" e "Tempo Real Ônibus - Coordenada atualizada", licença [Creative Commons Atribuição (CC-BY)](http://www.opendefinition.org/licenses/cc-by).
- **Linhas metropolitanas:** página pública de horários da Mobilibus (Bus2) para o sistema metropolitano do DER-MG. Não é dado aberto com licença publicada; o levantamento está em [`docs/rmbh.md`](docs/rmbh.md).
- **Mapa:** ruas do [OpenFreeMap](https://openfreemap.org), © [OpenMapTiles](https://www.openmaptiles.org/), dados do [OpenStreetMap](https://www.openstreetmap.org/copyright) (ODbL).
- **Fontes:** Inter e Source Serif 4, sob a SIL Open Font License 1.1 (licenças em [`site/public/fontes/`](site/public/fontes/)).
- **Fotos:** Pedro Vilela / Ministério do Turismo (domínio público) e Felipe Fernandes Ladislau ([ônibus do MOVE](https://commons.wikimedia.org/wiki/File:Move_Articulado_BHTRANS.jpg), CC BY-SA 4.0).
- **Ícones e marca:** feitos para este projeto, em [`marca/`](marca/manual.md).

## Aviso

Este não é um aplicativo oficial da Prefeitura de Belo Horizonte, da SUMOB, da BHTrans, do DER-MG ou da Mobilibus, e não tem vínculo com eles. Ele só usa os dados abertos que a Prefeitura publica e a página pública de horários da Mobilibus.
