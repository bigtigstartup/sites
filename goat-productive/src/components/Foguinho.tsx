import { nivelDoFogo, type ResultadoFoguinho } from '../lib/foguinho'

/*
  FOGUINHO 🔥
  O fogo cresce e brilha mais conforme a sequência:
  0 dias = apagado (cinza) · 1+ faísca · 3+ médio · 7+ grande · 30+ lendário
*/

const ESTILO_POR_NIVEL = [
  { escala: 0.7, brilho: 0, nome: 'Apagado' },
  { escala: 0.75, brilho: 10, nome: 'Faísca' },
  { escala: 0.88, brilho: 18, nome: 'Aquecendo' },
  { escala: 1, brilho: 28, nome: 'Pegando fogo' },
  { escala: 1.12, brilho: 42, nome: 'Lendário' },
] as const

const TEXTO_HOJE = {
  cumprido: 'Meta de hoje batida ✓',
  pendente: 'Falta bater a meta de hoje',
  folga: 'Hoje é folga',
  falhou: '',
}

export function Foguinho({ atual, recorde, hoje }: ResultadoFoguinho) {
  const nivel = nivelDoFogo(atual)
  const estilo = ESTILO_POR_NIVEL[nivel]
  const aceso = nivel > 0

  return (
    <section className="vidro flex items-center gap-5 p-5" aria-label="Sequência de dias">
      <div className="grid size-24 shrink-0 place-items-center">
        <svg
          viewBox="0 0 64 80"
          className={aceso ? 'fogo-chama' : ''}
          style={{
            width: 64 * estilo.escala,
            height: 80 * estilo.escala,
            filter: aceso ? `drop-shadow(0 0 ${estilo.brilho}px rgb(249 115 22 / 0.65))` : undefined,
            ['--intensidade' as string]: nivel,
          }}
          aria-hidden
        >
          <defs>
            <linearGradient id="fogo-externo" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor={aceso ? '#ef4444' : '#3f3f46'} />
              <stop offset="100%" stopColor={aceso ? '#f97316' : '#52525b'} />
            </linearGradient>
            <linearGradient id="fogo-interno" x1="0" y1="1" x2="0" y2="0">
              <stop offset="0%" stopColor={aceso ? '#fb923c' : '#52525b'} />
              <stop offset="100%" stopColor={aceso ? '#fde68a' : '#71717a'} />
            </linearGradient>
          </defs>
          <path d="M32 2c6 14 24 24 24 46a24 24 0 0 1-48 0c0-12 6-19 12-25 0 9 3 14 8 16-3-14 0-26 4-37z" fill="url(#fogo-externo)" />
          <path
            className={aceso ? 'fogo-miolo' : ''}
            d="M32 38c5 5 11 9 11 17a11 11 0 0 1-22 0c0-6 3-9 6-11 0 4 2 6 4 6-2-4-1-8 1-12z"
            fill="url(#fogo-interno)"
          />
        </svg>
      </div>
      <div className="min-w-0">
        <p className="text-xs tracking-wide text-suave uppercase">{estilo.nome}</p>
        <p className="text-3xl font-semibold tabular-nums">
          <span className={aceso ? 'text-fogo' : 'text-suave'}>{atual}</span>{' '}
          <span className="text-base font-normal text-suave">{atual === 1 ? 'dia seguido' : 'dias seguidos'}</span>
        </p>
        <p className="mt-1 text-sm text-suave">Recorde: {recorde} {recorde === 1 ? 'dia' : 'dias'}</p>
        {TEXTO_HOJE[hoje] && (
          <p className={`mt-1 text-sm ${hoje === 'cumprido' ? 'text-sucesso' : 'text-suave'}`}>{TEXTO_HOJE[hoje]}</p>
        )}
      </div>
    </section>
  )
}
