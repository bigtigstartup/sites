import { useEffect, useRef, useState } from 'react'

/**
 * SALVAMENTO AUTOMÁTICO
 * Espera você parar de digitar por "espera" ms e então chama salvar(valor).
 * Também salva ao sair da tela, para não perder nada.
 * Devolve o estado para mostrar "Salvando…" / "Salvo".
 */
export function useAutoSalvar<T>(valor: T, salvar: (v: T) => Promise<void>, espera = 600) {
  const [estado, setEstado] = useState<'salvo' | 'pendente' | 'erro'>('salvo')
  const primeira = useRef(true)
  const pendente = useRef<T | null>(null)
  const salvarRef = useRef(salvar)
  useEffect(() => {
    salvarRef.current = salvar // sempre usa a versão mais nova da função
  }, [salvar])

  useEffect(() => {
    if (primeira.current) {
      primeira.current = false // não salva só por ter aberto a tela
      return
    }
    pendente.current = valor
    setEstado('pendente')
    const t = setTimeout(() => {
      pendente.current = null
      salvarRef.current(valor).then(
        () => setEstado('salvo'),
        () => setEstado('erro'),
      )
    }, espera)
    return () => clearTimeout(t)
  }, [valor, espera])

  // Ao sair da tela: salva o que ainda estava esperando
  useEffect(
    () => () => {
      if (pendente.current !== null) void salvarRef.current(pendente.current)
    },
    [],
  )

  return estado
}
