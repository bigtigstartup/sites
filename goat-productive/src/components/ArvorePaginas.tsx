import { useState } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { NavLink, useNavigate } from 'react-router-dom'
import { ChevronRight, Plus } from 'lucide-react'
import { db } from '../db/banco'
import { criarPagina, montarArvore, type NoArvore } from '../lib/paginas'

/*
  ÁRVORE DE PÁGINAS (barra lateral e tela de Páginas)
  Clique na setinha para abrir/fechar as subpáginas.
  O "+" ao lado cria uma subpágina.
*/

const CHAVE_ABERTAS = 'goat-arvore-abertas'

function lerAbertas(): Set<number> {
  try {
    return new Set(JSON.parse(localStorage.getItem(CHAVE_ABERTAS) ?? '[]'))
  } catch {
    return new Set()
  }
}

export function ArvorePaginas({ compacta = false }: { compacta?: boolean }) {
  const paginas = useLiveQuery(() => db.paginas.toArray())
  const [abertas, setAbertas] = useState(lerAbertas)
  const navegar = useNavigate()

  function alternar(id: number) {
    const nova = new Set(abertas)
    if (nova.has(id)) nova.delete(id)
    else nova.add(id)
    setAbertas(nova)
    try {
      localStorage.setItem(CHAVE_ABERTAS, JSON.stringify([...nova]))
    } catch {
      /* ok */
    }
  }

  async function novaSub(paiId: number) {
    const id = await criarPagina(paiId)
    if (!abertas.has(paiId)) alternar(paiId)
    navegar(`/paginas/${id}`)
  }

  if (!paginas) return null
  const arvore = montarArvore(paginas)
  if (arvore.length === 0) return compacta ? <p className="px-3 text-xs text-suave/70">Nenhuma página ainda.</p> : null

  const renderNo = (no: NoArvore, nivel: number) => {
    const id = no.pagina.id!
    const temFilhas = no.filhas.length > 0
    const aberta = abertas.has(id)
    return (
      <li key={id}>
        <div className="group flex items-center rounded-lg hover:bg-white/5" style={{ paddingLeft: nivel * 12 }}>
          <button
            type="button"
            onClick={() => alternar(id)}
            aria-label={aberta ? 'Fechar subpáginas' : 'Abrir subpáginas'}
            aria-expanded={aberta}
            className={`grid size-6 shrink-0 place-items-center rounded text-suave hover:text-texto ${temFilhas ? '' : 'invisible'}`}
          >
            <ChevronRight className={`size-3.5 transition ${aberta ? 'rotate-90' : ''}`} aria-hidden />
          </button>
          <NavLink
            to={`/paginas/${id}`}
            className={({ isActive }) => `min-w-0 flex-1 truncate py-1.5 pr-1 text-sm ${isActive ? 'text-texto' : 'text-suave group-hover:text-texto'}`}
          >
            <span className="mr-1.5">{no.pagina.icone || '📄'}</span>
            {no.pagina.titulo || 'Sem título'}
          </NavLink>
          <button
            type="button"
            onClick={() => novaSub(id)}
            aria-label={`Nova subpágina em ${no.pagina.titulo || 'Sem título'}`}
            className="grid size-6 shrink-0 place-items-center rounded text-suave opacity-100 hover:text-texto md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100"
          >
            <Plus className="size-3.5" aria-hidden />
          </button>
        </div>
        {temFilhas && aberta && <ul>{no.filhas.map((f) => renderNo(f, nivel + 1))}</ul>}
      </li>
    )
  }

  return <ul className="flex flex-col">{arvore.map((no) => renderNo(no, 0))}</ul>
}
