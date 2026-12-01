import { useLiveQuery } from 'dexie-react-hooks'
import { useNavigate } from 'react-router-dom'
import { Plus } from 'lucide-react'
import { db, type Roteiro, type StatusRoteiro } from '../db/banco'
import { ETAPAS_ROTEIRO, atualizarRoteiro, criarRoteiro, primeiraImagem } from '../lib/roteiros'
import { Kanban } from '../components/Kanban'
import { Botao, Cabecalho } from '../components/ui'

/*
  ROTEIROS — quadro Ideia → Roteiro → Gravação → Edição → Postado
  Arraste os cartões entre as colunas. Clique para abrir o roteiro.
*/
export function Roteiros() {
  const roteiros = useLiveQuery(() => db.roteiros.orderBy('ordem').toArray())
  const navegar = useNavigate()

  async function novo(status: StatusRoteiro = 'ideia') {
    const id = await criarRoteiro('', status)
    navegar(`/roteiros/${id}`)
  }

  if (!roteiros) return <p className="text-suave">Carregando…</p>

  return (
    <section>
      <Cabecalho
        titulo="Roteiros"
        subtitulo={`${roteiros.filter((r) => r.status !== 'postado').length} em produção · ${roteiros.filter((r) => r.status === 'postado').length} postados`}
        acoes={
          <Botao variante="primario" onClick={() => novo()}>
            <Plus className="size-4" aria-hidden /> Novo roteiro
          </Botao>
        }
      />
      <Kanban<StatusRoteiro, Roteiro>
        colunas={ETAPAS_ROTEIRO}
        itens={roteiros}
        statusDe={(r) => r.status}
        rotuloDe={(r) => r.titulo || 'Sem título'}
        aoMover={(id, status) => atualizarRoteiro(id, { status })}
        renderCartao={(r) => <CartaoRoteiro roteiro={r} abrir={() => navegar(`/roteiros/${r.id}`)} />}
        rodapeColuna={(status) => (
          <button type="button" onClick={() => novo(status)} className="mt-auto flex items-center gap-1 rounded-lg px-2 py-1.5 text-xs text-suave hover:bg-white/5 hover:text-texto">
            <Plus className="size-3.5" aria-hidden /> Adicionar
          </button>
        )}
      />
    </section>
  )
}

function CartaoRoteiro({ roteiro: r, abrir }: { roteiro: Roteiro; abrir: () => void }) {
  const capa = primeiraImagem(r.conteudo) // a primeira imagem do roteiro vira a capa
  return (
    <div className="vidro overflow-hidden rounded-xl">
      {capa && <img src={capa} alt="" className="aspect-video w-full object-cover" />}
      <div className="p-3">
        <button type="button" onClick={abrir} className="text-left text-sm font-medium hover:underline">
          {r.titulo || 'Sem título'}
        </button>
        {r.texto && <p className="mt-1 line-clamp-3 text-xs text-suave">{r.texto}</p>}
      </div>
    </div>
  )
}
