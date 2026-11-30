import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Archive, Plus } from 'lucide-react'
import { db, type Categoria } from '../db/banco'
import { arquivarCategoria, salvarCategoria } from '../lib/horas'
import { NOMES_DIAS } from '../lib/tempo'

/*
  EDITOR DE CATEGORIAS E METAS DIÁRIAS
  Cada categoria tem uma meta (em horas) para cada dia da semana.
  Meta 0 = sem meta naquele dia (não conta para o foguinho).
*/

const CORES = ['#5b8def', '#a78bfa', '#2dd4bf', '#f472b6', '#facc15', '#34d399', '#60a5fa', '#e5e7eb']

export function EditorCategorias() {
  const categorias = useLiveQuery(() => db.categorias.orderBy('ordem').filter((c) => !c.arquivada).toArray())
  const [criando, setCriando] = useState(false)

  return (
    <div className="vidro p-6">
      <h2 className="text-lg font-medium">Categorias e metas diárias</h2>
      <p className="mt-1 mb-4 text-sm text-suave">
        Meta em horas por dia da semana (ex.: 1,5 = 1h30). O foguinho só conta o dia quando você bate
        a meta de <strong className="text-texto">todas</strong> as categorias que têm meta. Dia com tudo em 0 é folga.
      </p>

      <div className="flex flex-col gap-3">
        {categorias?.map((c) => <FormCategoria key={c.id} categoria={c} />)}
        {criando && <FormCategoria aoTerminar={() => setCriando(false)} />}
      </div>

      {!criando && (
        <button
          type="button"
          onClick={() => setCriando(true)}
          className="mt-4 flex items-center gap-2 rounded-lg border border-borda px-4 py-2 text-sm hover:bg-white/5"
        >
          <Plus className="size-4" aria-hidden /> Nova categoria
        </button>
      )}
    </div>
  )
}

function FormCategoria({ categoria, aoTerminar }: { categoria?: Categoria; aoTerminar?: () => void }) {
  const [nome, setNome] = useState(categoria?.nome ?? '')
  const [cor, setCor] = useState(categoria?.cor ?? CORES[0])
  // Guardamos as horas como texto enquanto você digita (aceita vírgula)
  const [horas, setHoras] = useState<string[]>(
    (categoria?.metas ?? [0, 0, 0, 0, 0, 0, 0]).map((m) => (m ? String(+(m / 60).toFixed(2)).replace('.', ',') : '')),
  )
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)
  const idBase = `cat-${categoria?.id ?? 'nova'}`

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const metas = horas.map((h) => Math.round((Number(h.replace(',', '.')) || 0) * 60))
    if (horas.some((h) => h.trim() && !Number.isFinite(Number(h.replace(',', '.'))))) {
      return setAviso({ ok: false, texto: 'Use só números nas metas (ex.: 2 ou 1,5).' })
    }
    const erro = await salvarCategoria({ id: categoria?.id, nome, cor, metas })
    if (erro) return setAviso({ ok: false, texto: erro })
    setAviso({ ok: true, texto: 'Salvo ✓' })
    aoTerminar?.()
  }

  async function arquivar() {
    if (!categoria?.id) return aoTerminar?.()
    if (window.confirm(`Arquivar "${categoria.nome}"? As horas antigas continuam no histórico.`)) {
      await arquivarCategoria(categoria.id)
    }
  }

  return (
    <form onSubmit={salvar} className="rounded-xl border border-borda bg-black/20 p-4" noValidate>
      <div className="mb-3 flex flex-wrap items-end gap-3">
        <label className="min-w-40 flex-1 text-xs text-suave" htmlFor={`${idBase}-nome`}>
          Nome
          <input
            id={`${idBase}-nome`}
            value={nome}
            maxLength={30}
            onChange={(e) => setNome(e.target.value)}
            className="mt-1 block w-full rounded-lg border border-borda bg-black/40 px-3 py-2 text-sm text-texto"
          />
        </label>
        <fieldset>
          <legend className="mb-1 text-xs text-suave">Cor</legend>
          <div className="flex gap-1.5">
            {CORES.map((opcao) => (
              <button
                key={opcao}
                type="button"
                onClick={() => setCor(opcao)}
                aria-label={`Cor ${opcao}`}
                aria-pressed={cor === opcao}
                className={`size-7 rounded-full border-2 ${cor === opcao ? 'border-white' : 'border-transparent'}`}
                style={{ background: opcao }}
              />
            ))}
          </div>
        </fieldset>
      </div>

      <fieldset>
        <legend className="mb-1 text-xs text-suave">Meta em horas</legend>
        <div className="grid grid-cols-7 gap-1.5">
          {NOMES_DIAS.map((dia, i) => (
            <label key={dia} className="text-center text-[11px] text-suave" htmlFor={`${idBase}-d${i}`}>
              {dia}
              <input
                id={`${idBase}-d${i}`}
                inputMode="decimal"
                placeholder="0"
                value={horas[i]}
                onChange={(e) => setHoras(horas.map((h, j) => (j === i ? e.target.value : h)))}
                className="mt-1 block w-full rounded-lg border border-borda bg-black/40 px-1 py-2 text-center text-sm text-texto"
              />
            </label>
          ))}
        </div>
      </fieldset>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <button type="submit" className="rounded-lg bg-azul px-4 py-2 text-sm font-medium text-white hover:brightness-110">
          {categoria ? 'Salvar' : 'Criar categoria'}
        </button>
        <button type="button" onClick={arquivar} className="flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm text-suave hover:text-perigo">
          {categoria ? <><Archive className="size-4" aria-hidden /> Arquivar</> : 'Cancelar'}
        </button>
        {aviso && (
          <span role="status" className={`text-sm ${aviso.ok ? 'text-sucesso' : 'text-perigo'}`}>{aviso.texto}</span>
        )}
      </div>
    </form>
  )
}
