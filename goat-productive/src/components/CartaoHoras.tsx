import { useState, type FormEvent } from 'react'
import { ChevronDown, Pause, Play, Plus, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import type { Categoria, Sessao } from '../db/banco'
import { apagarSessao, iniciarCronometro, lancarTempo, pausarCronometro } from '../lib/horas'
import { diaDaSemana, formatarCronometro, formatarDuracao } from '../lib/tempo'
import type { useHoras } from '../hooks/useHoras'
import { AnelProgresso } from './AnelProgresso'

/*
  QUADRINHO "HORAS DE HOJE"
  - Anel com o total feito / meta do dia.
  - Uma linha por categoria: play/pause e "+" para lançar tempo rápido.
  - Lista dos registros de hoje (para apagar se errar).
*/

type Dados = NonNullable<ReturnType<typeof useHoras>>

const RAPIDOS = [15, 30, 60, 120] // botões de lançamento rápido, em minutos

export function CartaoHoras({ dados }: { dados: Dados }) {
  const { categorias, segundosHoje, rodando, hoje, sessoesHoje, agora } = dados
  const semana = diaDaSemana(hoje)
  const [aberta, setAberta] = useState<number | null>(null) // categoria com painel "+" aberto

  const metaTotalSeg = categorias.reduce((soma, c) => soma + (c.metas[semana] ?? 0) * 60, 0)
  // Para o total, cada categoria conta só até a própria meta (passar numa não compensa a outra)
  const feitoNaMetaSeg = categorias.reduce(
    (soma, c) => soma + Math.min(segundosHoje[c.id!] ?? 0, (c.metas[semana] ?? 0) * 60),
    0,
  )
  const feitoTotalSeg = Object.values(segundosHoje).reduce((a, b) => a + b, 0)
  const faltaSeg = Math.max(0, metaTotalSeg - feitoNaMetaSeg)

  return (
    <section className="vidro p-5" aria-labelledby="titulo-horas">
      <h2 id="titulo-horas" className="mb-4 text-lg font-medium">Horas de hoje</h2>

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
          Nenhuma categoria. <Link to="/config" className="text-azul underline">Crie em Configurações</Link>.
        </p>
      ) : (
        <ul className="flex flex-col gap-2">
          {categorias.map((c) => (
            <LinhaCategoria
              key={c.id}
              categoria={c}
              segundos={segundosHoje[c.id!] ?? 0}
              metaMin={c.metas[semana] ?? 0}
              rodando={rodando?.categoriaId === c.id ? rodando : undefined}
              agora={agora}
              hoje={hoje}
              painelAberto={aberta === c.id}
              alternarPainel={() => setAberta(aberta === c.id ? null : c.id!)}
            />
          ))}
        </ul>
      )}

      <RegistrosDeHoje sessoes={sessoesHoje} categorias={categorias} agora={agora} />
    </section>
  )
}

function LinhaCategoria(props: {
  categoria: Categoria
  segundos: number
  metaMin: number
  rodando?: Sessao
  agora: number
  hoje: string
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
          {rodando && (
            <p className="mt-1 flex items-center gap-1.5 text-xs text-suave" aria-live="off">
              <span className="pulsando inline-block size-1.5 rounded-full" style={{ background: c.cor }} />
              Rodando · <span className="tabular-nums">{formatarCronometro((agora - rodando.inicio) / 1000)}</span>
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

      {props.painelAberto && <PainelLancar categoria={c} hoje={props.hoje} fechar={props.alternarPainel} />}
    </li>
  )
}

/** Botões rápidos (+15m, +30m…) e formulário "outro tempo / outro dia". */
function PainelLancar({ categoria, hoje, fechar }: { categoria: Categoria; hoje: string; fechar: () => void }) {
  const [horas, setHoras] = useState('')
  const [minutos, setMinutos] = useState('')
  const [dia, setDia] = useState(hoje)
  const [erro, setErro] = useState<string | null>(null)

  async function lancar(min: number, quando?: string) {
    const problema = await lancarTempo(categoria.id!, min, quando)
    if (problema) setErro(problema)
    else fechar()
  }

  function enviar(e: FormEvent) {
    e.preventDefault()
    lancar((Number(horas) || 0) * 60 + (Number(minutos) || 0), dia)
  }

  const idBase = `lancar-${categoria.id}`
  return (
    <div className="mt-3 border-t border-borda pt-3">
      <div className="mb-3 flex flex-wrap gap-2">
        {RAPIDOS.map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => lancar(m)}
            className="rounded-full border border-borda px-3 py-1.5 text-sm hover:bg-white/5"
          >
            +{m < 60 ? `${m}m` : `${m / 60}h`}
          </button>
        ))}
      </div>
      <form onSubmit={enviar} className="flex flex-wrap items-end gap-2" noValidate>
        <label className="text-xs text-suave" htmlFor={`${idBase}-h`}>
          Horas
          <input id={`${idBase}-h`} type="number" inputMode="numeric" min={0} max={24} value={horas} onChange={(e) => setHoras(e.target.value)} className="mt-1 block w-16 rounded-lg border border-borda bg-black/40 px-2 py-1.5 text-sm text-texto" />
        </label>
        <label className="text-xs text-suave" htmlFor={`${idBase}-m`}>
          Min
          <input id={`${idBase}-m`} type="number" inputMode="numeric" min={0} max={59} value={minutos} onChange={(e) => setMinutos(e.target.value)} className="mt-1 block w-16 rounded-lg border border-borda bg-black/40 px-2 py-1.5 text-sm text-texto" />
        </label>
        <label className="text-xs text-suave" htmlFor={`${idBase}-d`}>
          Dia
          <input id={`${idBase}-d`} type="date" max={hoje} value={dia} onChange={(e) => setDia(e.target.value)} className="mt-1 block rounded-lg border border-borda bg-black/40 px-2 py-1.5 text-sm text-texto [color-scheme:dark]" />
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
  const nomes = new Map(categorias.map((c) => [c.id, c.nome]))
  const hora = (ms: number) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })

  if (sessoes.length === 0) return null
  return (
    <div className="mt-4">
      <button
        type="button"
        onClick={() => setAberto(!aberto)}
        aria-expanded={aberto}
        className="flex items-center gap-1 text-sm text-suave hover:text-texto"
      >
        <ChevronDown className={`size-4 transition ${aberto ? 'rotate-180' : ''}`} aria-hidden />
        Registros de hoje ({sessoes.length})
      </button>
      {aberto && (
        <ul className="mt-2 divide-y divide-borda text-sm">
          {sessoes.map((s) => (
            <li key={s.id} className="flex items-center gap-3 py-2">
              <span className="w-28 shrink-0 text-suave tabular-nums">
                {hora(s.inicio)}–{s.fim ? hora(s.fim) : 'agora'}
              </span>
              <span className="min-w-0 flex-1 truncate">
                {nomes.get(s.categoriaId) ?? 'Categoria arquivada'}{' '}
                <span className="text-xs text-suave">· {ROTULO_ORIGEM[s.origem]}</span>
              </span>
              <span className="tabular-nums text-suave">{formatarDuracao(((s.fim ?? agora) - s.inicio) / 1000)}</span>
              <button
                type="button"
                onClick={() => {
                  if (window.confirm('Apagar este registro?')) apagarSessao(s.id!)
                }}
                aria-label="Apagar registro"
                className="rounded p-1 text-suave hover:text-perigo"
              >
                <Trash2 className="size-4" aria-hidden />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
