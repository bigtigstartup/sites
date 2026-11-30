import Dexie, { type EntityTable } from 'dexie'

/*
  BANCO DE DADOS LOCAL
  ---------------------
  Por enquanto (sem Supabase), tudo fica salvo no IndexedDB do navegador:
  um banco que vive DENTRO do seu navegador, no seu aparelho.

  Importante:
  - Celular e PC têm bancos separados (não sincronizam sozinhos).
    Use Configurações → Exportar/Importar backup para levar os dados.
  - Limpar os dados do navegador apaga tudo. Faça backup de vez em quando.

  Cada etapa nova vai acrescentar tabelas aqui, numa nova "versão".
  O Dexie atualiza o banco sozinho, sem perder o que já existe.
*/

/** Configurações gerais, guardadas como pares chave → valor. */
export interface Config {
  chave: string
  valor: unknown
}

export class BancoGoat extends Dexie {
  config!: EntityTable<Config, 'chave'>

  constructor() {
    super('goat-productive')
    // Versão 1: só a tabela de configurações (senha do cadeado etc.)
    this.version(1).stores({
      config: 'chave',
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
