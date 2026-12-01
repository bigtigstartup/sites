import { lazy, Suspense, useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowLeft, Trash2 } from 'lucide-react'
import { db, type Roteiro, type StatusRoteiro } from '../db/banco'
import { ETAPAS_ROTEIRO, apagarRoteiro, atualizarRoteiro } from '../lib/roteiros'
import { textoDosBlocos } from '../lib/paginas'
import { useAutoSalvar } from '../hooks/useAutoSalvar'
import type { EstadoSalvo } from '../components/EditorBlocos'
import { IndicadorSalvo } from '../components/ui'
import { useConfirmar } from '../components/Confirmar'

// Mesmo editor das Páginas (carrega só quando abre um roteiro)
const EditorBlocos = lazy(() => import('../components/EditorBlocos'))

/*
  ROTEIRO = UMA PÁGINA LIVRE
  Título, etapa no quadro e um espaço grande para escrever tudo do seu jeito.
  Digite "/" para títulos, listas, checklist, imagens (thumbnail), divisórias…
  Tudo salva sozinho.
*/
export function RoteiroEditor() {
  const id = Number(useParams().id)
  const roteiro = useLiveQuery(() => db.roteiros.get(id).then((r) => r ?? null), [id])
  // Durante a troca de roteiro, não mostra o anterior (evita digitar no errado)
  if (roteiro === undefined || (roteiro && roteiro.id !== id)) return <p className="text-suave">Carregando…</p>
  if (roteiro === null)
    return (
      <p className="text-suave">
        Roteiro não encontrado. <Link to="/roteiros" className="text-azul underline">Voltar</Link>
      </p>
    )
  return <FormRoteiro key={roteiro.id} inicial={roteiro} />
}

function FormRoteiro({ inicial }: { inicial: Roteiro }) {
  const navegar = useNavigate()
  const [titulo, setTitulo] = useState(inicial.titulo)
  const [status, setStatus] = useState<StatusRoteiro>(inicial.status)
  const [estadoBlocos, setEstadoBlocos] = useState<EstadoSalvo>('salvo')
  const confirmar = useConfirmar()

  const estadoTitulo = useAutoSalvar(titulo, (t) => atualizarRoteiro(inicial.id!, { titulo: t.trim() }), 400)
  const estado = estadoTitulo === 'erro' || estadoBlocos === 'erro' ? 'erro' : estadoTitulo === 'pendente' || estadoBlocos === 'pendente' ? 'pendente' : 'salvo'

  function mudarStatus(s: StatusRoteiro) {
    setStatus(s)
    atualizarRoteiro(inicial.id!, { status: s })
  }

  return (
    <article className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/roteiros" className="flex items-center gap-1 text-sm text-suave hover:text-texto">
          <ArrowLeft className="size-4" aria-hidden /> Roteiros
        </Link>
        <div className="flex items-center gap-1">
          <IndicadorSalvo estado={estado} />
          <button
            type="button"
            onClick={async () => {
              if (await confirmar({ titulo: `Apagar o roteiro "${titulo || 'Sem título'}"?` })) {
                await apagarRoteiro(inicial.id!)
                navegar('/roteiros')
              }
            }}
            aria-label="Apagar roteiro"
            className="rounded-lg p-2 text-suave hover:bg-perigo/10 hover:text-perigo"
          >
            <Trash2 className="size-4" aria-hidden />
          </button>
        </div>
      </div>

      <input
        value={titulo}
        onChange={(e) => setTitulo(e.target.value)}
        placeholder="Título do vídeo"
        aria-label="Título do vídeo"
        autoFocus={!inicial.titulo}
        className="mb-3 w-full bg-transparent text-3xl font-bold outline-none placeholder:text-suave/40 sm:text-4xl"
      />

      <div className="mb-6 flex flex-wrap gap-1.5" role="group" aria-label="Etapa">
        {ETAPAS_ROTEIRO.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => mudarStatus(e.id)}
            aria-pressed={status === e.id}
            className={`rounded-full border px-3 py-1 text-xs ${status === e.id ? 'border-azul bg-azul/15 text-texto' : 'border-borda text-suave hover:text-texto'}`}
          >
            {e.rotulo}
          </button>
        ))}
      </div>

      {/* Área grande de escrita livre */}
      <div className="min-h-[60dvh]">
        <Suspense fallback={<p className="text-sm text-suave">Abrindo editor…</p>}>
          <EditorBlocos conteudo={inicial.conteudo} salvar={(b) => atualizarRoteiro(inicial.id!, { conteudo: b, texto: textoDosBlocos(b) })} aoEstado={setEstadoBlocos} />
        </Suspense>
      </div>
    </article>
  )
}
