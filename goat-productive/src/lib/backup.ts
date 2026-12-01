import { db } from '../db/banco'
import { atualizarFormatoRoteiro } from './roteiroMigracao'

/*
  BACKUP
  ------
  Exporta todas as tabelas do banco local para um arquivo .json
  e importa de volta. É assim que você leva seus dados do PC para o
  celular (e vice-versa) enquanto não houver servidor.
*/

export interface ArquivoBackup {
  app: 'goat-productive'
  versaoBanco: number
  criadoEm: string
  tabelas: Record<string, unknown[]>
}

/** Junta todas as tabelas num objeto pronto para virar arquivo. */
export async function gerarBackup(): Promise<ArquivoBackup> {
  const tabelas: Record<string, unknown[]> = {}
  for (const tabela of db.tables) {
    tabelas[tabela.name] = await tabela.toArray()
  }
  return {
    app: 'goat-productive',
    versaoBanco: db.verno,
    criadoEm: new Date().toISOString(),
    tabelas,
  }
}

/**
 * Substitui TODOS os dados atuais pelos do backup.
 * Tudo acontece numa transação: se der erro no meio, nada é alterado.
 */
export async function restaurarBackup(conteudo: unknown): Promise<void> {
  const backup = conteudo as Partial<ArquivoBackup>
  if (backup?.app !== 'goat-productive' || typeof backup.tabelas !== 'object' || !backup.tabelas) {
    throw new Error('Esse arquivo não é um backup do GOAT Productive.')
  }
  if ((backup.versaoBanco ?? 0) > db.verno) {
    throw new Error('Esse backup é de uma versão mais nova do app. Atualize o app primeiro.')
  }
  const tabelas = backup.tabelas
  await db.transaction('rw', db.tables, async () => {
    for (const tabela of db.tables) {
      await tabela.clear()
      let linhas = tabelas[tabela.name]
      // Backup antigo: converte roteiros para o formato atual
      if (tabela.name === 'roteiros' && Array.isArray(linhas)) {
        linhas = linhas.map((r) => atualizarFormatoRoteiro(r as Record<string, unknown>))
      }
      if (Array.isArray(linhas) && linhas.length) await tabela.bulkAdd(linhas)
    }
  })
}

/** Faz o navegador baixar o backup como arquivo. */
export async function baixarBackup(): Promise<void> {
  const backup = await gerarBackup()
  const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `goat-backup-${backup.criadoEm.slice(0, 10)}.json`
  link.click()
  URL.revokeObjectURL(url)
}
