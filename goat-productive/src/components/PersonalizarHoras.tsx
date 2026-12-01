import { useState, type FormEvent } from 'react'
import { X } from 'lucide-react'
import type { useHoras } from '../hooks/useHoras'
import { salvarBotoesRapidos, salvarMetasDoDia } from '../lib/horas'
import { diaDaSemana, rotuloRapido } from '../lib/tempo'
import { EditorCategorias } from './EditorCategorias'
import { Botao, Erro } from './ui'

/*
  PERSONALIZAR HORAS (janela aberta pelo botão do quadro)
  1. Metas só de hoje (não muda a semana, só o dia de hoje)
  2. Botões rápidos (+15m, +30m… com os tempos que você quiser)
  3. Categorias: nome, cor, ordem e metas por dia da semana
*/

type Dados = NonNullable<ReturnType<typeof useHoras>>

const paraHoras = (min: number) => (min ? String(+(min / 60).toFixed(2)).replace('.', ',') : '0')
const deHoras = (t: string) => Math.round(Number(t.replace(',', '.')) * 60)

export function PersonalizarHoras({ dados }: { dados: Dados }) {
  return (
    <div className="flex flex-col gap-6">
      <MetasDeHoje dados={dados} />
      <BotoesRapidos botoes={dados.botoesRapidos} />
      <EditorCategorias />
    </div>
  )
}

function MetasDeHoje({ dados }: { dados: Dados }) {
  const { categorias, metaHoje, especialHoje, hoje } = dados
  const semana = diaDaSemana(hoje)
  const [valores, setValores] = useState<Record<number, string>>(() =>
    Object.fromEntries(categorias.map((c) => [c.id!, paraHoras(metaHoje[c.id!])])),
  )
  const [aviso, setAviso] = useState<{ ok: boolean; texto: string } | null>(null)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const metas: Record<number, number> = {}
    for (const c of categorias) {
      const min = deHoras(valores[c.id!] || '0')
      if (!Number.isFinite(min)) return setAviso({ ok: false, texto: 'Use só números (ex.: 2 ou 1,5).' })
      // Só guarda como "especial" o que for diferente da meta normal da semana
      if (min !== c.metas[semana]) metas[c.id!] = min
    }
    const erro = await salvarMetasDoDia(hoje, metas)
    setAviso(erro ? { ok: false, texto: erro } : { ok: true, texto: 'Metas de hoje salvas ✓' })
  }

  async function voltarAoPadrao() {
    await salvarMetasDoDia(hoje, {})
    setValores(Object.fromEntries(categorias.map((c) => [c.id!, paraHoras(c.metas[semana])])))
    setAviso({ ok: true, texto: 'Voltou para as metas normais ✓' })
  }

  if (categorias.length === 0) return null
  return (
    <form onSubmit={salvar} noValidate>
      <h3 className="font-medium">Metas só de hoje</h3>
      <p className="mb-3 text-xs text-suave">Mude a meta só deste dia (em horas). A semana continua igual. O foguinho usa estas metas hoje.</p>
      <ul className="mb-3 grid gap-2 sm:grid-cols-2">
        {categorias.map((c) => (
          <li key={c.id} className="flex items-center gap-2 rounded-lg border border-borda bg-black/20 px-3 py-2">
            <span className="size-2.5 shrink-0 rounded-full" style={{ background: c.cor }} />
            <label htmlFor={`hoje-${c.id}`} className="min-w-0 flex-1 truncate text-sm">
              {c.nome}
              <span className="block text-[11px] text-suave">normal: {paraHoras(c.metas[semana])}h{especialHoje[c.id!] !== undefined ? ' · alterada' : ''}</span>
            </label>
            <input
              id={`hoje-${c.id}`}
              inputMode="decimal"
              value={valores[c.id!] ?? ''}
              onChange={(e) => setValores({ ...valores, [c.id!]: e.target.value })}
              className="w-16 rounded-lg border border-borda bg-black/40 px-2 py-1.5 text-center text-sm"
            />
            <span className="text-xs text-suave">h</span>
          </li>
        ))}
      </ul>
      <div className="flex flex-wrap items-center gap-2">
        <Botao type="submit" variante="primario">Salvar metas de hoje</Botao>
        {Object.keys(especialHoje).length > 0 && <Botao onClick={voltarAoPadrao}>Voltar ao normal</Botao>}
        {aviso && <span role="status" className={`text-sm ${aviso.ok ? 'text-sucesso' : 'text-perigo'}`}>{aviso.texto}</span>}
      </div>
    </form>
  )
}

function BotoesRapidos({ botoes }: { botoes: number[] }) {
  const [novo, setNovo] = useState('')
  const [erro, setErro] = useState<string | null>(null)

  async function salvar(lista: number[]) {
    setErro(await salvarBotoesRapidos(lista))
  }

  function adicionar(e: FormEvent) {
    e.preventDefault()
    const min = Number(novo)
    if (!Number.isFinite(min) || min < 1) return setErro('Digite os minutos (ex.: 45 ou 90).')
    salvar([...botoes, min]).then(() => setNovo(''))
  }

  return (
    <div>
      <h3 className="font-medium">Botões rápidos</h3>
      <p className="mb-3 text-xs text-suave">Aparecem ao tocar no "+" de cada categoria. Até 8 botões.</p>
      <ul className="mb-3 flex flex-wrap gap-2">
        {botoes.map((m) => (
          <li key={m} className="flex items-center gap-1 rounded-full border border-borda py-1 pr-1 pl-3 text-sm">
            {rotuloRapido(m)}
            <button type="button" onClick={() => salvar(botoes.filter((b) => b !== m))} aria-label={`Remover botão ${rotuloRapido(m)}`} className="rounded-full p-1 text-suave hover:text-perigo">
              <X className="size-3.5" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      <form onSubmit={adicionar} className="flex items-end gap-2" noValidate>
        <label className="text-xs text-suave">
          Novo botão (minutos)
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={1440}
            value={novo}
            onChange={(e) => setNovo(e.target.value)}
            placeholder="45"
            className="mt-1 block w-28 rounded-lg border border-borda bg-black/40 px-2 py-1.5 text-sm text-texto"
          />
        </label>
        <Botao type="submit">Adicionar</Botao>
      </form>
      <Erro>{erro}</Erro>
    </div>
  )
}
