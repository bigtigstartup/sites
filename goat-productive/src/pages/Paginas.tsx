import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate } from 'react-router-dom'
import { Plus, Search, Star } from 'lucide-react'
import { db } from '../db/banco'
import { buscarPaginas, criarPagina } from '../lib/paginas'
import { ArvorePaginas } from '../components/ArvorePaginas'
import { Botao, Cabecalho } from '../components/ui'

/*
  PÁGINAS — busca, favoritos, recentes e a árvore completa.
*/
export function Paginas() {
  const paginas = useLiveQuery(() => db.paginas.toArray())
  const [termo, setTermo] = useState('')
  const navegar = useNavigate()

  async function nova() {
    navegar(`/paginas/${await criarPagina()}`)
  }

  if (!paginas) return <p className="text-suave">Carregando…</p>
  const resultados = buscarPaginas(paginas, termo)
  const favoritas = paginas.filter((p) => p.favorito === 1)
  const recentes = [...paginas].sort((a, b) => b.atualizadaEm - a.atualizadaEm).slice(0, 6)
  const item = (p: (typeof paginas)[number]) => (
    <li key={p.id}>
      <Link to={`/paginas/${p.id}`} className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm hover:bg-white/5">
        <span>{p.icone || '📄'}</span>
        <span className="truncate">{p.titulo || 'Sem título'}</span>
        <span className="ml-auto shrink-0 text-xs text-suave">{new Date(p.atualizadaEm).toLocaleDateString('pt-BR')}</span>
      </Link>
    </li>
  )

  return (
    <section>
      <Cabecalho
        titulo="Páginas"
        subtitulo={`${paginas.length} ${paginas.length === 1 ? 'página' : 'páginas'}`}
        acoes={
          <Botao variante="primario" onClick={nova}>
            <Plus className="size-4" aria-hidden /> Nova página
          </Botao>
        }
      />

      <label className="vidro mb-4 flex items-center gap-2 px-4 py-2.5">
        <Search className="size-4 text-suave" aria-hidden />
        <input
          type="search"
          value={termo}
          onChange={(e) => setTermo(e.target.value)}
          placeholder="Buscar por título ou conteúdo…"
          aria-label="Buscar páginas"
          className="w-full bg-transparent text-sm outline-none placeholder:text-suave/60"
        />
      </label>

      {termo.trim() ? (
        <div className="vidro p-3">
          <p className="px-3 pb-2 text-xs text-suave">{resultados.length} resultado(s)</p>
          <ul>{resultados.map(item)}</ul>
        </div>
      ) : paginas.length === 0 ? (
        <div className="vidro p-8 text-center">
          <p className="mb-3 text-suave">Nenhuma página ainda. Crie sua primeira anotação.</p>
          <Botao variante="primario" onClick={nova}>
            <Plus className="size-4" aria-hidden /> Criar página
          </Botao>
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="vidro p-3">
            <h2 className="px-3 pb-2 text-sm font-medium">Todas as páginas</h2>
            <ArvorePaginas />
          </div>
          <div className="flex flex-col gap-4">
            {favoritas.length > 0 && (
              <div className="vidro p-3">
                <h2 className="flex items-center gap-1.5 px-3 pb-2 text-sm font-medium">
                  <Star className="size-4 fill-current text-yellow-300" aria-hidden /> Favoritas
                </h2>
                <ul>{favoritas.map(item)}</ul>
              </div>
            )}
            <div className="vidro p-3">
              <h2 className="px-3 pb-2 text-sm font-medium">Recentes</h2>
              <ul>{recentes.map(item)}</ul>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
