# Manual do Uai, cadê o busão?

Consolidado em **22/12/2026**, na versão 3.0.0. O visual é o mesmo do Morar onde, uai?, do BH em Foco e do Vida em BH: preto, branco e cinza, com a cor vindo das fotos da cidade. Os valores ficam em [marca.json](marca.json). A identidade anterior, com o mascote, está no histórico do git (até a `v2.1.0`).

## Essência

Mostra quantos minutos faltam para o ônibus chegar ao ponto em Belo Horizonte, sem precisar pegar o celular. Um número, uma decisão: sair agora ou esperar.

## Nome e voz

- **Uai, cadê o busão?**, com vírgula, interrogação e minúsculas depois da vírgula. No meio da frase, o apelido **Busão**.
- Frase principal: **Saiba quando seu ônibus chega.**
- Textos simples, que qualquer pessoa entende. Títulos chamativos, sem precisar virar pergunta.
- No site, evitar "extensão" e nome de navegador, a não ser onde a pessoa precisa deles para instalar.
- No máximo um "uai" por tela: o nome já carrega o sotaque.
- Números em algarismos ("4 min").
- Não usar: caricatura de mineirês, promessa de horário exato, jargão (GPS, API, tempo real) nem urgência falsa.

## Ícone: subindo a ladeira

Um ônibus de lado subindo uma ladeira de BH, em uma cor só.

| Uso | Arquivo |
|---|---|
| Ao lado do nome, sobre claro | `icone.svg` |
| Ao lado do nome, sobre escuro | `icone-branco.svg` |
| Barra do navegador e loja (branco no quadrado preto) | `icones/icone-{16,24,32,48,128}.svg` |

Os tamanhos pequenos são desenhos próprios, com menos janelas: não reduza o de 128 px. O de 128 px tem 96 px de desenho e 16 px de margem, a regra da Chrome Web Store. Os PNGs usados no pacote ficam em `extensao/public/icon/`.

## Cores

| Papel | Claro | Escuro |
|---|---|---|
| Fundo | `#ffffff` | `#080808` |
| Cartão | `#e8e8e8` | `#141414` |
| Texto | `#111111` | `#ffffff` |
| Texto suave | `#454545` | `#c3c3c3` |
| Botão principal | `#111111` com texto branco | `#ffffff` com texto `#0b0b0b` |

**Âmbar `#ffb020`**, a cor do letreiro dos ônibus: só no selo dos minutos, no ícone e nos ônibus do mapa (com texto `#0b0b0b`) e no número da linha (sobre `#0b0b0b`). Em nenhum outro lugar.

O tema acompanha o computador da pessoa. No site também dá para escolher no menu.

## Letras

- **Source Serif 4** (`serifa.woff2`): nome, títulos e números grandes.
- **Inter** (`inter.woff2`): o resto.

As duas são livres (OFL), com a licença ao lado do arquivo em `extensao/public/fontes/` e `site/public/fontes/`.

## Fotos

Sempre de Belo Horizonte, com crédito no botão "i" da própria foto. Nas imagens de divulgação não cabe crédito, então ali só entram fotos de domínio público.

## Imagens de divulgação

Tudo sai de [`criativos/pecas.html`](criativos/pecas.html), com as telas de verdade:

```sh
node marca/criativos/gerar.mjs
```

Gera as imagens da loja (`criativos/chrome-web-store/`), as do LinkedIn (`criativos/linkedin/`), a de compartilhamento do site (`site/public/compartilhar.png`) e a do README (`docs/img/popup.png`).

## O que não fazer

- Usar âmbar fora do selo e do número da linha.
- Usar gradiente, sombra ou 3D no ícone.
- Usar marcas da PBH, da Sumob ou do MOVE, ou sugerir que o produto é oficial.
