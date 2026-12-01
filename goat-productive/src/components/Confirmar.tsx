import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'
import { Botao, Modal } from './ui'

/*
  CONFIRMAÇÃO DO PRÓPRIO APP
  --------------------------
  Substitui o window.confirm do navegador, que é bloqueado em alguns lugares
  (por exemplo, quando o app roda dentro de outra página) e aí "apagar" não
  fazia nada. Uso:
    const confirmar = useConfirmar()
    if (await confirmar({ titulo: 'Apagar?', mensagem: '...' })) { ... }
*/

interface Opcoes {
  titulo: string
  mensagem?: string
  botao?: string // texto do botão de confirmar (padrão: "Apagar")
  perigo?: boolean // botão vermelho (padrão: true)
}

type Confirmar = (opcoes: Opcoes) => Promise<boolean>

const Contexto = createContext<Confirmar>(async () => false)

export const useConfirmar = () => useContext(Contexto)

export function ProvedorConfirmacao({ children }: { children: ReactNode }) {
  const [opcoes, setOpcoes] = useState<Opcoes | null>(null)
  const resolver = useRef<(sim: boolean) => void>(() => {})

  const confirmar = useCallback<Confirmar>(
    (o) =>
      new Promise<boolean>((resolve) => {
        resolver.current = resolve
        setOpcoes(o)
      }),
    [],
  )

  function responder(sim: boolean) {
    resolver.current(sim)
    resolver.current = () => {}
    setOpcoes(null)
  }

  const perigo = opcoes?.perigo ?? true
  return (
    <Contexto.Provider value={confirmar}>
      {children}
      <Modal aberto={opcoes !== null} aoFechar={() => responder(false)} titulo={opcoes?.titulo ?? ''}>
        <div className="flex gap-3">
          {perigo && (
            <div className="grid size-10 shrink-0 place-items-center rounded-full bg-perigo/10">
              <AlertTriangle className="size-5 text-perigo" aria-hidden />
            </div>
          )}
          <p className="text-sm leading-relaxed text-suave">{opcoes?.mensagem ?? 'Essa ação não pode ser desfeita.'}</p>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <Botao variante="fantasma" onClick={() => responder(false)}>Cancelar</Botao>
          <Botao
            autoFocus
            onClick={() => responder(true)}
            className={perigo ? 'bg-perigo/90 text-white hover:bg-perigo' : 'bg-azul text-white hover:brightness-110'}
          >
            {opcoes?.botao ?? 'Apagar'}
          </Botao>
        </div>
      </Modal>
    </Contexto.Provider>
  )
}
