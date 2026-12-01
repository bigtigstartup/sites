/*
  CONVERSÃO DE ROTEIROS ANTIGOS
  -----------------------------
  A primeira versão dos roteiros tinha campos separados (gancho, cenas, notas,
  thumbnail). Agora o roteiro é uma página livre em blocos.
  Esta função transforma o formato antigo em blocos, sem perder nada.
  (Não importa o banco, para poder ser usada dentro da atualização do banco.)
*/

interface RoteiroAntigo {
  gancho?: string
  cenas?: { titulo: string; texto: string }[]
  notasEdicao?: { tipo: string; texto: string }[]
  thumbnailIdeia?: string
  thumbnailImagem?: string | null
}

const NOMES_NOTA: Record<string, string> = { meme: '😂 Meme', som: '🔊 Efeito sonoro', zoom: '🔍 Zoom', outro: '✏️ Outro' }

const titulo = (texto: string) => ({ type: 'heading', props: { level: 2 }, content: texto })
const paragrafos = (texto: string) =>
  texto
    .split('\n')
    .map((linha) => ({ type: 'paragraph', content: linha }))

/** Devolve os blocos equivalentes ao roteiro antigo (lista vazia se não havia nada). */
export function roteiroAntigoParaBlocos(r: RoteiroAntigo): unknown[] {
  const blocos: unknown[] = []
  if (r.gancho?.trim()) blocos.push(titulo('💡 Gancho'), ...paragrafos(r.gancho))
  const cenas = (r.cenas ?? []).filter((c) => c.texto.trim())
  if (cenas.length) {
    blocos.push(titulo('🎬 Roteiro'))
    for (const c of cenas) blocos.push({ type: 'heading', props: { level: 3 }, content: c.titulo }, ...paragrafos(c.texto))
  }
  const notas = (r.notasEdicao ?? []).filter((n) => n.texto.trim())
  if (notas.length) {
    blocos.push(titulo('✂️ Notas de edição'))
    for (const n of notas) blocos.push({ type: 'bulletListItem', content: `${NOMES_NOTA[n.tipo] ?? n.tipo}: ${n.texto}` })
  }
  if (r.thumbnailIdeia?.trim() || r.thumbnailImagem) {
    blocos.push(titulo('🖼️ Thumbnail'))
    if (r.thumbnailIdeia?.trim()) blocos.push(...paragrafos(r.thumbnailIdeia))
    if (r.thumbnailImagem) blocos.push({ type: 'image', props: { url: r.thumbnailImagem } })
  }
  return blocos
}

/** Se a linha estiver no formato antigo, devolve no formato novo. */
export function atualizarFormatoRoteiro<T extends Record<string, unknown>>(r: T): T {
  if (Array.isArray(r.conteudo)) return r
  const conteudo = roteiroAntigoParaBlocos(r as RoteiroAntigo)
  const novo: Record<string, unknown> = { ...r, conteudo, texto: textoSimples(conteudo) }
  for (const campo of ['gancho', 'cenas', 'notasEdicao', 'thumbnailIdeia', 'thumbnailImagem']) delete novo[campo]
  return novo as T
}

function textoSimples(blocos: unknown[]): string {
  return blocos
    .map((b) => (b as { content?: unknown }).content)
    .filter((c): c is string => typeof c === 'string')
    .join(' ')
}
