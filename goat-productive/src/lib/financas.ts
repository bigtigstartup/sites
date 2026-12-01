/*
  FINANÇAS (manual)
  -----------------
  - Saldo atual: você digita o valor quando quiser atualizar.
  - Metas financeiras: você registra quanto guardou (aportes) e o app soma
    até chegar no alvo.
  Valores sempre em centavos.
*/

import { db, lerConfig, salvarConfig, type Aporte, type MetaFinanceira } from '../db/banco'
import { chaveDia } from './tempo'

export interface SaldoAtual {
  centavos: number
  atualizadoEm: number
}

export async function lerSaldo(): Promise<SaldoAtual | undefined> {
  return lerConfig<SaldoAtual>('saldoAtual')
}

export async function salvarSaldo(centavos: number): Promise<void> {
  await salvarConfig('saldoAtual', { centavos, atualizadoEm: Date.now() })
}

/** Quanto já foi guardado em cada meta: { metaId: centavos }. */
export function guardadoPorMeta(aportes: Aporte[]): Record<number, number> {
  const r: Record<number, number> = {}
  for (const a of aportes) r[a.metaId] = (r[a.metaId] ?? 0) + a.valorCentavos
  return r
}

export async function salvarMetaFinanceira(nome: string, alvoCentavos: number | null, prazo: string | null, id?: number) {
  if (!nome.trim()) return 'Dê um nome para a meta.'
  if (alvoCentavos === null || alvoCentavos <= 0) return 'O valor da meta precisa ser maior que zero.'
  if (id) await db.metasFinanceiras.update(id, { nome: nome.trim(), alvoCentavos, prazo })
  else await db.metasFinanceiras.add({ nome: nome.trim(), alvoCentavos, prazo, criadaEm: Date.now() } as MetaFinanceira)
  return null
}

/** Registra um valor guardado (positivo) ou retirado (negativo). */
export async function adicionarAporte(metaId: number, valorCentavos: number | null, nota = '', dia?: string) {
  if (valorCentavos === null || valorCentavos === 0) return 'Digite um valor diferente de zero.'
  await db.aportes.add({ metaId, valorCentavos, nota: nota.trim(), dia: dia ?? chaveDia(Date.now()) })
  return null
}

export async function apagarAporte(id: number) {
  await db.aportes.delete(id)
}

/** Apaga a meta financeira e os aportes dela. */
export async function apagarMetaFinanceira(id: number) {
  await db.transaction('rw', db.metasFinanceiras, db.aportes, async () => {
    await db.aportes.where('metaId').equals(id).delete()
    await db.metasFinanceiras.delete(id)
  })
}
