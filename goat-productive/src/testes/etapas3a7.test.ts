import { beforeEach, describe, expect, it } from 'vitest'
import { db, type Meta, type Pagina } from '../db/banco'
import { apagarMeta, metasEmDestaque, progressoMeta, salvarMeta, type DadosMeta } from '../lib/metas'
import { adicionarAporte, apagarMetaFinanceira, guardadoPorMeta, salvarMetaFinanceira } from '../lib/financas'
import { apagarPagina, buscarPaginas, caminhoAte, criarPagina, montarArvore, textoDosBlocos } from '../lib/paginas'
import { formatarReais, lerReais } from '../lib/util'

const meta = (p: Partial<Meta>): Meta => ({
  id: 1, titulo: 'M', categoria: 'estudo', prazo: null, status: 'em_andamento', tipoProgresso: 'numero',
  atual: 0, alvo: 10, unidade: '', checklist: [], paiId: null, ordem: 0, criadaEm: 0, atualizadaEm: 0, ...p,
})
const base: DadosMeta = {
  titulo: 'Ler livros', categoria: 'estudo', prazo: null, status: 'a_fazer', tipoProgresso: 'numero',
  atual: 0, alvo: 12, unidade: 'livros', checklist: [], paiId: null,
}

describe('metas', () => {
  it('progresso numérico, checklist, concluída e submetas', () => {
    expect(progressoMeta(meta({ atual: 3 }), [])).toBeCloseTo(0.3)
    expect(progressoMeta(meta({ atual: 30 }), [])).toBe(1) // não passa de 100%
    const ck = meta({ tipoProgresso: 'checklist', checklist: [{ id: 'a', texto: 'a', feito: true }, { id: 'b', texto: 'b', feito: false }] })
    expect(progressoMeta(ck, [])).toBe(0.5)
    expect(progressoMeta(meta({ status: 'concluida' }), [])).toBe(1)
    const pai = meta({ id: 1 })
    const todas = [pai, meta({ id: 2, paiId: 1, atual: 10 }), meta({ id: 3, paiId: 1, atual: 0 })]
    expect(progressoMeta(pai, todas)).toBe(0.5)
  })

  it('destaque: só principais ativas, em andamento antes, prazo mais perto antes', () => {
    const todas = [
      meta({ id: 1, status: 'a_fazer', prazo: '2026-12-01' }),
      meta({ id: 2, status: 'em_andamento', prazo: '2027-01-01' }),
      meta({ id: 3, status: 'em_andamento', prazo: '2026-12-15' }),
      meta({ id: 4, status: 'concluida' }),
      meta({ id: 5, paiId: 2 }),
    ]
    expect(metasEmDestaque(todas).map((m) => m.id)).toEqual([3, 2, 1])
  })

  beforeEach(async () => {
    await Promise.all(db.tables.map((t) => t.clear()))
  })

  it('valida e apaga meta com submetas em cascata', async () => {
    expect((await salvarMeta({ ...base, titulo: ' ' })).erro).toMatch(/título/)
    expect((await salvarMeta({ ...base, alvo: 0 })).erro).toMatch(/alvo/)
    const { id: pai } = await salvarMeta(base)
    const { id: filha } = await salvarMeta({ ...base, paiId: pai! })
    await salvarMeta({ ...base, paiId: filha! })
    await salvarMeta({ ...base, titulo: 'Outra' })
    await apagarMeta(pai!)
    expect((await db.metas.toArray()).map((m) => m.titulo)).toEqual(['Outra'])
  })
})

describe('finanças', () => {
  it('lê e formata reais', () => {
    expect(lerReais('1.234,56')).toBe(123456)
    expect(lerReais('1234.5')).toBe(123450)
    expect(lerReais('R$ 50')).toBe(5000)
    expect(lerReais('-20,10')).toBe(-2010)
    expect(lerReais('5.000')).toBe(500000)
    expect(lerReais('1.500.000')).toBe(150000000)
    expect(lerReais('12.5')).toBe(1250)
    expect(lerReais('abc')).toBeNull()
    expect(formatarReais(123456).replace(/\s/g, ' ')).toBe('R$ 1.234,56')
  })

  it('soma aportes até a meta e apaga em cascata', async () => {
    expect(await salvarMetaFinanceira('Viagem', 0, null)).toMatch(/maior que zero/)
    expect(await salvarMetaFinanceira('Viagem', 500000, null)).toBeNull()
    const [m] = await db.metasFinanceiras.toArray()
    expect(await adicionarAporte(m.id!, 0)).toMatch(/diferente de zero/)
    await adicionarAporte(m.id!, 100000)
    await adicionarAporte(m.id!, -20000)
    expect(guardadoPorMeta(await db.aportes.toArray())[m.id!]).toBe(80000)
    await apagarMetaFinanceira(m.id!)
    expect(await db.aportes.count()).toBe(0)
  })
})

describe('páginas', () => {
  const pg = (id: number, paiId: number | null, titulo = '', texto = ''): Pagina => ({
    id, titulo, icone: '', paiId, favorito: 0, conteudo: [], texto, ordem: id, criadaEm: id, atualizadaEm: id,
  })

  it('monta árvore, caminho e busca sem acento', () => {
    const ps = [pg(1, null, 'Estudos'), pg(2, 1, 'Matemática', 'equações de segundo grau'), pg(3, 2, 'Prova')]
    const arvore = montarArvore(ps)
    expect(arvore[0].filhas[0].filhas[0].pagina.titulo).toBe('Prova')
    expect(caminhoAte(ps, 3).map((p) => p.titulo)).toEqual(['Estudos', 'Matemática', 'Prova'])
    expect(buscarPaginas(ps, 'matematica').map((p) => p.id)).toEqual([2])
    expect(buscarPaginas(ps, 'EQUACOES').map((p) => p.id)).toEqual([2])
  })

  it('extrai texto dos blocos', () => {
    const blocos = [
      { type: 'heading', content: [{ type: 'text', text: 'Título' }], children: [] },
      { type: 'paragraph', content: [{ type: 'text', text: 'Olá' }], children: [{ type: 'paragraph', content: [{ type: 'text', text: 'filho' }] }] },
    ]
    expect(textoDosBlocos(blocos)).toBe('Título Olá filho')
  })

  it('apaga subpáginas junto', async () => {
    const a = await criarPagina()
    const b = await criarPagina(a)
    await criarPagina(b)
    const outra = await criarPagina()
    await apagarPagina(a)
    expect((await db.paginas.toArray()).map((p) => p.id)).toEqual([outra])
  })
})

import { atualizarFormatoRoteiro, roteiroAntigoParaBlocos } from '../lib/roteiroMigracao'
import { primeiraImagem } from '../lib/roteiros'

describe('roteiros: conversão do formato antigo', () => {
  it('transforma gancho, cenas, notas e thumbnail em blocos', () => {
    const antigo = {
      id: 1, titulo: 'Vídeo', status: 'ideia', gancho: 'Olha isso', cenas: [{ id: 'a', titulo: 'Cena 1', texto: 'linha 1\nlinha 2' }, { id: 'b', titulo: 'Cena 2', texto: '' }],
      notasEdicao: [{ id: 'n', tipo: 'zoom', texto: 'no 0:45' }], thumbnailIdeia: 'cara de susto', thumbnailImagem: 'data:image/png;base64,xx',
    }
    const novo = atualizarFormatoRoteiro(antigo) as Record<string, unknown>
    expect(novo.gancho).toBeUndefined()
    const tipos = (novo.conteudo as { type: string }[]).map((b) => b.type)
    expect(tipos).toEqual(['heading', 'paragraph', 'heading', 'heading', 'paragraph', 'paragraph', 'heading', 'bulletListItem', 'heading', 'paragraph', 'image'])
    expect(novo.texto).toContain('🔍 Zoom: no 0:45')
    expect(primeiraImagem(novo.conteudo as unknown[])).toBe('data:image/png;base64,xx')
    // Já no formato novo: não mexe
    expect(atualizarFormatoRoteiro(novo)).toBe(novo)
    expect(roteiroAntigoParaBlocos({ cenas: [{ titulo: 'Cena 1', texto: '' }] })).toEqual([])
  })
})
