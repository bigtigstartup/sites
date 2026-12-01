/*
  FOGUINHO (sequência de dias)
  ----------------------------
  Regras:
  - Um dia é CUMPRIDO quando TODAS as categorias com meta > 0 naquele dia
    bateram a meta.
  - Dia sem nenhuma meta (folga) é PULADO: não soma e não zera.
  - Dia que terminou sem bater tudo ZERA a sequência.
  - Hoje, enquanto não bateu, fica PENDENTE (ainda não zera).
  - Recorde = a maior sequência que já existiu.
*/

import type { HistoricoMetas, MetaDoDia, Sessao } from '../db/banco'
import { chaveDia, diaDaSemana, segundosPorDia, somarDias } from './tempo'

export type StatusDia = 'cumprido' | 'falhou' | 'folga' | 'pendente'

export interface ResultadoFoguinho {
  atual: number
  recorde: number
  hoje: StatusDia
}

/** Metas (por categoria, por dia da semana) que valiam num certo dia. */
export function metasVigentes(historico: HistoricoMetas[], dia: string): Record<number, number[]> {
  if (historico.length === 0) return {}
  const ordenado = [...historico].sort((a, b) => a.desde.localeCompare(b.desde))
  let escolhido = ordenado[0] // dias antes da 1ª foto usam a 1ª foto
  for (const h of ordenado) if (h.desde <= dia) escolhido = h
  return escolhido.metas
}

/**
 * Metas que valem num dia, já aplicando a meta "só deste dia", se existir.
 * Formato igual ao do histórico: { categoriaId: [7 dias da semana] }.
 */
export function metasEfetivas(historico: HistoricoMetas[], doDia: MetaDoDia[], dia: string): Record<number, number[]> {
  const base = metasVigentes(historico, dia)
  const especial = doDia.find((m) => m.dia === dia)
  if (!especial) return base
  const semana = diaDaSemana(dia)
  const resultado: Record<number, number[]> = {}
  for (const [id, m] of Object.entries(base)) resultado[Number(id)] = [...m]
  for (const [id, minutos] of Object.entries(especial.metas)) {
    const lista = resultado[Number(id)] ?? [0, 0, 0, 0, 0, 0, 0]
    lista[semana] = minutos
    resultado[Number(id)] = lista
  }
  return resultado
}

/** Decide o status de um dia. */
export function statusDoDia(
  dia: string,
  hoje: string,
  metas: Record<number, number[]>,
  segundos: Record<number, number> = {},
): StatusDia {
  const semana = diaDaSemana(dia)
  const comMeta = Object.entries(metas).filter(([, m]) => (m[semana] ?? 0) > 0)
  if (comMeta.length === 0) return 'folga'
  const bateuTudo = comMeta.every(([id, m]) => (segundos[Number(id)] ?? 0) >= m[semana] * 60)
  if (bateuTudo) return 'cumprido'
  return dia === hoje ? 'pendente' : 'falhou'
}

/** Calcula a sequência atual, o recorde e o status de hoje. */
export function calcularFoguinho(
  sessoes: Sessao[],
  historico: HistoricoMetas[],
  agora: number,
  doDia: MetaDoDia[] = [],
): ResultadoFoguinho {
  const hoje = chaveDia(agora)
  const porDia = segundosPorDia(sessoes, agora)
  const statusHoje = statusDoDia(hoje, hoje, metasEfetivas(historico, doDia, hoje), porDia[hoje])

  // A contagem começa no primeiro dia em que você registrou tempo.
  const dias = Object.keys(porDia).sort()
  if (dias.length === 0) return { atual: 0, recorde: 0, hoje: statusHoje }

  let atual = 0
  let recorde = 0
  for (let dia = dias[0]; dia <= hoje; dia = somarDias(dia, 1)) {
    const status = statusDoDia(dia, hoje, metasEfetivas(historico, doDia, dia), porDia[dia])
    if (status === 'cumprido') atual++
    else if (status === 'falhou') atual = 0
    recorde = Math.max(recorde, atual)
  }
  return { atual, recorde, hoje: statusHoje }
}

/** Nível visual do fogo: 0 apagado, 1 faísca, 2 (3+ dias), 3 (7+), 4 (30+). */
export function nivelDoFogo(dias: number): 0 | 1 | 2 | 3 | 4 {
  if (dias >= 30) return 4
  if (dias >= 7) return 3
  if (dias >= 3) return 2
  if (dias >= 1) return 1
  return 0
}
