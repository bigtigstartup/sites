import { useState, type KeyboardEvent, type ReactNode } from 'react'
import {
  DndContext,
  DragOverlay,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  useDraggable,
  useDroppable,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'

/*
  QUADRO KANBAN (reutilizado em Metas e Roteiros)
  - Arraste um cartão para outra coluna para mudar o status.
  - No celular: segure o cartão um instante e arraste.
  - Teclado: Tab até o cartão, Espaço para pegar, setas para mover, Espaço para soltar.
  Animações: cartões entram deslizando, levantam ao passar o mouse, a coluna
  brilha quando você arrasta algo por cima e o cartão "voa" ao ser solto.
*/

export interface Coluna<S extends string> {
  id: S
  rotulo: string
  cor?: string // cor de destaque da coluna
}

export function Kanban<S extends string, T extends { id?: number }>(props: {
  colunas: Coluna<S>[]
  itens: T[]
  statusDe: (item: T) => S
  aoMover: (id: number, status: S) => void
  renderCartao: (item: T) => ReactNode
  rotuloDe: (item: T) => string // nome curto do cartão (para leitor de tela)
  rodapeColuna?: (status: S) => ReactNode
}) {
  const [arrastando, setArrastando] = useState<T | null>(null)
  const sensores = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }), // clique normal não vira arraste
    useSensor(TouchSensor, { activationConstraint: { delay: 220, tolerance: 6 } }), // celular: segurar
    useSensor(KeyboardSensor),
  )

  function aoSoltar(e: DragEndEvent) {
    setArrastando(null)
    const destino = e.over?.id as S | undefined
    const item = props.itens.find((i) => i.id === e.active.id)
    if (item && destino && props.statusDe(item) !== destino) props.aoMover(item.id!, destino)
  }

  return (
    <DndContext
      sensors={sensores}
      onDragStart={(e) => setArrastando(props.itens.find((i) => i.id === e.active.id) ?? null)}
      onDragEnd={aoSoltar}
      onDragCancel={() => setArrastando(null)}
      accessibility={{
        screenReaderInstructions: { draggable: 'Para mover, aperte Espaço, use as setas e aperte Espaço de novo para soltar.' },
      }}
    >
      {/* No celular, as colunas rolam para o lado dentro do quadro */}
      <div className="-mx-4 overflow-x-auto px-4 pb-3 md:mx-0 md:px-0">
        <div className="flex gap-3" style={{ minWidth: `${props.colunas.length * 15}rem` }}>
          {props.colunas.map((c) => {
            const daColuna = props.itens.filter((i) => props.statusDe(i) === c.id)
            return (
              <ColunaKanban key={c.id} coluna={c} total={daColuna.length} arrastando={!!arrastando} rodape={props.rodapeColuna?.(c.id)}>
                {daColuna.map((i, n) => (
                  <CartaoArrastavel key={i.id} id={i.id!} atraso={n * 45} rotulo={props.rotuloDe(i)}>
                    {props.renderCartao(i)}
                  </CartaoArrastavel>
                ))}
              </ColunaKanban>
            )
          })}
        </div>
      </div>
      <DragOverlay dropAnimation={{ duration: 220, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' }}>
        {arrastando ? <div className="kanban-voando">{props.renderCartao(arrastando)}</div> : null}
      </DragOverlay>
    </DndContext>
  )
}

function ColunaKanban(props: { coluna: Coluna<string>; total: number; arrastando: boolean; children: ReactNode; rodape?: ReactNode }) {
  const { coluna, total } = props
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id })
  const cor = coluna.cor ?? '#a1a1aa'
  return (
    <section
      ref={setNodeRef}
      aria-label={coluna.rotulo}
      className="relative flex min-h-56 flex-1 flex-col gap-2.5 overflow-hidden rounded-2xl border p-3 transition-all duration-200"
      style={{
        borderColor: isOver ? `${cor}99` : 'var(--color-borda)',
        background: `linear-gradient(180deg, ${cor}${isOver ? '26' : '12'} 0%, rgb(0 0 0 / 0.25) 45%)`,
        boxShadow: isOver ? `0 0 0 1px ${cor}55, 0 10px 40px -10px ${cor}66` : undefined,
        transform: isOver ? 'translateY(-2px)' : undefined,
      }}
    >
      {/* Linha colorida no topo da coluna */}
      <div className="absolute inset-x-0 top-0 h-0.5" style={{ background: `linear-gradient(90deg, transparent, ${cor}, transparent)` }} />
      <h3 className="flex items-center gap-2 px-1 pt-1 text-sm font-medium">
        <span className="size-2 rounded-full" style={{ background: cor, boxShadow: `0 0 8px ${cor}` }} />
        {coluna.rotulo}
        <span className="ml-auto rounded-full px-2 py-0.5 text-[11px] tabular-nums" style={{ background: `${cor}22`, color: cor }}>
          {total}
        </span>
      </h3>
      {props.children}
      {total === 0 && (
        <div
          className={`grid flex-1 place-items-center rounded-xl border border-dashed p-4 text-center text-xs transition-colors ${
            props.arrastando ? 'border-white/20 text-suave' : 'border-white/8 text-suave/50'
          }`}
        >
          {props.arrastando ? 'Solte aqui' : 'Vazio'}
        </div>
      )}
      {props.rodape}
    </section>
  )
}

function CartaoArrastavel({ id, atraso, rotulo, children }: { id: number; atraso: number; rotulo: string; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id })
  // Teclas dentro dos botões do cartão (ex.: "Concluir") não devem pegar o cartão
  const aoTeclar = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.target === e.currentTarget) listeners?.onKeyDown?.(e)
  }
  return (
    <div
      ref={setNodeRef}
      {...attributes}
      {...listeners}
      onKeyDown={aoTeclar}
      aria-label={`Mover ${rotulo}`}
      className={`kanban-cartao touch-manipulation rounded-xl ${isDragging ? 'opacity-25' : ''}`}
      style={{ animationDelay: `${atraso}ms` }}
    >
      {children}
    </div>
  )
}
