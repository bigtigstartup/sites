import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '../db/banco'
import { calcularFoguinho } from '../lib/foguinho'
import { chaveDia, segundosPorDia } from '../lib/tempo'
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

  const rodando = sessoes?.find((s) => s.fim === null)
  const agora = useAgora(!!rodando)

  if (!categorias || !sessoes || !historico) return null // ainda carregando

  const hoje = chaveDia(agora)
  const segundosHoje = segundosPorDia(sessoes, agora)[hoje] ?? {}
  const foguinho = calcularFoguinho(sessoes, historico, agora)
  const sessoesHoje = sessoes
    .filter((s) => chaveDia(s.inicio) === hoje || s.fim === null || chaveDia(s.fim) === hoje)
    .sort((a, b) => b.inicio - a.inicio)

  return { categorias, sessoesHoje, rodando, agora, hoje, segundosHoje, foguinho }
}
