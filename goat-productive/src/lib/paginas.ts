/*
  PÁGINAS (anotações)
  -------------------
  Cada página pode ter "filhas" (paiId). Juntas formam a árvore da barra lateral.
*/

import { db, type Pagina } from '../db/banco'

export interface NoArvore {
  pagina: Pagina
  filhas: NoArvore[]
}

/** Monta a árvore a partir da lista solta de páginas. */
export function montarArvore(paginas: Pagina[], paiId: number | null = null): NoArvore[] {
  return paginas
    .filter((p) => p.paiId === paiId)
    .sort((a, b) => a.ordem - b.ordem || a.criadaEm - b.criadaEm)
    .map((pagina) => ({ pagina, filhas: montarArvore(paginas, pagina.id!) }))
}

/** Caminho da raiz até a página (para o "Início / Pasta / Página" no topo). */
export function caminhoAte(paginas: Pagina[], id: number): Pagina[] {
  const porId = new Map(paginas.map((p) => [p.id, p]))
  const caminho: Pagina[] = []
  let atual = porId.get(id)
  while (atual && caminho.length < 50) {
    caminho.unshift(atual)
    atual = atual.paiId === null ? undefined : porId.get(atual.paiId)
  }
  return caminho
}

/** Busca por título ou conteúdo (sem diferenciar maiúsculas e acentos). */
export function buscarPaginas(paginas: Pagina[], termo: string): Pagina[] {
  const normalizar = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
  const t = normalizar(termo.trim())
  if (!t) return []
  return paginas
    .filter((p) => normalizar(p.titulo).includes(t) || normalizar(p.texto).includes(t))
    .sort((a, b) => b.atualizadaEm - a.atualizadaEm)
}

/** Extrai o texto puro dos blocos do editor (para a busca). */
export function textoDosBlocos(blocos: unknown): string {
  const partes: string[] = []
  const visitar = (no: unknown) => {
    if (typeof no === 'string') return void partes.push(no)
    if (Array.isArray(no)) return no.forEach(visitar)
    if (no && typeof no === 'object') {
      const o = no as Record<string, unknown>
      if (typeof o.text === 'string') partes.push(o.text)
      if (o.content) visitar(o.content)
      if (o.children) visitar(o.children)
      if (o.rows) visitar(o.rows)
      if (o.cells) visitar(o.cells)
    }
  }
  visitar(blocos)
  return partes.join(' ').replace(/\s+/g, ' ').trim().slice(0, 20_000)
}

export async function criarPagina(paiId: number | null = null): Promise<number> {
  const agora = Date.now()
  // (null não entra em índice no IndexedDB, por isso filtramos na mão)
  const ordem = await db.paginas.filter((p) => p.paiId === paiId).count()
  return (await db.paginas.add({
    titulo: '',
    icone: '📄',
    paiId,
    favorito: 0,
    conteudo: [],
    texto: '',
    ordem,
    criadaEm: agora,
    atualizadaEm: agora,
  })) as number
}

export async function atualizarPagina(id: number, mudancas: Partial<Pagina>): Promise<void> {
  await db.paginas.update(id, { ...mudancas, atualizadaEm: Date.now() })
}

/** Apaga a página e todas as subpáginas. */
export async function apagarPagina(id: number): Promise<void> {
  await db.transaction('rw', db.paginas, async () => {
    const todas = await db.paginas.toArray()
    const paraApagar = [id]
    for (let i = 0; i < paraApagar.length; i++) {
      paraApagar.push(...todas.filter((p) => p.paiId === paraApagar[i]).map((p) => p.id!))
    }
    await db.paginas.bulkDelete(paraApagar)
  })
}

/** Lê um arquivo de imagem como data URL (guardada dentro da página). */
export function imagemParaDataUrl(arquivo: File, limiteMB = 3): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!arquivo.type.startsWith('image/')) return reject(new Error('Escolha um arquivo de imagem.'))
    if (arquivo.size > limiteMB * 1024 * 1024) return reject(new Error(`Imagem grande demais (máx. ${limiteMB} MB).`))
    const leitor = new FileReader()
    leitor.onload = () => resolve(String(leitor.result))
    leitor.onerror = () => reject(new Error('Não foi possível ler a imagem.'))
    leitor.readAsDataURL(arquivo)
  })
}
