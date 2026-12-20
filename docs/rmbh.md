# Linhas metropolitanas (DER-MG)

Desde 20/12/2026 a extensão também acompanha as linhas do sistema metropolitano da Grande BH: ônibus do DER-MG que ligam BH a Contagem, Betim, Nova Lima, Neves, Santa Luzia e às outras cidades, incluindo o MOVE Metropolitano.

## Fonte

Não existe GTFS aberto do sistema metropolitano: a Seinfra e o DER-MG não publicam, e o pedido pela Lei de Acesso à Informação de 2016 não rendeu GTFS. Os dados vêm da **página pública de horários da Mobilibus (Bus2)**, a mesma empresa que gera o GTFS e o tempo real da PBH:

- página: `https://editor.mobilibus.com/web/bus2you/1sb79`;
- a chave `1sb79` do projeto metropolitano está publicada num portal público de horários;
- não há Turnstile nem login, não há `robots.txt` restritivo e os termos da Bus2 não tratam de uso por terceiros;
- outros apps usam a mesma fonte.

**Não é dado aberto com licença publicada.** Se a página mudar ou bloquear o acesso, as linhas metropolitanas param, e as de BH seguem normais.

Outras chaves publicadas por prefeituras, que funcionam do mesmo jeito mas **ainda não entram**:

- Contagem `2x19t`;
- Betim `58mjg`;
- Lagoa Santa `1yrgn`.

O tempo real delas ainda não foi conferido com ônibus em circulação.

## Endpoints

| Para quê | Chamada | Uso |
| --- | --- | --- |
| lista de linhas | `GET /web/bus2you/{projeto}` (HTML, `<option value="{rota}">{número} - {nome}`) | gerador |
| paradas e traçado | `POST /web/get-route-info`, corpo = código da rota em texto puro | gerador: por sentido, `stops[]` (`stopId`, `stopName`, `lat`, `lon`, `dist` em km, `time` em s desde a saída), `tripId`, `tripName`, `dir`, `shape` (polyline) |
| tempo real | `POST /web/get-route-realtime-info`, corpo `{"project","route","stopId":0,"routeName"}` | extensão: `vehicles[]` com `id`, `lat`, `lon`, `pt`, `tid` e `dir` (rumo) |

`npm run rmbh -w dados` gera `extensao/public/dados/rmbh.json`:

- 1 chamada por linha, 1 por segundo; em 20/12/2026 foram ~40 min (a página responde em ~3 s);
- cache em `dados/.cache/mobilibus/`;
- resultado: 779 linhas, 1.441 padrões, 17.010 pontos, 6,6 MB.

## Diferenças para o feed da PBH e como foram tratadas

| Feed da PBH | Mobilibus | Tratamento |
| --- | --- | --- |
| um CSV com a cidade toda | uma chamada por linha | `feed-mobilibus.ts` chama só a linha escolhida |
| `DT` (metros andados na viagem) | só `lat`/`lon` | o DT é a **projeção da posição no traçado** (`rota.ts`), procurando à frente do DT anterior. O gerador mede a `dist` dos pontos com a mesma projeção, então ponto e ônibus usam a mesma régua |
| `HR` em horário de Brasília | `pt` em ms, com o relógio de Brasília escrito como UTC (3 h "no passado") | `epochDaHoraDeBrasilia` em `horario.ts` |
| `NL` + `SV` | `tid` (viagem-modelo) | `nl` do padrão = `tripId`; o SV sai do `sentido` do padrão |
| `VL` (velocidade) | não tem | sem "no terminal" pela velocidade |
| total de linhas (detecta resposta parcial) | não tem | `totalLinhas: null`: sem descarte de resposta parcial |

**Números que colidem com BH:** 23 linhas do projeto metropolitano têm o número de uma linha de BH, por exemplo a 101 de Neves e a 101 de BH. Ao juntar os dados, as metropolitanas ganham " RM" (`juntarDados`).

## Validação (20/12/2026, domingo à noite)

`privado/validar-rmbh.ts` (local) acompanhou duas amostras de 12 linhas metropolitanas com ônibus rodando, sorteadas e consultadas a cada 30 s. Ele comparou cada previsão com o instante em que o ônibus cruzou o ponto, interpolado entre leituras.

- **Coleta 1** (35 ciclos): 3160, 3948, 1100, 3843, 3200, 3832, 1381, 1950, 3840, 3845, 3185 e 3838.
- **Coleta 2** (40 ciclos, já com o rumo): 6451, 512H, 5455, 4126, 6001, 913-17, 1300, 1130, 415R, 4100, 5297 e 3344.

**Leitura do GPS:**

- cada ônibus manda posição nova a cada **38 s** (coleta 1) ou **60 s** (coleta 2): varia por consórcio;
- a leitura chega com **48 a 59 s** de idade (p50; p90 até 93 s). A conta já desconta essa idade.

**Projeção e `dist`:**

- a mediana do ponto mais longe do traçado por padrão é 25 m, e nenhum padrão passa de 100 m;
- a `dist` da Mobilibus vem quebrada em alguns padrões. Na 5375, por exemplo, 11 pontos seguidos vêm com 0. A projeção corrige isso: a diferença mediana para a `dist` deles é de 105 m.

**Três problemas achados e corrigidos:**

1. **Linhas de ida e volta pela mesma avenida.**
   - Muitos ônibus informam o `tid` da viagem completa, ida e volta (64 km na 3160), e na volta o traçado passa por cima da ida.
   - Com recuo aceito de 300 m, a projeção prendia o ônibus na ida e "andava para trás" com ele: 48 recuos de mais de 50 m em 346 leituras, e erro de **7,6 min** nas previsões a menos de 5 min.
   - Com recuo de 50 m (só ruído de GPS), a busca à frente acha o trecho da volta: **1 recuo em mais de 1.200 leituras**.
   - Quando a projeção troca de trecho, o DT salta quilômetros. `atualizarMemoria` não usa avanço acima de 100 km/h (`velocidadeMaximaMs`) como tempo de trecho, para não contaminar o D30.
2. **Primeira leitura no trecho errado.**
   - Sem histórico, a primeira leitura caía na ida mesmo com o ônibus na volta: 5 de 20 ônibus da coleta 2. Na 3832, isso mostrava "81 min" e, 40 s depois, "2 min".
   - O `dir` do tempo real é o **rumo** do ônibus. Conferido contra o movimento real de 19 ônibus: diferença de 0° a 46°.
   - A projeção agora só aceita trechos a até 90° do rumo: **0 de 20** na primeira leitura.
3. **Viagem completa x viagem só de ida.**
   - O ônibus pode informar a viagem completa ou a só de ida, e são padrões de sentidos diferentes.
   - Separando por sentido, o usuário que escolhe o ponto pelo padrão só de ida não veria os ônibus da viagem completa.
   - Como o código do ponto já é de um lado da rua, `linhasDoPonto` junta **todos os padrões metropolitanos da linha que passam no ponto** numa opção só.

**Erro da previsão** (com as correções):

| Horizonte | Coleta 1: programado (= D30) | Coleta 2: programado (= D30) | Ritmo do próprio ônibus (1 / 2) |
| --- | --- | --- | --- |
| 0–5 min | 1,24 min (viés +0,11; 762 previsões) | 1,16 min (viés +0,71; 541) | 1,27 / 0,92 min |
| 5–15 min | 3,18 min (viés +0,84; 632) | 2,78 min (viés +1,68; 420) | 3,48 / 2,67 min |

O que a tabela mostra:

- **O D30 rende igual ao programado.** As linhas metropolitanas têm intervalo longo, e quase nunca há outro ônibus do mesmo padrão que tenha passado pelo trecho nos últimos 30 min.
- **Viés positivo:** no domingo à noite, os ônibus andam mais rápido que o tempo programado da Mobilibus, que é um perfil só para o dia todo, provavelmente de dia útil.
- **O "ritmo do próprio ônibus"** (corrigir o programado pelo andamento dos últimos 10 min) melhora uma coleta e piora a outra. Ficou de fora até haver dados de dia útil.
- **Comparação com BH:** em BH o D30 dá 1,47 min em 5–15 min. Nas metropolitanas, a previsão é cerca de 2× menos precisa nesse horizonte.
- **Ponta a ponta** (`privado/ponta-a-ponta.ts`): com os dados gravados, escolher um ponto, a linha e rodar o ciclo da extensão (`passoDoCiclo`) dá a sequência de chegadas esperada nas linhas 3832 e 3160.

**Pontos unificados com os de BH:**

- A PBH e o sistema metropolitano cadastram a mesma parada com códigos diferentes: 1.558 pontos metropolitanos ficam a até 10 m de um ponto de BH (Rua Ivan Ferreira Alves, 250, por exemplo, está nas duas bases a 1 m).
- Sem tratar isso, a busca mostraria o ponto duas vezes, um com as linhas de BH e outro com as metropolitanas.
- O gerador (`unificarPontos`) troca o código pelo de BH quando a distância é de até 10 m. Pontos em lados opostos da rua ficam a 15 m ou mais. Restam 15.452 pontos próprios.
- **Simulação da tela** (`privado/tela.ts`): "Afonso Pena 1162" lista 29 linhas (6 de BH e 23 metropolitanas, como as de Nova Lima 3830–3837); "Amazonas 3155" lista 41; os pontos da Av. João César de Oliveira, em Contagem, listam de 39 a 45 metropolitanas.

**Comparação com a Mobilibus** (`privado/comparar.ts`, 16 pontos em 8 linhas, 10 ciclos de 40 s):

- A Mobilibus não publicou previsão "online" em nenhum desses pontos, só o horário programado, então não há segunda opinião ao vivo.
- A extensão listou o próximo ônibus em todos os 16 pontos, com contagem regressiva coerente (21 → 15 min e 15 → 10 min em 6 min).
- Algumas linhas andaram mais rápido que o programado (24 → 12 min), o mesmo viés de domingo à noite visto acima.

## Pendente: validar num dia útil, no pico

A validação de 20/12/2026 foi só de domingo à noite. Falta repetir num dia útil, de manhã (7h–9h) e no pico da tarde (17h–19h), como nas rodadas 1 e 2 de BH (`algoritmo-eta.md`). O que conferir:

1. **Comando:** `npx jiti privado/validar-rmbh.ts coletar 60` em cada faixa, depois `analisar`.
   - Conferir o erro em 0–5 e 5–15 min e o viés: no pico ele deve inverter, com o ônibus mais lento que o programado.
2. **Linhas de muito movimento:** se o D30 passa a valer (mais de um ônibus por trecho em 30 min), por exemplo MOVE Metropolitano 5xxx e as de Contagem e Neves para BH.
3. **Viés no pico:** se o perfil único da Mobilibus pede folga no pico, como a de BH.
4. **"Ritmo do próprio ônibus"** (corrigir o programado pelo andamento dos últimos 10 min): entra ou não.
5. **Primeira leitura com rumo** (`privado/primeira-leitura.ts`) e recuos com mais ônibus rodando.
6. **Tela:** instalar a versão da loja, escolher um ponto metropolitano (ex.: Av. Afonso Pena, 1162) e conferir o número no ícone contra o ônibus chegando.

## Limites e o que falta

- **Ônibus sem rumo:** se a leitura vier sem `dir`, a primeira leitura numa linha de ida e volta pela mesma avenida ainda pode cair no trecho errado. A leitura seguinte corrige.
- **Validação só de domingo à noite:** falta rodar `privado/validar-rmbh.ts` num dia útil, de manhã e no pico da tarde. É a mesma coleta das rodadas 1 e 2 de BH.
- **Perfil único:** o tempo programado é um perfil só, sem faixa horária. No pico de dia útil, o viés pode inverter.
- **Terminal:** sem velocidade no feed, um ônibus parado no terminal de saída aparece "a caminho", com o tempo programado a partir dali.
- **Tamanho:** o `rmbh.json` tem 6,6 MB, 2,5 MB deles de traçados. Simplificar a polyline (Douglas-Peucker de ~5 m) reduziria o arquivo, se o popup ficar lento.
- **Pontos repetidos:** um mesmo ponto físico pode aparecer duas vezes na busca, com o código da PBH e o do metropolitano. Os códigos são diferentes.
