import Dexie from 'dexie'
import { expect, it } from 'vitest'

// Simula alguém que já usava o app na versão 3 (roteiros com campos separados)
it('ao abrir a versão nova, roteiros antigos viram página e nada se perde', async () => {
  const antigo = new Dexie('goat-productive')
  antigo.version(3).stores({
    config: 'chave', categorias: '++id, ordem', sessoes: '++id, categoriaId, inicio', historicoMetas: 'desde',
    metas: '++id, paiId, status, ordem', paginas: '++id, paiId, favorito, atualizadaEm', roteiros: '++id, status, ordem',
    metasFinanceiras: '++id', aportes: '++id, metaId',
  })
  await antigo.table('roteiros').add({ titulo: 'Velho', gancho: 'Gancho forte', cenas: [], notasEdicao: [], thumbnailIdeia: '', thumbnailImagem: null, status: 'roteiro', ordem: 0, criadoEm: 1, atualizadoEm: 1 })
  await antigo.table('paginas').add({ titulo: 'Minha página', paiId: null })
  antigo.close()

  const { db } = await import('../db/banco')
  const [r] = await db.roteiros.toArray()
  expect(r.titulo).toBe('Velho')
  expect(r.status).toBe('roteiro')
  expect(r.texto).toContain('Gancho forte')
  expect((r as unknown as Record<string, unknown>).gancho).toBeUndefined()
  expect((await db.paginas.toArray())[0].titulo).toBe('Minha página')
  expect(db.verno).toBe(4)
})
