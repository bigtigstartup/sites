import { useState, type ReactNode } from 'react'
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
*/

export interface Coluna<S extends string> {
  id: S
  rotulo: string
}

export function Kanban<S extends string, T extends { id?: number }>(props: {
  colunas: Coluna<S>[]
  itens: T[]
  statusDe: (item: T) => S
  aoMover: (id: number, status: S) => void
  renderCartao: (item: T) => ReactNode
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
      <div className="-mx-4 overflow-x-auto px-4 pb-2 md:mx-0 md:px-0">
        <div className="flex gap-3" style={{ minWidth: `${props.colunas.length * 15}rem` }}>
          {props.colunas.map((c) => (
            <ColunaKanban key={c.id} coluna={c} total={props.itens.filter((i) => props.statusDe(i) === c.id).length} rodape={props.rodapeColuna?.(c.id)}>
              {props.itens
                .filter((i) => props.statusDe(i) === c.id)
                .map((i) => (
                  <CartaoArrastavel key={i.id} id={i.id!}>
                    {props.renderCartao(i)}
                  </CartaoArrastavel>
                ))}
            </ColunaKanban>
          ))}
        </div>
      </div>
      <DragOverlay>{arrastando ? <div className="rotate-2 opacity-90">{props.renderCartao(arrastando)}</div> : null}</DragOverlay>
    </DndContext>
  )
}

function ColunaKanban({ coluna, total, children, rodape }: { coluna: Coluna<string>; total: number; children: ReactNode; rodape?: ReactNode }) {
  const { setNodeRef, isOver } = useDroppable({ id: coluna.id })
  return (
    <section
      ref={setNodeRef}
      aria-label={coluna.rotulo}
      className={`flex min-h-48 flex-1 flex-col gap-2 rounded-2xl border p-3 transition ${isOver ? 'border-azul/60 bg-azul/5' : 'border-borda bg-black/20'}`}
    >
      <h3 className="flex items-center justify-between px-1 text-sm font-medium">
        {coluna.rotulo} <span className="text-xs text-suave">{total}</span>
      </h3>
      {children}
      {rodape}
    </section>
  )
}

function CartaoArrastavel({ id, children }: { id: number; children: ReactNode }) {
  const { attributes, listeners, setNodeRef, isDragging } = useDraggable({ id })
  return (
    <div ref={setNodeRef} {...attributes} {...listeners} className={`touch-manipulation ${isDragging ? 'opacity-30' : ''}`}>
      {children}
    </div>
  )
}
