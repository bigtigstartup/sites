/*
  METAS
  -----
  Regras de progresso:
  - Numérica: atual / alvo.
  - Checklist: itens feitos / total de itens.
  - Meta com submetas: média do progresso das submetas.
  - Meta concluída conta sempre 100%.
*/

import { db, type CategoriaMeta, type Meta, type StatusMeta } from '../db/banco'
import { limitar } from './util'

export const CATEGORIAS_META: Record<CategoriaMeta, { rotulo: string; cor: string }> = {
  estudo: { rotulo: 'Estudo', cor: '#5b8def' },
  dinheiro: { rotulo: 'Dinheiro', cor: '#34d399' },
  youtube: { rotulo: 'YouTube', cor: '#f472b6' },
  pessoal: { rotulo: 'Pessoal', cor: '#a78bfa' },
}

export const STATUS_META: { id: StatusMeta; rotulo: string }[] = [
  { id: 'a_fazer', rotulo: 'A fazer' },
  { id: 'em_andamento', rotulo: 'Em andamento' },
  { id: 'pausada', rotulo: 'Pausada' },
  { id: 'concluida', rotulo: 'Concluída' },
]

/** Progresso de 0 a 1 de uma meta (considerando submetas). */
export function progressoMeta(meta: Meta, todas: Meta[]): number {
  if (meta.status === 'concluida') return 1
  const filhas = todas.filter((m) => m.paiId === meta.id)
  if (filhas.length > 0) {
    return filhas.reduce((soma, f) => soma + progressoMeta(f, todas), 0) / filhas.length
  }
  if (meta.tipoProgresso === 'checklist') {
    if (meta.checklist.length === 0) return 0
    return meta.checklist.filter((i) => i.feito).length / meta.checklist.length
  }
  if (meta.alvo <= 0) return 0
  return limitar(meta.atual / meta.alvo, 0, 1)
}

/** Metas para destacar no Início: principais, ativas, mais perto do prazo primeiro. */
export function metasEmDestaque(todas: Meta[], limite = 4): Meta[] {
  return todas
    .filter((m) => m.paiId === null && (m.status === 'em_andamento' || m.status === 'a_fazer'))
    .sort((a, b) => {
      if (a.status !== b.status) return a.status === 'em_andamento' ? -1 : 1
      return (a.prazo ?? '9999').localeCompare(b.prazo ?? '9999')
    })
    .slice(0, limite)
}

export type DadosMeta = Pick<
  Meta,
  'titulo' | 'categoria' | 'prazo' | 'status' | 'tipoProgresso' | 'atual' | 'alvo' | 'unidade' | 'checklist' | 'paiId'
>

/** Valida os dados de uma meta. Devolve a mensagem de erro ou null. */
export function validarMeta(d: DadosMeta): string | null {
  if (!d.titulo.trim()) return 'Dê um título para a meta.'
  if (d.titulo.trim().length > 120) return 'Título muito longo (máx. 120 letras).'
  if (d.tipoProgresso === 'numero') {
    if (!Number.isFinite(d.alvo) || d.alvo <= 0) return 'O alvo precisa ser maior que zero.'
    if (!Number.isFinite(d.atual) || d.atual < 0) return 'O progresso atual não pode ser negativo.'
  }
  return null
}

/** Cria ou atualiza uma meta. Devolve { erro } ou { id }. */
export async function salvarMeta(d: DadosMeta, id?: number): Promise<{ erro?: string; id?: number }> {
  const erro = validarMeta(d)
  if (erro) return { erro }
  const agora = Date.now()
  const limpo = { ...d, titulo: d.titulo.trim(), unidade: d.unidade.trim() }
  if (id) {
    await db.metas.update(id, { ...limpo, atualizadaEm: agora })
    return { id }
  }
  const ordem = await db.metas.count()
  const novo = (await db.metas.add({ ...limpo, ordem, criadaEm: agora, atualizadaEm: agora })) as number
  return { id: novo }
}

/** Muda só o status (usado ao arrastar no quadro). */
export async function mudarStatusMeta(id: number, status: StatusMeta): Promise<void> {
  await db.metas.update(id, { status, atualizadaEm: Date.now() })
}

/** Apaga a meta e todas as submetas dela (em qualquer nível). */
export async function apagarMeta(id: number): Promise<void> {
  await db.transaction('rw', db.metas, async () => {
    const paraApagar = [id]
    for (let i = 0; i < paraApagar.length; i++) {
      const filhas = await db.metas.where('paiId').equals(paraApagar[i]).primaryKeys()
      paraApagar.push(...(filhas as number[]))
    }
    await db.metas.bulkDelete(paraApagar)
  })
}
