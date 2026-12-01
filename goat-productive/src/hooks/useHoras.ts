import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/banco'
import { calcularFoguinho, metasEfetivas } from '../lib/foguinho'
import { lerBotoesRapidos } from '../lib/horas'
import { chaveDia, diaDaSemana, segundosPorDia } from '../lib/tempo'
import { useAgora } from './useAgora'

/**
 * Junta tudo que as telas de horas precisam, sempre atualizado:
 * categorias, registros, cronômetro rodando, segundos de hoje e o foguinho.
 * (useLiveQuery refaz a consulta sozinho quando o banco muda.)
 */
export function useHoras() {
  const categorias = useLiveQuery(() => db.categorias.orderBy('ordem').filter((c) => !c.arquivada).toArray())
  const sessoes = useLiveQuery(() => db.sessoes.toArray())
  const historico = useLiveQuery(() => db.historicoMetas.toArray())
  const metasDia = useLiveQuery(() => db.metasDia.toArray())
  const botoesRapidos = useLiveQuery(() => lerBotoesRapidos())

  const rodando = sessoes?.find((s) => s.fim === null)
  const agora = useAgora(!!rodando)

  if (!categorias || !sessoes || !historico || !metasDia || !botoesRapidos) return null // ainda carregando

  const hoje = chaveDia(agora)
  const segundosHoje = segundosPorDia(sessoes, agora)[hoje] ?? {}
  const foguinho = calcularFoguinho(sessoes, historico, agora, metasDia)

  // Meta de HOJE de cada categoria (em minutos), já com a meta "só de hoje"
  const efetivas = metasEfetivas(historico, metasDia, hoje)
  const semana = diaDaSemana(hoje)
  const metaHoje: Record<number, number> = {}
  for (const c of categorias) metaHoje[c.id!] = efetivas[c.id!]?.[semana] ?? c.metas[semana] ?? 0
  const especialHoje = metasDia.find((m) => m.dia === hoje)?.metas ?? {}
  const sessoesHoje = sessoes
    .filter((s) => chaveDia(s.inicio) === hoje || s.fim === null || chaveDia(s.fim) === hoje)
    .sort((a, b) => b.inicio - a.inicio)

  return { categorias, sessoesHoje, rodando, agora, hoje, segundosHoje, foguinho, metaHoje, especialHoje, botoesRapidos }
}
