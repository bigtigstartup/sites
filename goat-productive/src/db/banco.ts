import Dexie, { type EntityTable } from 'dexie'
import { atualizarFormatoRoteiro } from '../lib/roteiroMigracao'

/*
  BANCO DE DADOS LOCAL
  ---------------------
  Por enquanto (sem servidor), tudo fica salvo no IndexedDB do navegador:
  um banco que vive DENTRO do seu navegador, no seu aparelho.

  Importante:
  - Celular e PC têm bancos separados (não sincronizam sozinhos).
    Use Configurações → Exportar/Importar backup para levar os dados.
  - Limpar os dados do navegador apaga tudo. Faça backup de vez em quando.

  Cada etapa nova acrescenta tabelas aqui, numa nova "versão".
  O Dexie atualiza o banco sozinho, sem perder o que já existe.
*/

/** Configurações gerais, guardadas como pares chave → valor. */
export interface Config {
  chave: string
  valor: unknown
}

/**
 * Categoria de horas (Estudo, Trabalho, YouTube…).
 * metas[0..6] = minutos de meta em cada dia da semana (0 = domingo, 6 = sábado).
 */
export interface Categoria {
  id?: number
  nome: string
  cor: string
  metas: number[]
  ordem: number
  arquivada: boolean
}

/**
 * Um bloco de tempo registrado.
 * - Cronômetro: começa com fim = null (rodando) e ganha "fim" ao pausar.
 *   Como guardamos a HORA de início, ele continua contando com o app fechado.
 * - Lançamento rápido/manual: já nasce com início e fim.
 * Horários em milissegundos (Date.now()).
 */
export interface Sessao {
  id?: number
  categoriaId: number
  inicio: number
  fim: number | null
  origem: 'cronometro' | 'rapido' | 'manual'
}

/**
 * Foto das metas diárias a partir de um dia ("desde", formato AAAA-MM-DD).
 * Serve para o foguinho julgar cada dia passado com as metas que valiam
 * NAQUELE dia. Assim, mudar a meta hoje não "quebra" a sequência antiga.
 */
export interface HistoricoMetas {
  desde: string
  metas: Record<number, number[]>
}

/**
 * Meta SÓ de um dia específico (ex.: hoje quero 3h de Estudo em vez de 2h).
 * metas = { categoriaId: minutos }. Categorias fora daqui usam a meta normal.
 */
export interface MetaDoDia {
  dia: string
  metas: Record<number, number>
}

// ---------- METAS ----------

export type CategoriaMeta = 'estudo' | 'dinheiro' | 'youtube' | 'pessoal'
export type StatusMeta = 'a_fazer' | 'em_andamento' | 'concluida' | 'pausada'

export interface ItemChecklist {
  id: string
  texto: string
  feito: boolean
}

/**
 * Meta. Pode ter progresso NUMÉRICO (ex.: 3 de 10 livros) ou CHECKLIST.
 * paiId preenchido = é uma submeta de outra meta.
 */
export interface Meta {
  id?: number
  titulo: string
  categoria: CategoriaMeta
  prazo: string | null // AAAA-MM-DD
  status: StatusMeta
  tipoProgresso: 'numero' | 'checklist'
  atual: number
  alvo: number
  unidade: string
  checklist: ItemChecklist[]
  paiId: number | null
  ordem: number
  criadaEm: number
  atualizadaEm: number
}

// ---------- PÁGINAS ----------

/** Página de anotações (o "Notion"). conteudo = blocos do editor (JSON). */
export interface Pagina {
  id?: number
  titulo: string
  icone: string
  paiId: number | null
  favorito: 0 | 1 // número porque o IndexedDB não indexa true/false
  conteudo: unknown[]
  texto: string // texto puro do conteúdo, só para a busca
  ordem: number
  criadaEm: number
  atualizadaEm: number
}

// ---------- ROTEIROS ----------

export type StatusRoteiro = 'ideia' | 'roteiro' | 'gravacao' | 'edicao' | 'postado'

/**
 * Roteiro = uma página livre em blocos (igual às Páginas) + etapa do quadro.
 * conteudo = blocos do editor; texto = texto puro (para o resumo no cartão).
 */
export interface Roteiro {
  id?: number
  titulo: string
  conteudo: unknown[]
  texto: string
  status: StatusRoteiro
  ordem: number
  criadoEm: number
  atualizadoEm: number
}

// ---------- FINANÇAS ----------
/*
  Tudo manual: saldo atual (Config 'saldoAtual') + metas de juntar dinheiro.
  Valores em CENTAVOS (número inteiro) para não ter erro de arredondamento.
*/

export interface MetaFinanceira {
  id?: number
  nome: string
  alvoCentavos: number
  prazo: string | null
  criadaEm: number
}

/** Valor guardado (ou retirado, se negativo) para uma meta financeira. */
export interface Aporte {
  id?: number
  metaId: number
  valorCentavos: number
  dia: string
  nota: string
}

export class BancoGoat extends Dexie {
  config!: EntityTable<Config, 'chave'>
  categorias!: EntityTable<Categoria, 'id'>
  sessoes!: EntityTable<Sessao, 'id'>
  historicoMetas!: EntityTable<HistoricoMetas, 'desde'>
  metasDia!: EntityTable<MetaDoDia, 'dia'>
  metas!: EntityTable<Meta, 'id'>
  paginas!: EntityTable<Pagina, 'id'>
  roteiros!: EntityTable<Roteiro, 'id'>
  metasFinanceiras!: EntityTable<MetaFinanceira, 'id'>
  aportes!: EntityTable<Aporte, 'id'>

  constructor() {
    super('goat-productive')
    // Versão 1: configurações (senha do cadeado etc.)
    this.version(1).stores({
      config: 'chave',
    })
    // Versão 2: horas e foguinho
    this.version(2).stores({
      config: 'chave',
      categorias: '++id, ordem',
      sessoes: '++id, categoriaId, inicio',
      historicoMetas: 'desde',
    })
    // Versão 3: metas, páginas, roteiros e finanças
    this.version(3).stores({
      config: 'chave',
      categorias: '++id, ordem',
      sessoes: '++id, categoriaId, inicio',
      historicoMetas: 'desde',
      metas: '++id, paiId, status, ordem',
      paginas: '++id, paiId, favorito, atualizadaEm',
      roteiros: '++id, status, ordem',
      metasFinanceiras: '++id',
      aportes: '++id, metaId',
    })
    // Versão 4: metas só do dia + roteiros viram página livre (converte os antigos)
    this.version(4)
      .stores({
        config: 'chave',
        categorias: '++id, ordem',
        sessoes: '++id, categoriaId, inicio',
        historicoMetas: 'desde',
        metasDia: 'dia',
        metas: '++id, paiId, status, ordem',
        paginas: '++id, paiId, favorito, atualizadaEm',
        roteiros: '++id, status, ordem',
        metasFinanceiras: '++id',
        aportes: '++id, metaId',
      })
      .upgrade((tx) =>
        tx
          .table('roteiros')
          .toCollection()
          .modify((r: Record<string, unknown>, ref: { value: Record<string, unknown> }) => {
            ref.value = atualizarFormatoRoteiro(r)
          }),
      )
  }
}

/** Instância única do banco, usada pelo app inteiro. */
export const db = new BancoGoat()

/** Lê uma configuração (ou devolve undefined se não existir). */
export async function lerConfig<T>(chave: string): Promise<T | undefined> {
  const item = await db.config.get(chave)
  return item?.valor as T | undefined
}

/** Grava uma configuração. */
export async function salvarConfig(chave: string, valor: unknown): Promise<void> {
  await db.config.put({ chave, valor })
}
