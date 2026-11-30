/** Tela provisória para seções que ainda serão construídas. */
export function EmBreve({ titulo, etapa, descricao }: { titulo: string; etapa: number; descricao: string }) {
  return (
    <section>
      <h1 className="mb-4 text-2xl font-semibold">{titulo}</h1>
      <div className="vidro p-6">
        <p className="text-suave">{descricao}</p>
        <p className="mt-2 text-sm text-suave/70">Chega na etapa {etapa}.</p>
      </div>
    </section>
  )
}
