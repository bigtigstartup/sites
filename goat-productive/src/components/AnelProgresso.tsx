/**
 * Anel de progresso circular (SVG).
 * "valor" vai de 0 a 1. A transição do CSS anima o anel quando o valor muda.
 */
export function AnelProgresso({
  valor,
  tamanho = 120,
  espessura = 10,
  cor = 'var(--color-azul)',
  children,
}: {
  valor: number
  tamanho?: number
  espessura?: number
  cor?: string
  children?: React.ReactNode
}) {
  const raio = (tamanho - espessura) / 2
  const circunferencia = 2 * Math.PI * raio
  const preenchido = Math.min(1, Math.max(0, valor))
  return (
    <div className="relative shrink-0" style={{ width: tamanho, height: tamanho }}>
      <svg width={tamanho} height={tamanho} className="-rotate-90" aria-hidden>
        <circle cx={tamanho / 2} cy={tamanho / 2} r={raio} fill="none" stroke="rgb(255 255 255 / 0.08)" strokeWidth={espessura} />
        <circle
          cx={tamanho / 2}
          cy={tamanho / 2}
          r={raio}
          fill="none"
          stroke={cor}
          strokeWidth={espessura}
          strokeLinecap="round"
          opacity={preenchido > 0 ? 1 : 0} // sem progresso, esconde (senão a ponta redonda vira um pontinho)
          strokeDasharray={circunferencia}
          strokeDashoffset={circunferencia * (1 - preenchido)}
          style={{ transition: 'stroke-dashoffset 0.8s ease' }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">{children}</div>
    </div>
  )
}
