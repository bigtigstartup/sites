import { useEffect } from 'react'
import { CartaoHoras } from '../components/CartaoHoras'
import { Foguinho } from '../components/Foguinho'
import { useHoras } from '../hooks/useHoras'
import { garantirCategoriasIniciais } from '../lib/horas'

/*
  INÍCIO (Dashboard)
  Etapa 2: foguinho + horas de hoje.
  Etapa 3 adiciona: metas em destaque, dinheiro e páginas recentes.
*/
export function Inicio() {
  useEffect(() => {
    garantirCategoriasIniciais()
  }, [])
  const dados = useHoras()

  // Usa o "agora" que se atualiza sozinho, assim a data vira à meia-noite
  const dataHoje = new Date(dados?.agora ?? 0).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <section>
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">Início</h1>
        {dados && <p className="text-sm text-suave first-letter:uppercase">{dataHoje}</p>}
      </header>

      {!dados ? (
        <p className="text-suave">Carregando…</p>
      ) : (
        <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
          <Foguinho {...dados.foguinho} />
          <CartaoHoras dados={dados} />
        </div>
      )}
    </section>
  )
}
