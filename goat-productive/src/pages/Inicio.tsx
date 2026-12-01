import { useEffect } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, Plus } from 'lucide-react'
import { db } from '../db/banco'
import { CartaoHoras } from '../components/CartaoHoras'
import { Foguinho } from '../components/Foguinho'
import { BarraProgresso } from '../components/ui'
import { useHoras } from '../hooks/useHoras'
import { garantirCategoriasIniciais } from '../lib/horas'
import { metasEmDestaque } from '../lib/metas'
import { guardadoPorMeta, lerSaldo } from '../lib/financas'
import { criarPagina } from '../lib/paginas'
import { ETAPAS_ROTEIRO } from '../lib/roteiros'
import { formatarReais } from '../lib/util'
import { CartaoMeta } from './Metas'

/*
  INÍCIO (Dashboard)
  1. Metas ativas em destaque
  2. Foguinho + horas de hoje
  3. Dinheiro · páginas recentes · roteiros
*/
export function Inicio() {
  useEffect(() => {
    garantirCategoriasIniciais()
  }, [])
  const dados = useHoras()
  const metas = useLiveQuery(() => db.metas.toArray())

  // Usa o "agora" que se atualiza sozinho, assim a data vira à meia-noite
  const dataHoje = new Date(dados?.agora ?? 0).toLocaleDateString('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' })
  const destaque = metas ? metasEmDestaque(metas) : []

  return (
    <section>
      <header className="mb-5">
        <h1 className="text-2xl font-semibold">Início</h1>
        {dados && <p className="text-sm text-suave first-letter:uppercase">{dataHoje}</p>}
      </header>

      {/* 1. Metas em destaque */}
      <div className="mb-4">
        <TituloBloco titulo="Metas ativas" link="/metas" />
        {metas && destaque.length === 0 ? (
          <Link to="/metas" className="vidro flex items-center gap-2 p-4 text-sm text-suave hover:text-texto">
            <Plus className="size-4" aria-hidden /> Crie sua primeira meta
          </Link>
        ) : (
          <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {destaque.map((m) => <CartaoMeta key={m.id} meta={m} todas={metas!} compacto />)}
          </div>
        )}
      </div>

      {/* 2. Foguinho + horas */}
      {!dados ? (
        <p className="text-suave">Carregando…</p>
      ) : (
        <div className="mb-4 grid gap-4 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)] lg:items-start">
          <div className="flex flex-col gap-4">
            <Foguinho {...dados.foguinho} />
            <CartaoDinheiro />
          </div>
          <CartaoHoras dados={dados} />
        </div>
      )}

      {/* 3. Atalhos */}
      <div className="grid gap-4 md:grid-cols-2">
        <PaginasRecentes />
        <ResumoRoteiros />
      </div>
    </section>
  )
}

function TituloBloco({ titulo, link }: { titulo: string; link: string }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <h2 className="text-sm font-medium tracking-wide text-suave uppercase">{titulo}</h2>
      <Link to={link} className="flex items-center gap-1 text-xs text-suave hover:text-texto">
        Ver tudo <ArrowRight className="size-3.5" aria-hidden />
      </Link>
    </div>
  )
}

function CartaoDinheiro() {
  const saldo = useLiveQuery(() => lerSaldo().then((s) => s ?? null))
  const metas = useLiveQuery(() => db.metasFinanceiras.toArray())
  const aportes = useLiveQuery(() => db.aportes.toArray())
  if (saldo === undefined || !metas || !aportes) return null
  const guardado = guardadoPorMeta(aportes)

  return (
    <section className="vidro p-5" aria-label="Dinheiro">
      <TituloBloco titulo="Dinheiro" link="/financas" />
      <p className="text-xs text-suave">Saldo atual</p>
      <p className="mb-3 text-2xl font-semibold tabular-nums">{saldo ? formatarReais(saldo.centavos) : '—'}</p>
      {metas.length === 0 ? (
        <Link to="/financas" className="text-sm text-suave hover:text-texto">+ Criar meta financeira</Link>
      ) : (
        <ul className="flex flex-col gap-3">
          {metas.slice(0, 3).map((m) => {
            const g = guardado[m.id!] ?? 0
            return (
              <li key={m.id}>
                <div className="mb-1 flex justify-between gap-2 text-sm">
                  <span className="truncate">{m.nome}</span>
                  <span className="shrink-0 text-suave tabular-nums">
                    {formatarReais(g)} / {formatarReais(m.alvoCentavos)}
                  </span>
                </div>
                <BarraProgresso valor={g / m.alvoCentavos} cor="var(--color-sucesso)" fina />
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}

function PaginasRecentes() {
  const recentes = useLiveQuery(() => db.paginas.orderBy('atualizadaEm').reverse().limit(5).toArray())
  const navegar = useNavigate()
  if (!recentes) return null
  return (
    <section className="vidro p-5" aria-label="Páginas recentes">
      <TituloBloco titulo="Páginas recentes" link="/paginas" />
      <ul className="-mx-2">
        {recentes.map((p) => (
          <li key={p.id}>
            <Link to={`/paginas/${p.id}`} className="flex items-center gap-2 rounded-lg px-2 py-1.5 text-sm hover:bg-white/5">
              <span>{p.icone || '📄'}</span>
              <span className="truncate">{p.titulo || 'Sem título'}</span>
            </Link>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={async () => navegar(`/paginas/${await criarPagina()}`)}
            className="flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm text-suave hover:bg-white/5 hover:text-texto"
          >
            <Plus className="size-4" aria-hidden /> Nova página
          </button>
        </li>
      </ul>
    </section>
  )
}

function ResumoRoteiros() {
  const roteiros = useLiveQuery(() => db.roteiros.toArray())
  if (!roteiros) return null
  return (
    <section className="vidro p-5" aria-label="Roteiros">
      <TituloBloco titulo="Roteiros" link="/roteiros" />
      <ul className="grid grid-cols-5 gap-2 text-center">
        {ETAPAS_ROTEIRO.map((e) => (
          <li key={e.id} className="rounded-lg border border-borda bg-black/20 px-1 py-2">
            <p className="text-xl font-semibold tabular-nums">{roteiros.filter((r) => r.status === e.id).length}</p>
            <p className="truncate text-[11px] text-suave">{e.rotulo}</p>
          </li>
        ))}
      </ul>
    </section>
  )
}
