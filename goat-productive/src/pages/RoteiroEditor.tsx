import { useState, type ChangeEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { ArrowDown, ArrowLeft, ArrowUp, ImagePlus, Plus, Trash2 } from 'lucide-react'
import { db, type Roteiro, type StatusRoteiro } from '../db/banco'
import { ETAPAS_ROTEIRO, TIPOS_NOTA, apagarRoteiro, atualizarRoteiro } from '../lib/roteiros'
import { imagemParaDataUrl } from '../lib/paginas'
import { novoId } from '../lib/util'
import { useAutoSalvar } from '../hooks/useAutoSalvar'
import { AreaTexto, Botao, Erro, IndicadorSalvo } from '../components/ui'

/*
  EDITOR DE ROTEIRO (template)
  Título · Ideia/gancho · Cenas · Notas de edição · Thumbnail · Status
  Tudo salva sozinho enquanto você digita.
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
  // key: se mudar de roteiro, o formulário recomeça do zero
  return <FormRoteiro key={roteiro.id} inicial={roteiro} />
}

type Dados = Omit<Roteiro, 'id' | 'ordem' | 'criadoEm' | 'atualizadoEm'>

function FormRoteiro({ inicial }: { inicial: Roteiro }) {
  const navegar = useNavigate()
  const [d, setD] = useState<Dados>({
    titulo: inicial.titulo,
    gancho: inicial.gancho,
    cenas: inicial.cenas,
    notasEdicao: inicial.notasEdicao,
    thumbnailIdeia: inicial.thumbnailIdeia,
    thumbnailImagem: inicial.thumbnailImagem,
    status: inicial.status,
  })
  const [erroImagem, setErroImagem] = useState<string | null>(null)
  const estado = useAutoSalvar(d, (v) => atualizarRoteiro(inicial.id!, v))
  const muda = <K extends keyof Dados>(k: K, v: Dados[K]) => setD((x) => ({ ...x, [k]: v }))

  // Cenas
  const mudaCena = (cid: string, campo: 'titulo' | 'texto', valor: string) =>
    muda('cenas', d.cenas.map((c) => (c.id === cid ? { ...c, [campo]: valor } : c)))
  const moverCena = (i: number, dir: -1 | 1) => {
    const lista = [...d.cenas]
    ;[lista[i], lista[i + dir]] = [lista[i + dir], lista[i]]
    muda('cenas', lista)
  }

  async function escolherImagem(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = ''
    if (!arquivo) return
    try {
      muda('thumbnailImagem', await imagemParaDataUrl(arquivo))
      setErroImagem(null)
    } catch (err) {
      setErroImagem((err as Error).message)
    }
  }

  return (
    <section className="mx-auto max-w-3xl">
      <div className="mb-4 flex items-center justify-between gap-3">
        <Link to="/roteiros" className="flex items-center gap-1 text-sm text-suave hover:text-texto">
          <ArrowLeft className="size-4" aria-hidden /> Roteiros
        </Link>
        <IndicadorSalvo estado={estado} />
      </div>

      <input
        value={d.titulo}
        onChange={(e) => muda('titulo', e.target.value)}
        placeholder="Título do vídeo"
        aria-label="Título do vídeo"
        autoFocus={!inicial.titulo}
        className="mb-4 w-full bg-transparent text-3xl font-semibold outline-none placeholder:text-suave/40"
      />

      <div className="mb-6 flex flex-wrap gap-1.5" role="group" aria-label="Etapa">
        {ETAPAS_ROTEIRO.map((e) => (
          <button
            key={e.id}
            type="button"
            onClick={() => muda('status', e.id as StatusRoteiro)}
            aria-pressed={d.status === e.id}
            className={`rounded-full border px-3 py-1 text-xs ${d.status === e.id ? 'border-azul bg-azul/15 text-texto' : 'border-borda text-suave hover:text-texto'}`}
          >
            {e.rotulo}
          </button>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        <div className="vidro p-5">
          <AreaTexto rotulo="💡 Ideia / gancho (os primeiros segundos)" value={d.gancho} onChange={(e) => muda('gancho', e.target.value)} placeholder="O que vai prender a pessoa logo no começo?" />
        </div>

        <div className="vidro p-5">
          <h2 className="mb-3 font-medium">🎬 Roteiro por cenas</h2>
          <ol className="flex flex-col gap-3">
            {d.cenas.map((c, i) => (
              <li key={c.id} className="rounded-xl border border-borda bg-black/20 p-3">
                <div className="mb-2 flex items-center gap-2">
                  <span className="text-xs text-suave tabular-nums">{i + 1}.</span>
                  <input
                    value={c.titulo}
                    onChange={(e) => mudaCena(c.id, 'titulo', e.target.value)}
                    aria-label={`Título da cena ${i + 1}`}
                    className="min-w-0 flex-1 bg-transparent text-sm font-medium outline-none"
                  />
                  <button type="button" disabled={i === 0} onClick={() => moverCena(i, -1)} aria-label="Subir cena" className="p-1 text-suave hover:text-texto disabled:opacity-30">
                    <ArrowUp className="size-4" aria-hidden />
                  </button>
                  <button type="button" disabled={i === d.cenas.length - 1} onClick={() => moverCena(i, 1)} aria-label="Descer cena" className="p-1 text-suave hover:text-texto disabled:opacity-30">
                    <ArrowDown className="size-4" aria-hidden />
                  </button>
                  <button type="button" onClick={() => muda('cenas', d.cenas.filter((x) => x.id !== c.id))} aria-label="Apagar cena" className="p-1 text-suave hover:text-perigo">
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </div>
                <textarea
                  value={c.texto}
                  onChange={(e) => mudaCena(c.id, 'texto', e.target.value)}
                  aria-label={`Texto da cena ${i + 1}`}
                  placeholder="O que é falado / mostrado nessa cena"
                  className="min-h-20 w-full resize-y rounded-lg border border-borda bg-black/40 px-3 py-2 text-sm leading-relaxed outline-none focus:border-azul"
                />
              </li>
            ))}
          </ol>
          <Botao className="mt-3" onClick={() => muda('cenas', [...d.cenas, { id: novoId(), titulo: `Cena ${d.cenas.length + 1}`, texto: '' }])}>
            <Plus className="size-4" aria-hidden /> Cena
          </Botao>
        </div>

        <div className="vidro p-5">
          <h2 className="mb-3 font-medium">✂️ Notas de edição</h2>
          <ul className="flex flex-col gap-2">
            {d.notasEdicao.map((n) => (
              <li key={n.id} className="flex items-start gap-2">
                <select
                  value={n.tipo}
                  onChange={(e) => muda('notasEdicao', d.notasEdicao.map((x) => (x.id === n.id ? { ...x, tipo: e.target.value as keyof typeof TIPOS_NOTA } : x)))}
                  aria-label="Tipo de nota"
                  className="rounded-lg border border-borda bg-[#111] px-2 py-2 text-sm"
                >
                  {Object.entries(TIPOS_NOTA).map(([t, r]) => <option key={t} value={t}>{r}</option>)}
                </select>
                <input
                  value={n.texto}
                  onChange={(e) => muda('notasEdicao', d.notasEdicao.map((x) => (x.id === n.id ? { ...x, texto: e.target.value } : x)))}
                  aria-label="Nota de edição"
                  placeholder="Ex.: zoom na cara no 0:45"
                  className="min-w-0 flex-1 rounded-lg border border-borda bg-black/40 px-3 py-2 text-sm"
                />
                <button type="button" onClick={() => muda('notasEdicao', d.notasEdicao.filter((x) => x.id !== n.id))} aria-label="Apagar nota" className="p-2 text-suave hover:text-perigo">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
          <div className="mt-3 flex flex-wrap gap-2">
            {Object.entries(TIPOS_NOTA).map(([t, r]) => (
              <Botao key={t} onClick={() => muda('notasEdicao', [...d.notasEdicao, { id: novoId(), tipo: t as keyof typeof TIPOS_NOTA, texto: '' }])}>
                + {r}
              </Botao>
            ))}
          </div>
        </div>

        <div className="vidro p-5">
          <h2 className="mb-3 font-medium">🖼️ Thumbnail</h2>
          <AreaTexto rotulo="Ideia da thumbnail" value={d.thumbnailIdeia} onChange={(e) => muda('thumbnailIdeia', e.target.value)} placeholder="Texto grande, expressão, cores…" />
          <div className="mt-3">
            {d.thumbnailImagem ? (
              <div className="relative">
                <img src={d.thumbnailImagem} alt="Thumbnail do vídeo" className="aspect-video w-full rounded-xl border border-borda object-cover" />
                <Botao variante="perigo" className="mt-2" onClick={() => muda('thumbnailImagem', null)}>
                  <Trash2 className="size-4" aria-hidden /> Remover imagem
                </Botao>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-borda p-6 text-sm text-suave hover:bg-white/5">
                <ImagePlus className="size-5" aria-hidden /> Enviar imagem (até 3 MB)
                <input type="file" accept="image/*" className="sr-only" onChange={escolherImagem} />
              </label>
            )}
            <Erro>{erroImagem}</Erro>
          </div>
        </div>

        <div className="flex justify-end">
          <Botao
            variante="perigo"
            onClick={async () => {
              if (window.confirm('Apagar este roteiro?')) {
                await apagarRoteiro(inicial.id!)
                navegar('/roteiros')
              }
            }}
          >
            <Trash2 className="size-4" aria-hidden /> Apagar roteiro
          </Botao>
        </div>
      </div>
    </section>
  )
}

