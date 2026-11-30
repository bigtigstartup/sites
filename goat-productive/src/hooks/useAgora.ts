import { useEffect, useState } from 'react'

/**
 * Devolve o horário atual e se atualiza sozinho.
 * - rapido = true: a cada 1 segundo (cronômetro rodando).
 * - senão: a cada 30 segundos (só para perceber a virada do dia).
 */
export function useAgora(rapido: boolean): number {
  const [agora, setAgora] = useState(() => Date.now())
  useEffect(() => {
    setAgora(Date.now())
    const id = setInterval(() => setAgora(Date.now()), rapido ? 1000 : 30_000)
    return () => clearInterval(id)
  }, [rapido])
  return agora
}
