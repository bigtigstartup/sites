import Dexie, { type EntityTable } from 'dexie'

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

export class BancoGoat extends Dexie {
  config!: EntityTable<Config, 'chave'>
  categorias!: EntityTable<Categoria, 'id'>
  sessoes!: EntityTable<Sessao, 'id'>
  historicoMetas!: EntityTable<HistoricoMetas, 'desde'>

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
