// Pontos e linhas reais de BH, só uma amostra para a demonstração (conferidos no bh.json).
import type { DadosBH } from '@/utils/tipos-dados'

const PONTOS: [endereco: string, linhas: [numero: string, nome: string, destino: string][]][] = [
  [
    'Avenida Amazonas 1518',
    [
      ['8203', 'Renascença/Buritis', 'Buritis'],
      ['8205', 'Maria Goretti/Nova Granada', 'Nova Granada'],
      ['9201', 'Baleia/Nova Granada', 'Nova Granada'],
      ['9202', 'Pompéia/Jardim América', 'Pompéia'],
      ['9204', 'Santa Efigênia/Estoril', 'Estoril'],
    ],
  ],
  [
    'Avenida Afonso Pena 1162',
    [
      ['2102', 'Gameleira/Serra', 'Serra'],
      ['4103', 'Aparecida/Parque das Mangabeiras', 'Mangabeiras'],
      ['4107', 'Alto Caiçara/Serra', 'Serra'],
    ],
  ],
  [
    'Avenida Cristóvão Colombo 135',
    [
      ['2101', 'Grajaú/Sion', 'Sion'],
      ['2103', 'Prado/Anchieta', 'Anchieta'],
      ['2152', 'Salgado Filho/Cruzeiro', 'Cruzeiro'],
    ],
  ],
  [
    'Rua da Bahia 1582',
    [
      ['5102', 'UFMG/Santo Antônio', 'Santo Antônio'],
      ['8102', 'União/Carmo Sion', 'União'],
      ['9103', 'Santa Tereza/Santo Antônio', 'Santa Tereza'],
      ['9105', 'Nova Vista/Sion', 'Sion'],
    ],
  ],
]

const linhas = PONTOS.flatMap(([endereco, lista]) =>
  lista.map(([numero, nome, destino]) => ({ endereco, numero, nome, destino })),
)

export const PONTO_INICIAL = 'Avenida Amazonas 1518'

export const DADOS: DadosBH = {
  versao: 'amostra',
  geradoEm: '',
  pontos: PONTOS.map(([nome]) => ({ id: nome, nome, lat: 0, lon: 0 })),
  linhas: linhas.map(({ numero, nome }) => ({ numero, nome, cor: '' })),
  padroes: linhas.map(({ endereco, numero, destino }) => ({
    id: numero,
    linha: numero,
    sublinha: numero,
    nl: [],
    sentido: 0,
    destino,
    fator: 1,
    pontos: [endereco, 'fim'],
    dist: [0, 1],
    perfis: [],
  })),
}
