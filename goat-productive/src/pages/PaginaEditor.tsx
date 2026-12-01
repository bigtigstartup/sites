import { lazy, Suspense, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { FilePlus, Star, Trash2 } from 'lucide-react'
import { db, type Pagina } from '../db/banco'
import { apagarPagina, atualizarPagina, caminhoAte, criarPagina, textoDosBlocos } from '../lib/paginas'
import { useAutoSalvar } from '../hooks/useAutoSalvar'
import type { EstadoSalvo } from '../components/EditorBlocos'
import { Botao, IndicadorSalvo } from '../components/ui'
import { useConfirmar } from '../components/Confirmar'

// O editor é pesado: só baixa quando uma página é aberta
const EditorBlocos = lazy(() => import('../components/EditorBlocos'))

const ICONES = ['📄', '📝', '📚', '💡', '🎯', '🎬', '💰', '🧠', '✅', '📌', '🗓️', '⭐']

export function PaginaEditor() {
  const id = Number(useParams().id)
  const pagina = useLiveQuery(() => db.paginas.get(id).then((p) => p ?? null), [id])
  // Enquanto troca de página, a consulta ainda pode devolver a página anterior:
  // mostramos "Carregando…" para você não digitar na página errada.
  if (pagina === undefined || (pagina && pagina.id !== id)) return <p className="text-suave">Carregando…</p>
  if (pagina === null)
    return (
      <p className="text-suave">
        Página não encontrada. <Link to="/paginas" className="text-azul underline">Ver páginas</Link>
      </p>
    )
  return <Conteudo key={pagina.id} inicial={pagina} />
}

function Conteudo({ inicial }: { inicial: Pagina }) {
  const navegar = useNavigate()
  const todas = useLiveQuery(() => db.paginas.toArray())
  const atual = todas?.find((p) => p.id === inicial.id) ?? inicial // favorito/ícone sempre atualizados
  const [titulo, setTitulo] = useState(inicial.titulo)
  const [estadoBlocos, setEstadoBlocos] = useState<EstadoSalvo>('salvo')
  const [escolhendoIcone, setEscolhendoIcone] = useState(false)
  const confirmar = useConfirmar()

  // Salvamento automático do título e do conteúdo
  const estadoTitulo = useAutoSalvar(titulo, (t) => atualizarPagina(inicial.id!, { titulo: t.trim() }), 400)
  const estado = estadoTitulo === 'erro' || estadoBlocos === 'erro' ? 'erro' : estadoTitulo === 'pendente' || estadoBlocos === 'pendente' ? 'pendente' : 'salvo'

  const caminho = todas ? caminhoAte(todas, inicial.id!).slice(0, -1) : []
  const filhas = (todas ?? []).filter((p) => p.paiId === inicial.id)

  return (
    <article className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
        <nav aria-label="Caminho" className="flex min-w-0 flex-wrap items-center gap-1 text-sm text-suave">
          <Link to="/paginas" className="hover:text-texto">Páginas</Link>
          {caminho.map((p) => (
            <span key={p.id} className="flex items-center gap-1">
              / <Link to={`/paginas/${p.id}`} className="max-w-40 truncate hover:text-texto">{p.icone} {p.titulo || 'Sem título'}</Link>
            </span>
          ))}
        </nav>
        <div className="flex items-center gap-1">
          <IndicadorSalvo estado={estado} />
          <button
            type="button"
            onClick={() => atualizarPagina(inicial.id!, { favorito: atual.favorito ? 0 : 1 })}
            aria-pressed={!!atual.favorito}
            aria-label={atual.favorito ? 'Tirar dos favoritos' : 'Favoritar'}
            className="rounded-lg p-2 text-suave hover:bg-white/5 hover:text-texto"
          >
            <Star className={`size-4 ${atual.favorito ? 'fill-yellow-300 text-yellow-300' : ''}`} aria-hidden />
          </button>
          <button
            type="button"
            onClick={async () => navegar(`/paginas/${await criarPagina(inicial.id!)}`)}
            aria-label="Nova subpágina"
            className="rounded-lg p-2 text-suave hover:bg-white/5 hover:text-texto"
          >
            <FilePlus className="size-4" aria-hidden />
          </button>
          <button
            type="button"
            onClick={async () => {
              if (await confirmar({ titulo: `Apagar "${titulo || 'Sem título'}"?`, mensagem: filhas.length ? 'Todas as subpáginas também serão apagadas.' : undefined })) {
                await apagarPagina(inicial.id!)
                navegar(inicial.paiId ? `/paginas/${inicial.paiId}` : '/paginas')
              }
            }}
            aria-label="Apagar página"
            className="rounded-lg p-2 text-suave hover:bg-perigo/10 hover:text-perigo"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <div className="relative mb-2">
        <button
          type="button"
          onClick={() => setEscolhendoIcone(!escolhendoIcone)}
          aria-label="Trocar ícone"
          aria-expanded={escolhendoIcone}
          className="rounded-lg p-1 text-4xl hover:bg-white/5"
        >
          {atual.icone || '📄'}
        </button>
        {escolhendoIcone && (
          <div className="vidro absolute z-20 mt-1 grid grid-cols-6 gap-1 p-2">
            {ICONES.map((ic) => (
              <button
                key={ic}
                type="button"
                onClick={() => {
                  atualizarPagina(inicial.id!, { icone: ic })
                  setEscolhendoIcone(false)
                }}
                className="rounded p-1.5 text-xl hover:bg-white/10"
              >
                {ic}
              </button>
            ))}
          </div>
        )}
      </div>

      <input
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        placeholder="Sem título"
        aria-label="Título da página"
        autoFocus={!inicial.titulo}
        className="mb-4 w-full bg-transparent text-3xl font-bold outline-none placeholder:text-suave/40 sm:text-4xl"
      />

      {filhas.length > 0 && (
        <ul className="mb-4 flex flex-wrap gap-2">
          {filhas.map((f) => (
            <li key={f.id}>
              <Link to={`/paginas/${f.id}`} className="flex items-center gap-1.5 rounded-lg border border-borda px-3 py-1.5 text-sm text-suave hover:bg-white/5 hover:text-texto">
                {f.icone} {f.titulo || 'Sem título'}
              </Link>
            </li>
          ))}
        </ul>
      )}

      <Suspense fallback={<p className="text-sm text-suave">Abrindo editor…</p>}>
        <EditorBlocos conteudo={inicial.conteudo} salvar={(b) => atualizarPagina(inicial.id!, { conteudo: b, texto: textoDosBlocos(b) })} aoEstado={setEstadoBlocos} />
      </Suspense>

      <div className="mt-10">
        <Botao variante="fantasma" onClick={async () => navegar(`/paginas/${await criarPagina(inicial.id!)}`)}>
          <FilePlus className="size-4" aria-hidden /> Adicionar subpágina
        </Botao>
      </div>
    </article>
  )
}
