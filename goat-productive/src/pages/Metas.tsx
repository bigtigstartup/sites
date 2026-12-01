import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { CalendarDays, CornerDownRight, LayoutGrid, List, Plus, Trash2 } from 'lucide-react'
import { db, type CategoriaMeta, type Meta, type StatusMeta } from '../db/banco'
import { CATEGORIAS_META, STATUS_META, apagarMeta, mudarStatusMeta, progressoMeta, salvarMeta, type DadosMeta } from '../lib/metas'
import { formatarData, novoId } from '../lib/util'
import { chaveDia } from '../lib/tempo'
import { Kanban } from '../components/Kanban'
import { BarraProgresso, Botao, Cabecalho, Campo, Erro, Modal, Selecao } from '../components/ui'

/*
  METAS
  - Visão LISTA: metas principais com as submetas logo abaixo.
  - Visão QUADRO: kanban por status (arraste para mudar).
  - Clique numa meta para editar.
*/

type Edicao = { meta?: Meta; paiId?: number | null } | null

export function Metas() {
  const metas = useLiveQuery(() => db.metas.orderBy('ordem').toArray())
  const [visao, setVisao] = useState<'lista' | 'quadro'>(() => {
    try {
      return (localStorage.getItem('goat-visao-metas') as 'lista' | 'quadro') || 'lista'
    } catch {
      return 'lista'
    }
  })
  const [filtro, setFiltro] = useState<CategoriaMeta | 'todas'>('todas')
  const [mostrarConcluidas, setMostrarConcluidas] = useState(true)
  const [edicao, setEdicao] = useState<Edicao>(null)

  function trocarVisao(v: 'lista' | 'quadro') {
    setVisao(v)
    try {
      localStorage.setItem('goat-visao-metas', v)
    } catch {
      /* sem problema */
    }
  }

  if (!metas) return <p className="text-suave">Carregando…</p>

  const filtradas = metas.filter((m) => (filtro === 'todas' || m.categoria === filtro) && (mostrarConcluidas || m.status !== 'concluida'))
  const principais = filtradas.filter((m) => m.paiId === null || !metas.some((p) => p.id === m.paiId))

  return (
    <section>
      <Cabecalho
        titulo="Metas"
        subtitulo={`${metas.filter((m) => m.status !== 'concluida' && m.paiId === null).length} ativas`}
        acoes={
          <Botao variante="primario" onClick={() => setEdicao({ paiId: null })}>
            <Plus className="size-4" aria-hidden /> Nova meta
          </Botao>
        }
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex rounded-lg border border-borda p-0.5" role="group" aria-label="Visão">
          {(['lista', 'quadro'] as const).map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => trocarVisao(v)}
              aria-pressed={visao === v}
              className={`flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm ${visao === v ? 'bg-white/10 text-texto' : 'text-suave'}`}
            >
              {v === 'lista' ? <List className="size-4" aria-hidden /> : <LayoutGrid className="size-4" aria-hidden />}
              {v === 'lista' ? 'Lista' : 'Quadro'}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filtrar por categoria">
          {(['todas', ...Object.keys(CATEGORIAS_META)] as const).map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setFiltro(c as CategoriaMeta | 'todas')}
              aria-pressed={filtro === c}
              className={`rounded-full border px-3 py-1 text-xs ${filtro === c ? 'border-white/30 bg-white/10' : 'border-borda text-suave hover:text-texto'}`}
            >
              {c === 'todas' ? 'Todas' : CATEGORIAS_META[c as CategoriaMeta].rotulo}
            </button>
          ))}
        </div>
        {visao === 'lista' && (
          <label className="ml-auto flex items-center gap-2 text-xs text-suave">
            <input type="checkbox" checked={mostrarConcluidas} onChange={(e) => setMostrarConcluidas(e.target.checked)} className="accent-azul" />
            Mostrar concluídas
          </label>
        )}
      </div>

      {metas.length === 0 ? (
        <div className="vidro p-8 text-center">
          <p className="mb-3 text-suave">Nenhuma meta ainda. Que tal criar a primeira?</p>
          <Botao variante="primario" onClick={() => setEdicao({ paiId: null })}>
            <Plus className="size-4" aria-hidden /> Criar meta
          </Botao>
        </div>
      ) : visao === 'lista' ? (
        <ul className="flex flex-col gap-3">
          {principais.map((m) => (
            <li key={m.id}>
              <CartaoMeta meta={m} todas={metas} abrir={(meta) => setEdicao({ meta })} />
              <SubmetasLista paiId={m.id!} todas={metas} visiveis={filtradas} abrir={(meta) => setEdicao({ meta })} nivel={1} />
            </li>
          ))}
          {principais.length === 0 && <p className="text-sm text-suave">Nenhuma meta com esse filtro.</p>}
        </ul>
      ) : (
        <Kanban<StatusMeta, Meta>
          colunas={STATUS_META}
          itens={filtradas}
          statusDe={(m) => m.status}
          aoMover={(id, status) => mudarStatusMeta(id, status)}
          renderCartao={(m) => <CartaoMeta meta={m} todas={metas} abrir={(meta) => setEdicao({ meta })} compacto />}
        />
      )}

      <Modal aberto={edicao !== null} aoFechar={() => setEdicao(null)} titulo={edicao?.meta ? 'Editar meta' : edicao?.paiId ? 'Nova submeta' : 'Nova meta'}>
        {edicao && (
          <FormMeta
            key={edicao.meta?.id ?? `nova-${edicao.paiId}`}
            meta={edicao.meta}
            paiId={edicao.paiId ?? edicao.meta?.paiId ?? null}
            todas={metas}
            fechar={() => setEdicao(null)}
            novaSubmeta={(paiId) => setEdicao({ paiId })}
          />
        )}
      </Modal>
    </section>
  )
}

function SubmetasLista({ paiId, todas, visiveis, abrir, nivel }: { paiId: number; todas: Meta[]; visiveis: Meta[]; abrir: (m: Meta) => void; nivel: number }) {
  const filhas = visiveis.filter((m) => m.paiId === paiId)
  if (filhas.length === 0 || nivel > 4) return null
  return (
    <ul className="mt-2 flex flex-col gap-2" style={{ paddingLeft: `${Math.min(nivel, 3) * 1}rem` }}>
      {filhas.map((f) => (
        <li key={f.id}>
          <div className="flex items-start gap-1.5">
            <CornerDownRight className="mt-4 size-4 shrink-0 text-suave/60" aria-hidden />
            <div className="min-w-0 flex-1">
              <CartaoMeta meta={f} todas={todas} abrir={abrir} compacto />
            </div>
          </div>
          <SubmetasLista paiId={f.id!} todas={todas} visiveis={visiveis} abrir={abrir} nivel={nivel + 1} />
        </li>
      ))}
    </ul>
  )
}

/** Cartão de uma meta (lista, quadro e Início). */
export function CartaoMeta({ meta, todas, abrir, compacto = false }: { meta: Meta; todas: Meta[]; abrir?: (m: Meta) => void; compacto?: boolean }) {
  const progresso = progressoMeta(meta, todas)
  const cat = CATEGORIAS_META[meta.categoria]
  const filhas = todas.filter((m) => m.paiId === meta.id)
  const atrasada = meta.prazo && meta.status !== 'concluida' && meta.prazo < chaveDia(Date.now())
  const detalhe =
    filhas.length > 0
      ? `${filhas.filter((f) => f.status === 'concluida').length}/${filhas.length} submetas`
      : meta.tipoProgresso === 'checklist'
        ? `${meta.checklist.filter((i) => i.feito).length}/${meta.checklist.length} itens`
        : `${meta.atual}/${meta.alvo}${meta.unidade ? ` ${meta.unidade}` : ''}`

  return (
    <div className={`vidro w-full rounded-xl text-left ${compacto ? 'p-3' : 'p-4'} ${meta.status === 'concluida' ? 'opacity-60' : ''}`}>
      <div className="mb-2 flex items-start justify-between gap-2">
        <button type="button" onClick={() => abrir?.(meta)} className="min-w-0 text-left font-medium hover:underline">
          {meta.titulo}
        </button>
        <span className="shrink-0 rounded-full px-2 py-0.5 text-[11px]" style={{ background: `${cat.cor}22`, color: cat.cor }}>
          {cat.rotulo}
        </span>
      </div>
      <BarraProgresso valor={progresso} cor={cat.cor} fina={compacto} />
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-suave">
        <span className="tabular-nums">{Math.round(progresso * 100)}% · {detalhe}</span>
        {meta.prazo && (
          <span className={`flex items-center gap-1 ${atrasada ? 'text-perigo' : ''}`}>
            <CalendarDays className="size-3.5" aria-hidden /> {formatarData(meta.prazo)}
            {atrasada && ' (atrasada)'}
          </span>
        )}
        {!compacto && <span>{STATUS_META.find((s) => s.id === meta.status)?.rotulo}</span>}
        {meta.tipoProgresso === 'numero' && filhas.length === 0 && meta.status !== 'concluida' && meta.atual < meta.alvo && (
          <button
            type="button"
            onClick={() => salvarMeta({ ...meta, atual: meta.atual + 1, status: meta.atual + 1 >= meta.alvo ? 'concluida' : meta.status === 'a_fazer' ? 'em_andamento' : meta.status }, meta.id)}
            className="ml-auto rounded-md border border-borda px-2 py-0.5 text-texto hover:bg-white/5"
            aria-label={`Somar 1 em ${meta.titulo}`}
          >
            +1
          </button>
        )}
      </div>
    </div>
  )
}

function FormMeta({ meta, paiId, todas, fechar, novaSubmeta }: { meta?: Meta; paiId: number | null; todas: Meta[]; fechar: () => void; novaSubmeta: (paiId: number) => void }) {
  const [d, setD] = useState<DadosMeta>(
    meta ?? { titulo: '', categoria: todas.find((m) => m.id === paiId)?.categoria ?? 'estudo', prazo: null, status: 'a_fazer', tipoProgresso: 'numero', atual: 0, alvo: 1, unidade: '', checklist: [], paiId },
  )
  const [novoItem, setNovoItem] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const muda = <K extends keyof DadosMeta>(k: K, v: DadosMeta[K]) => setD((x) => ({ ...x, [k]: v }))

  // Uma meta não pode ser "filha" dela mesma nem de uma descendente
  const descendentes = new Set<number>()
  if (meta?.id) {
    const fila = [meta.id]
    while (fila.length) {
      const id = fila.pop()!
      descendentes.add(id)
      fila.push(...todas.filter((m) => m.paiId === id).map((m) => m.id!))
    }
  }
  const possiveisPais = todas.filter((m) => !descendentes.has(m.id!))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const r = await salvarMeta(d, meta?.id)
    if (r.erro) setErro(r.erro)
    else fechar()
  }

  function adicionarItem() {
    if (!novoItem.trim()) return
    muda('checklist', [...d.checklist, { id: novoId(), texto: novoItem.trim(), feito: false }])
    setNovoItem('')
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3" noValidate>
      <Campo rotulo="Título" value={d.titulo} onChange={(e) => muda('titulo', e.target.value)} autoFocus maxLength={120} placeholder="Ex.: Ler 12 livros" />
      <div className="grid grid-cols-2 gap-3">
        <Selecao rotulo="Categoria" value={d.categoria} onChange={(e) => muda('categoria', e.target.value as CategoriaMeta)}>
          {Object.entries(CATEGORIAS_META).map(([id, c]) => <option key={id} value={id}>{c.rotulo}</option>)}
        </Selecao>
        <Selecao rotulo="Status" value={d.status} onChange={(e) => muda('status', e.target.value as StatusMeta)}>
          {STATUS_META.map((s) => <option key={s.id} value={s.id}>{s.rotulo}</option>)}
        </Selecao>
        <Campo rotulo="Prazo (opcional)" type="date" value={d.prazo ?? ''} onChange={(e) => muda('prazo', e.target.value || null)} />
        <Selecao rotulo="Submeta de" value={d.paiId ?? ''} onChange={(e) => muda('paiId', e.target.value ? Number(e.target.value) : null)}>
          <option value="">— nenhuma (meta principal) —</option>
          {possiveisPais.map((m) => <option key={m.id} value={m.id}>{m.titulo}</option>)}
        </Selecao>
      </div>

      <fieldset className="rounded-xl border border-borda p-3">
        <legend className="px-1 text-xs text-suave">Como medir o progresso</legend>
        <div className="mb-3 flex gap-4 text-sm">
          {(['numero', 'checklist'] as const).map((t) => (
            <label key={t} className="flex items-center gap-2">
              <input type="radio" name="tipo" checked={d.tipoProgresso === t} onChange={() => muda('tipoProgresso', t)} className="accent-azul" />
              {t === 'numero' ? 'Número' : 'Checklist'}
            </label>
          ))}
        </div>
        {d.tipoProgresso === 'numero' ? (
          <div className="grid grid-cols-3 gap-3">
            <Campo rotulo="Atual" type="number" inputMode="decimal" min={0} value={d.atual} onChange={(e) => muda('atual', Number(e.target.value))} />
            <Campo rotulo="Alvo" type="number" inputMode="decimal" min={0} value={d.alvo} onChange={(e) => muda('alvo', Number(e.target.value))} />
            <Campo rotulo="Unidade" value={d.unidade} onChange={(e) => muda('unidade', e.target.value)} placeholder="livros, kg…" maxLength={20} />
          </div>
        ) : (
          <div>
            <ul className="mb-2 flex flex-col gap-1">
              {d.checklist.map((item) => (
                <li key={item.id} className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={item.feito}
                    onChange={(e) => muda('checklist', d.checklist.map((i) => (i.id === item.id ? { ...i, feito: e.target.checked } : i)))}
                    className="size-4 accent-azul"
                    aria-label={item.texto}
                  />
                  <span className={`flex-1 text-sm ${item.feito ? 'text-suave line-through' : ''}`}>{item.texto}</span>
                  <button type="button" onClick={() => muda('checklist', d.checklist.filter((i) => i.id !== item.id))} aria-label={`Remover ${item.texto}`} className="p-1 text-suave hover:text-perigo">
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <div className="flex gap-2">
              <input
                value={novoItem}
                onChange={(e) => setNovoItem(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    adicionarItem()
                  }
                }}
                placeholder="Novo item e Enter"
                aria-label="Novo item do checklist"
                className="flex-1 rounded-lg border border-borda bg-black/40 px-3 py-2 text-sm"
              />
              <Botao onClick={adicionarItem}>Adicionar</Botao>
            </div>
          </div>
        )}
        {meta && todas.some((m) => m.paiId === meta.id) && (
          <p className="mt-2 text-xs text-suave">Esta meta tem submetas: o progresso dela é a média das submetas.</p>
        )}
      </fieldset>

      <Erro>{erro}</Erro>
      <div className="flex flex-wrap items-center gap-2">
        <Botao type="submit" variante="primario">Salvar</Botao>
        {meta && (
          <>
            <Botao onClick={() => novaSubmeta(meta.id!)}>
              <Plus className="size-4" aria-hidden /> Submeta
            </Botao>
            <Botao
              variante="perigo"
              className="ml-auto"
              onClick={async () => {
                const n = todas.filter((m) => m.paiId === meta.id).length
                if (window.confirm(`Apagar "${meta.titulo}"${n ? ' e todas as submetas' : ''}?`)) {
                  await apagarMeta(meta.id!)
                  fechar()
                }
              }}
            >
              <Trash2 className="size-4" aria-hidden /> Apagar
            </Botao>
          </>
        )}
      </div>
    </form>
  )
}
