import { useState, type FormEvent } from 'react'
import { ChevronDown, Pause, Pencil, Play, Plus, SlidersHorizontal, Trash2, X } from 'lucide-react'
import type { Categoria, Sessao } from '../db/banco'
import { apagarSessao, editarSessao, iniciarCronometro, lancarIntervalo, lancarTempo, lerHorario, pausarCronometro } from '../lib/horas'
import { chaveDia, formatarCronometro, formatarDuracao, inicioDoDia, rotuloRapido, UM_MINUTO } from '../lib/tempo'
import type { useHoras } from '../hooks/useHoras'
import { AnelProgresso } from './AnelProgresso'
import { Modal } from './ui'
import { PersonalizarHoras } from './PersonalizarHoras'
import { useConfirmar } from './Confirmar'

/*
  QUADRINHO "HORAS DE HOJE"
  - Anel com o total feito / meta do dia.
  - Uma linha por categoria: play/pause e "+" para lançar tempo.
  - "Personalizar": metas só de hoje, botões rápidos e categorias.
  - Registros de hoje: editar (categoria e horários) ou apagar.
*/

type Dados = NonNullable<ReturnType<typeof useHoras>>

const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

export function CartaoHoras({ dados }: { dados: Dados }) {
  const { categorias, segundosHoje, rodando, hoje, sessoesHoje, agora, metaHoje, especialHoje, botoesRapidos } = dados
  const [aberta, setAberta] = useState<number | null>(null) // categoria com painel "+" aberto
  const [personalizando, setPersonalizando] = useState(false)

  const metaTotalSeg = categorias.reduce((soma, c) => soma + metaHoje[c.id!] * 60, 0)
  // Para o total, cada categoria conta só até a própria meta (passar numa não compensa a outra)
  const feitoNaMetaSeg = categorias.reduce((soma, c) => soma + Math.min(segundosHoje[c.id!] ?? 0, metaHoje[c.id!] * 60), 0)
  const feitoTotalSeg = Object.values(segundosHoje).reduce((a, b) => a + b, 0)
  const faltaSeg = Math.max(0, metaTotalSeg - feitoNaMetaSeg)

  return (
    <section className="vidro p-5" aria-labelledby="titulo-horas">
      <div className="mb-4 flex items-center justify-between gap-2">
        <h2 id="titulo-horas" className="text-lg font-medium">Horas de hoje</h2>
        <button
          type="button"
          onClick={() => setPersonalizando(true)}
          className="flex items-center gap-1.5 rounded-lg border border-borda px-2.5 py-1.5 text-xs text-suave hover:bg-white/5 hover:text-texto"
        >
          <SlidersHorizontal className="size-3.5" aria-hidden /> Personalizar
        </button>
      </div>

      <div className="mb-5 flex items-center gap-5">
        <AnelProgresso valor={metaTotalSeg ? feitoNaMetaSeg / metaTotalSeg : 0} tamanho={112}>
          <div>
            <p className="text-lg font-semibold tabular-nums">{formatarDuracao(feitoTotalSeg)}</p>
            <p className="text-[11px] text-suave">feitas</p>
          </div>
        </AnelProgresso>
        <dl className="grid grid-cols-1 gap-1 text-sm">
          <div className="flex gap-2"><dt className="w-14 text-suave">Feitas</dt><dd className="tabular-nums">{formatarDuracao(feitoTotalSeg)}</dd></div>
          <div className="flex gap-2"><dt className="w-14 text-suave">Meta</dt><dd className="tabular-nums">{metaTotalSeg ? formatarDuracao(metaTotalSeg) : 'folga'}</dd></div>
          <div className="flex gap-2"><dt className="w-14 text-suave">Falta</dt><dd className={`tabular-nums ${faltaSeg === 0 && metaTotalSeg ? 'text-sucesso' : ''}`}>{metaTotalSeg ? (faltaSeg ? formatarDuracao(faltaSeg) : 'nada! ✓') : '—'}</dd></div>
        </dl>
      </div>

      {categorias.length === 0 ? (
        <p className="text-sm text-suave">
          Nenhuma categoria.{' '}
          <button type="button" onClick={() => setPersonalizando(true)} className="text-azul underline">Crie uma</button>.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {categorias.map((c) => (
            <LinhaCategoria
              key={c.id}
              categoria={c}
              segundos={segundosHoje[c.id!] ?? 0}
              metaMin={metaHoje[c.id!]}
              soHoje={especialHoje[c.id!] !== undefined}
              rodando={rodando?.categoriaId === c.id ? rodando : undefined}
              agora={agora}
              hoje={hoje}
              botoes={botoesRapidos}
              painelAberto={aberta === c.id}
              alternarPainel={() => setAberta(aberta === c.id ? null : c.id!)}
            />
          ))}
        </ul>
      )}

      <RegistrosDeHoje sessoes={sessoesHoje} categorias={categorias} agora={agora} />

      <Modal aberto={personalizando} aoFechar={() => setPersonalizando(false)} titulo="Personalizar horas">
        <PersonalizarHoras dados={dados} />
      </Modal>
    </section>
  )
}

function LinhaCategoria(props: {
  categoria: Categoria
  segundos: number
  metaMin: number
  soHoje: boolean
  rodando?: Sessao
  agora: number
  hoje: string
  botoes: number[]
  painelAberto: boolean
  alternarPainel: () => void
}) {
  const { categoria: c, segundos, metaMin, rodando, agora } = props
  const progresso = metaMin ? Math.min(1, segundos / (metaMin * 60)) : 0
  const bateu = metaMin > 0 && segundos >= metaMin * 60

  return (
    <li className="rounded-xl border border-borda bg-black/20 p-3">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={() => (rodando ? pausarCronometro() : iniciarCronometro(c.id!))}
          aria-label={rodando ? `Pausar ${c.nome}` : `Iniciar ${c.nome}`}
          aria-pressed={!!rodando}
          className="grid size-10 shrink-0 place-items-center rounded-full border transition hover:brightness-125"
          style={{ borderColor: c.cor, background: rodando ? c.cor : 'transparent' }}
        >
          {rodando ? <Pause className="size-4 text-black" aria-hidden /> : <Play className="size-4" style={{ color: c.cor }} aria-hidden />}
        </button>

        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <span className="truncate font-medium">{c.nome}</span>
            <span className={`text-sm tabular-nums ${bateu ? 'text-sucesso' : 'text-suave'}`}>
              {formatarDuracao(segundos)}
              {metaMin > 0 && ` / ${formatarDuracao(metaMin * 60)}`}
              {bateu && ' ✓'}
            </span>
          </div>
          {metaMin > 0 && (
            <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/8">
              <div className="h-full rounded-full" style={{ width: `${progresso * 100}%`, background: c.cor, transition: 'width 0.8s ease' }} />
            </div>
          )}
          {(rodando || props.soHoje) && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-suave">
              {rodando && (
                <>
                  <span className="pulsando inline-block size-1.5 rounded-full" style={{ background: c.cor }} />
                  Rodando · <span className="tabular-nums">{formatarCronometro((agora - rodando.inicio) / 1000)}</span>
                </>
              )}
              {props.soHoje && <span className="rounded bg-white/8 px-1.5 py-0.5 text-[10px]">meta só de hoje</span>}
            </p>
          )}
        </div>

        <button
          type="button"
          onClick={props.alternarPainel}
          aria-expanded={props.painelAberto}
          aria-label={`Lançar tempo em ${c.nome}`}
          className="grid size-9 shrink-0 place-items-center rounded-lg text-suave hover:bg-white/5 hover:text-texto"
        >
          {props.painelAberto ? <X className="size-4" aria-hidden /> : <Plus className="size-4" aria-hidden />}
        </button>
      </div>

      {props.painelAberto && <PainelLancar categoria={c} hoje={props.hoje} botoes={props.botoes} fechar={props.alternarPainel} />}
    </li>
  )
}

const ESTILO_INPUT = 'mt-1 block rounded-lg border border-borda bg-black/40 px-2 py-1.5 text-sm text-texto [color-scheme:dark]'

/** Botões rápidos + formulário por duração OU por horário (das… às…). */
function PainelLancar({ categoria, hoje, botoes, fechar }: { categoria: Categoria; hoje: string; botoes: number[]; fechar: () => void }) {
  const [modo, setModo] = useState<'duracao' | 'horario'>('duracao')
  const [horas, setHoras] = useState('')
  const [minutos, setMinutos] = useState('')
  const [de, setDe] = useState('')
  const [ate, setAte] = useState('')
  const [dia, setDia] = useState(hoje)
  const [erro, setErro] = useState<string | null>(null)

  async function resultado(problema: string | null) {
    if (problema) setErro(problema)
    else fechar()
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    if (modo === 'duracao') lancarTempo(categoria.id!, (Number(horas) || 0) * 60 + (Number(minutos) || 0), dia).then(resultado)
    else lancarIntervalo(categoria.id!, dia, de, ate).then(resultado)
  }

  const idBase = `lancar-${categoria.id}`
  return (
    <div className="mt-3 border-t border-borda pt-3">
      <div className="mb-3 flex flex-wrap gap-2">
        {botoes.map((m) => (
          <button key={m} type="button" onClick={() => lancarTempo(categoria.id!, m).then(resultado)} className="rounded-full border border-borda px-3 py-1.5 text-sm hover:bg-white/5">
            {rotuloRapido(m)}
          </button>
        ))}
      </div>

      <div className="mb-2 flex gap-1 text-xs" role="group" aria-label="Como lançar">
        {(['duracao', 'horario'] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setModo(m)}
            aria-pressed={modo === m}
            className={`rounded-md px-2.5 py-1 ${modo === m ? 'bg-white/10 text-texto' : 'text-suave hover:text-texto'}`}
          >
            {m === 'duracao' ? 'Por duração' : 'Por horário'}
          </button>
        ))}
      </div>

      <form onSubmit={enviar} className="flex flex-wrap items-end gap-2" noValidate>
        {modo === 'duracao' ? (
          <>
            <label className="text-xs text-suave" htmlFor={`${idBase}-h`}>
              Horas
              <input id={`${idBase}-h`} type="number" inputMode="numeric" min={0} max={24} value={horas} onChange={(e) => setHoras(e.target.value)} className={`${ESTILO_INPUT} w-16`} />
            </label>
            <label className="text-xs text-suave" htmlFor={`${idBase}-m`}>
              Min
              <input id={`${idBase}-m`} type="number" inputMode="numeric" min={0} max={59} value={minutos} onChange={(e) => setMinutos(e.target.value)} className={`${ESTILO_INPUT} w-16`} />
            </label>
          </>
        ) : (
          <>
            <label className="text-xs text-suave" htmlFor={`${idBase}-de`}>
              Das
              <input id={`${idBase}-de`} type="time" value={de} onChange={(e) => setDe(e.target.value)} className={ESTILO_INPUT} />
            </label>
            <label className="text-xs text-suave" htmlFor={`${idBase}-ate`}>
              Às
              <input id={`${idBase}-ate`} type="time" value={ate} onChange={(e) => setAte(e.target.value)} className={ESTILO_INPUT} />
            </label>
          </>
        )}
        <label className="text-xs text-suave" htmlFor={`${idBase}-d`}>
          Dia
          <input id={`${idBase}-d`} type="date" max={hoje} value={dia} onChange={(e) => setDia(e.target.value)} className={ESTILO_INPUT} />
        </label>
        <button type="submit" className="rounded-lg bg-azul px-3 py-1.5 text-sm font-medium text-white hover:brightness-110">
          Lançar
        </button>
      </form>
      {erro && <p role="alert" className="mt-2 text-sm text-perigo">{erro}</p>}
    </div>
  )
}

const ROTULO_ORIGEM = { cronometro: 'cronômetro', rapido: 'rápido', manual: 'manual' }

function RegistrosDeHoje({ sessoes, categorias, agora }: { sessoes: Sessao[]; categorias: Categoria[]; agora: number }) {
  const [aberto, setAberto] = useState(false)
  const [editando, setEditando] = useState<number | null>(null)
  const confirmar = useConfirmar()
  const nomes = new Map(categorias.map((c) => [c.id, c.nome]))

  if (sessoes.length === 0) return null
  return (
    <div className="mt-4">
      <button type="button" onClick={() => setAberto(!aberto)} aria-expanded={aberto} className="flex items-center gap-1 text-sm text-suave hover:text-texto">
        <ChevronDown className={`size-4 transition ${aberto ? 'rotate-180' : ''}`} aria-hidden />
        Registros de hoje ({sessoes.length})
      </button>
      {aberto && (
        <ul className="mt-2 divide-y divide-borda text-sm">
          {sessoes.map((s) =>
            editando === s.id ? (
              <li key={s.id} className="py-2">
                <EditarRegistro sessao={s} categorias={categorias} fechar={() => setEditando(null)} />
              </li>
            ) : (
              <li key={s.id} className="flex items-center gap-2 py-2">
                <span className="w-24 shrink-0 text-suave tabular-nums sm:w-28">
                  {hora(s.inicio)}–{s.fim ? hora(s.fim) : 'agora'}
                </span>
                <span className="min-w-0 flex-1 truncate">
                  {nomes.get(s.categoriaId) ?? 'Categoria arquivada'} <span className="text-xs text-suave">· {ROTULO_ORIGEM[s.origem]}</span>
                </span>
                <span className="tabular-nums text-suave">{formatarDuracao(((s.fim ?? agora) - s.inicio) / 1000)}</span>
                <button type="button" onClick={() => setEditando(s.id!)} aria-label="Editar registro" className="rounded p-1 text-suave hover:text-texto">
                  <Pencil className="size-4" aria-hidden />
                </button>
                <button type="button" onClick={async () => (await confirmar({ titulo: 'Apagar este registro?', mensagem: `${hora(s.inicio)}–${s.fim ? hora(s.fim) : 'agora'} · ${nomes.get(s.categoriaId) ?? ''}` })) && apagarSessao(s.id!)} aria-label="Apagar registro" className="rounded p-1 text-suave hover:text-perigo">
                  <Trash2 className="size-4" aria-hidden />
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </div>
  )
}

/** Formulário para corrigir categoria e horários de um registro. */
function EditarRegistro({ sessao, categorias, fechar }: { sessao: Sessao; categorias: Categoria[]; fechar: () => void }) {
  const [categoriaId, setCategoriaId] = useState(sessao.categoriaId)
  const [de, setDe] = useState(hora(sessao.inicio))
  const [ate, setAte] = useState(sessao.fim ? hora(sessao.fim) : '')
  const [erro, setErro] = useState<string | null>(null)
  const dia = chaveDia(sessao.inicio)

  async function salvar(e: FormEvent) {
    e.preventDefault()
    const ini = lerHorario(de)
    const fim = sessao.fim === null ? null : lerHorario(ate)
    if (ini === null || (sessao.fim !== null && fim === null)) return setErro('Use horários no formato 14:30.')
    const base = inicioDoDia(dia).getTime()
    const inicioMs = base + ini * UM_MINUTO
    // Fim antes do início = passou da meia-noite
    const fimMs = fim === null ? null : base + fim * UM_MINUTO + (fim <= ini ? 24 * 60 * UM_MINUTO : 0)
    const problema = await editarSessao(sessao.id!, { categoriaId, inicio: inicioMs, fim: fimMs })
    if (problema) setErro(problema)
    else fechar()
  }

  return (
    <form onSubmit={salvar} className="flex flex-wrap items-end gap-2" noValidate>
      <label className="text-xs text-suave">
        Categoria
        <select value={categoriaId} onChange={(e) => setCategoriaId(Number(e.target.value))} className={`${ESTILO_INPUT} bg-[#111]`}>
          {categorias.map((c) => <option key={c.id} value={c.id}>{c.nome}</option>)}
          {!categorias.some((c) => c.id === sessao.categoriaId) && <option value={sessao.categoriaId}>Categoria arquivada</option>}
        </select>
      </label>
      <label className="text-xs text-suave">
        Das
        <input type="time" value={de} onChange={(e) => setDe(e.target.value)} className={ESTILO_INPUT} />
      </label>
      {sessao.fim !== null && (
        <label className="text-xs text-suave">
          Às
          <input type="time" value={ate} onChange={(e) => setAte(e.target.value)} className={ESTILO_INPUT} />
        </label>
      )}
      <button type="submit" className="rounded-lg bg-azul px-3 py-1.5 text-sm font-medium text-white hover:brightness-110">Salvar</button>
      <button type="button" onClick={fechar} className="rounded-lg px-3 py-1.5 text-sm text-suave hover:text-texto">Cancelar</button>
      {erro && <p role="alert" className="w-full text-sm text-perigo">{erro}</p>}
    </form>
  )
}
