/*
  PEÇAS DE INTERFACE REUTILIZÁVEIS
  Botões, campos, barra de progresso e janela (modal), todos no mesmo estilo.
*/

import { useEffect, useId, useRef, type ButtonHTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react'
import { X } from 'lucide-react'

type Variante = 'primario' | 'secundario' | 'fantasma' | 'perigo'

const VARIANTES: Record<Variante, string> = {
  primario: 'bg-azul text-white hover:brightness-110',
  secundario: 'border border-borda hover:bg-white/5',
  fantasma: 'text-suave hover:bg-white/5 hover:text-texto',
  perigo: 'text-suave hover:bg-perigo/10 hover:text-perigo',
}

export function Botao({ variante = 'secundario', className = '', ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { variante?: Variante }) {
  return (
    <button
      type="button"
      {...props}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition disabled:opacity-50 ${VARIANTES[variante]} ${className}`}
    />
  )
}

const ESTILO_CAMPO =
  'mt-1 block w-full rounded-lg border border-borda bg-black/40 px-3 py-2 text-sm text-texto placeholder:text-suave/50 focus:border-azul focus:outline-none [color-scheme:dark]'

/** Campo de texto com rótulo. */
// Cada campo ganha um id único (useId) e o rótulo aponta para ele (htmlFor),
// assim o leitor de tela lê só o nome do campo.

export function Campo({ rotulo, className = '', ...props }: InputHTMLAttributes<HTMLInputElement> & { rotulo: string }) {
  const id = useId()
  return (
    <div className={`text-xs text-suave ${className}`}>
      <label htmlFor={id}>{rotulo}</label>
      <input id={id} {...props} className={ESTILO_CAMPO} />
    </div>
  )
}

export function AreaTexto({ rotulo, className = '', ...props }: TextareaHTMLAttributes<HTMLTextAreaElement> & { rotulo: string }) {
  const id = useId()
  return (
    <div className={`text-xs text-suave ${className}`}>
      <label htmlFor={id}>{rotulo}</label>
      <textarea id={id} {...props} className={`${ESTILO_CAMPO} min-h-20 resize-y leading-relaxed`} />
    </div>
  )
}

export function Selecao({ rotulo, className = '', children, ...props }: SelectHTMLAttributes<HTMLSelectElement> & { rotulo: string }) {
  const id = useId()
  return (
    <div className={`text-xs text-suave ${className}`}>
      <label htmlFor={id}>{rotulo}</label>
      <select id={id} {...props} className={`${ESTILO_CAMPO} bg-[#111]`}>
        {children}
      </select>
    </div>
  )
}

/** Barra de progresso horizontal (valor de 0 a 1). */
export function BarraProgresso({ valor, cor = 'var(--color-azul)', fina = false }: { valor: number; cor?: string; fina?: boolean }) {
  const pct = Math.round(Math.min(1, Math.max(0, valor)) * 100)
  return (
    <div className={`${fina ? 'h-1.5' : 'h-2'} overflow-hidden rounded-full bg-white/8`} role="progressbar" aria-valuenow={pct} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full" style={{ width: `${pct}%`, background: cor, transition: 'width 0.8s ease' }} />
    </div>
  )
}

/**
 * Janela por cima da tela (modal). Usa o <dialog> do navegador:
 * Esc fecha e o foco fica preso dentro dela automaticamente.
 */
export function Modal({ aberto, aoFechar, titulo, children }: { aberto: boolean; aoFechar: () => void; titulo: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current
    if (!d) return
    if (aberto && !d.open) d.showModal()
    if (!aberto && d.open) d.close()
  }, [aberto])

  return (
    <dialog
      ref={ref}
      onClose={aoFechar}
      onClick={(e) => e.target === ref.current && aoFechar()} // clicar fora fecha
      aria-label={titulo}
      className="m-auto w-[min(100%-2rem,40rem)] rounded-2xl border border-borda bg-[#141416] p-0 text-texto shadow-2xl backdrop:bg-black/70 backdrop:backdrop-blur-sm"
    >
      {aberto && (
        <div className="max-h-[85dvh] overflow-y-auto p-5 sm:p-6">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold">{titulo}</h2>
            <button type="button" onClick={aoFechar} aria-label="Fechar" className="rounded-lg p-1.5 text-suave hover:bg-white/5 hover:text-texto">
              <X className="size-5" aria-hidden />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}

/** Mensagem de erro de formulário. */
export function Erro({ children }: { children: ReactNode }) {
  if (!children) return null
  return <p role="alert" className="text-sm text-perigo">{children}</p>
}

/** Cabeçalho padrão das telas. */
export function Cabecalho({ titulo, subtitulo, acoes }: { titulo: string; subtitulo?: string; acoes?: ReactNode }) {
  return (
    <header className="mb-5 flex flex-wrap items-end justify-between gap-3">
      <div>
        <h1 className="text-2xl font-semibold">{titulo}</h1>
        {subtitulo && <p className="text-sm text-suave">{subtitulo}</p>}
      </div>
      {acoes && <div className="flex flex-wrap gap-2">{acoes}</div>}
    </header>
  )
}

/** Mostra "Salvo ✓" / "Salvando…" (usado com useAutoSalvar). */
export function IndicadorSalvo({ estado }: { estado: 'salvo' | 'pendente' | 'erro' }) {
  const texto = { salvo: 'Salvo ✓', pendente: 'Salvando…', erro: 'Erro ao salvar' }[estado]
  return (
    <span role="status" className={`text-xs ${estado === 'erro' ? 'text-perigo' : 'text-suave'}`}>
      {texto}
    </span>
  )
}
