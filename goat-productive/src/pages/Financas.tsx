import { useState, type FormEvent } from 'react'
import { useLiveQuery } from 'dexie-react-hooks'
import { ChevronDown, Minus, Pencil, PiggyBank, Plus, Trash2 } from 'lucide-react'
import { db, type MetaFinanceira } from '../db/banco'
import {
  adicionarAporte,
  apagarAporte,
  apagarMetaFinanceira,
  guardadoPorMeta,
  lerSaldo,
  salvarMetaFinanceira,
  salvarSaldo,
} from '../lib/financas'
import { formatarData, formatarReais, lerReais } from '../lib/util'
import { BarraProgresso, Botao, Cabecalho, Campo, Erro, Modal } from '../components/ui'
import { useConfirmar } from '../components/Confirmar'

/*
  FINANÇAS (tudo manual, nada conectado a banco)
  - Saldo atual: você atualiza quando quiser.
  - Metas: registre quanto guardou; o app soma até chegar no alvo.
*/

export function Financas() {
  const saldo = useLiveQuery(() => lerSaldo().then((s) => s ?? null))
  const metas = useLiveQuery(() => db.metasFinanceiras.toArray())
  const aportes = useLiveQuery(() => db.aportes.toArray())
  const [editandoSaldo, setEditandoSaldo] = useState(false)
  const [editandoMeta, setEditandoMeta] = useState<MetaFinanceira | 'nova' | null>(null)

  if (saldo === undefined || !metas || !aportes) return <p className="text-suave">Carregando…</p>
  const guardado = guardadoPorMeta(aportes)
  const totalGuardado = Object.values(guardado).reduce((a, b) => a + b, 0)

  return (
    <section>
      <Cabecalho titulo="Finanças" subtitulo="Tudo lançado à mão. Nada conectado ao banco." />

      <div className="mb-4 grid gap-4 sm:grid-cols-2">
        <div className="vidro p-5">
          <p className="text-sm text-suave">Saldo atual</p>
          {editandoSaldo ? (
            <FormSaldo inicial={saldo?.centavos ?? 0} fechar={() => setEditandoSaldo(false)} />
          ) : (
            <>
              <p className="mt-1 text-3xl font-semibold tabular-nums">{saldo ? formatarReais(saldo.centavos) : '—'}</p>
              <p className="mt-1 text-xs text-suave">
                {saldo ? `Atualizado em ${new Date(saldo.atualizadoEm).toLocaleDateString('pt-BR')}` : 'Ainda não informado'}
              </p>
              <Botao className="mt-3" onClick={() => setEditandoSaldo(true)}>
                <Pencil className="size-4" aria-hidden /> Atualizar saldo
              </Botao>
            </>
          )}
        </div>
        <div className="vidro p-5">
          <p className="text-sm text-suave">Guardado nas metas</p>
          <p className="mt-1 text-3xl font-semibold tabular-nums">{formatarReais(totalGuardado)}</p>
          <p className="mt-1 text-xs text-suave">
            {metas.length} {metas.length === 1 ? 'meta' : 'metas'} · {metas.filter((m) => (guardado[m.id!] ?? 0) >= m.alvoCentavos).length} batida(s)
          </p>
        </div>
      </div>

      <div className="mb-3 flex items-center justify-between">
        <h2 className="text-lg font-medium">Metas financeiras</h2>
        <Botao variante="primario" onClick={() => setEditandoMeta('nova')}>
          <Plus className="size-4" aria-hidden /> Nova meta
        </Botao>
      </div>

      {metas.length === 0 ? (
        <div className="vidro p-8 text-center text-suave">
          <PiggyBank className="mx-auto mb-2 size-8" aria-hidden />
          Crie uma meta (ex.: "Reserva de emergência — R$ 5.000") e vá registrando quanto guardou.
        </div>
      ) : (
        <ul className="grid gap-3 lg:grid-cols-2">
          {metas.map((m) => (
            <li key={m.id}>
              <CartaoMetaFinanceira meta={m} guardado={guardado[m.id!] ?? 0} editar={() => setEditandoMeta(m)} />
            </li>
          ))}
        </ul>
      )}

      <Modal aberto={editandoMeta !== null} aoFechar={() => setEditandoMeta(null)} titulo={editandoMeta === 'nova' ? 'Nova meta financeira' : 'Editar meta'}>
        {editandoMeta && <FormMetaFinanceira meta={editandoMeta === 'nova' ? undefined : editandoMeta} fechar={() => setEditandoMeta(null)} />}
      </Modal>
    </section>
  )
}

function FormSaldo({ inicial, fechar }: { inicial: number; fechar: () => void }) {
  const [texto, setTexto] = useState((inicial / 100).toFixed(2).replace('.', ','))
  const [erro, setErro] = useState<string | null>(null)
  async function enviar(e: FormEvent) {
    e.preventDefault()
    const v = lerReais(texto)
    if (v === null) return setErro('Digite um valor, ex.: 1.234,56')
    await salvarSaldo(v)
    fechar()
  }
  return (
    <form onSubmit={enviar} className="mt-2 flex flex-col gap-2" noValidate>
      <Campo rotulo="Novo saldo (R$)" inputMode="decimal" value={texto} onChange={(e) => setTexto(e.target.value)} autoFocus />
      <Erro>{erro}</Erro>
      <div className="flex gap-2">
        <Botao type="submit" variante="primario">Salvar</Botao>
        <Botao variante="fantasma" onClick={fechar}>Cancelar</Botao>
      </div>
    </form>
  )
}

function CartaoMetaFinanceira({ meta, guardado, editar }: { meta: MetaFinanceira; guardado: number; editar: () => void }) {
  const aportes = useLiveQuery(() => db.aportes.where('metaId').equals(meta.id!).reverse().sortBy('dia'), [meta.id])
  const [valor, setValor] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [historico, setHistorico] = useState(false)
  const confirmar = useConfirmar()
  const falta = Math.max(0, meta.alvoCentavos - guardado)
  const progresso = guardado / meta.alvoCentavos

  async function registrar(sinal: 1 | -1) {
    const v = lerReais(valor)
    const problema = await adicionarAporte(meta.id!, v === null ? null : Math.abs(v) * sinal)
    if (problema) return setErro(problema)
    setErro(null)
    setValor('')
  }

  return (
    <div className="vidro p-5">
      <div className="mb-1 flex items-start justify-between gap-2">
        <h3 className="font-medium">{meta.nome}</h3>
        <button type="button" onClick={editar} aria-label={`Editar ${meta.nome}`} className="rounded p-1 text-suave hover:text-texto">
          <Pencil className="size-4" aria-hidden />
        </button>
      </div>
      <p className="mb-2 text-sm tabular-nums">
        <span className="text-lg font-semibold">{formatarReais(guardado)}</span>
        <span className="text-suave"> de {formatarReais(meta.alvoCentavos)}</span>
      </p>
      <BarraProgresso valor={progresso} cor="var(--color-sucesso)" />
      <p className="mt-2 text-xs text-suave">
        {falta === 0 ? <span className="text-sucesso">Meta batida! 🎉</span> : <>Falta {formatarReais(falta)} · {Math.round(Math.min(1, progresso) * 100)}%</>}
        {meta.prazo && ` · prazo ${formatarData(meta.prazo)}`}
      </p>

      <div className="mt-3 flex gap-2">
        <input
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && registrar(1)}
          inputMode="decimal"
          placeholder="R$ 0,00"
          aria-label={`Valor para ${meta.nome}`}
          className="min-w-0 flex-1 rounded-lg border border-borda bg-black/40 px-3 py-2 text-sm"
        />
        <Botao variante="primario" onClick={() => registrar(1)} aria-label="Guardar valor">
          <Plus className="size-4" aria-hidden /> Guardar
        </Botao>
        <Botao onClick={() => registrar(-1)} aria-label="Retirar valor">
          <Minus className="size-4" aria-hidden />
        </Botao>
      </div>
      <Erro>{erro}</Erro>

      {aportes && aportes.length > 0 && (
        <div className="mt-3">
          <button type="button" onClick={() => setHistorico(!historico)} aria-expanded={historico} className="flex items-center gap-1 text-xs text-suave hover:text-texto">
            <ChevronDown className={`size-4 transition ${historico ? 'rotate-180' : ''}`} aria-hidden /> Histórico ({aportes.length})
          </button>
          {historico && (
            <ul className="mt-2 divide-y divide-borda text-sm">
              {aportes.map((a) => (
                <li key={a.id} className="flex items-center gap-3 py-1.5">
                  <span className="w-20 text-xs text-suave">{formatarData(a.dia)}</span>
                  <span className={`flex-1 tabular-nums ${a.valorCentavos < 0 ? 'text-perigo' : 'text-sucesso'}`}>
                    {a.valorCentavos > 0 ? '+' : ''}
                    {formatarReais(a.valorCentavos)}
                  </span>
                  <button type="button" onClick={async () => (await confirmar({ titulo: 'Apagar este registro?', mensagem: `${formatarReais(a.valorCentavos)} em ${formatarData(a.dia)}` })) && apagarAporte(a.id!)} aria-label="Apagar registro" className="p-1 text-suave hover:text-perigo">
                    <Trash2 className="size-3.5" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  )
}

function FormMetaFinanceira({ meta, fechar }: { meta?: MetaFinanceira; fechar: () => void }) {
  const [nome, setNome] = useState(meta?.nome ?? '')
  const [alvo, setAlvo] = useState(meta ? (meta.alvoCentavos / 100).toFixed(2).replace('.', ',') : '')
  const [prazo, setPrazo] = useState(meta?.prazo ?? '')
  const [erro, setErro] = useState<string | null>(null)
  const confirmar = useConfirmar()

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const problema = await salvarMetaFinanceira(nome, lerReais(alvo), prazo || null, meta?.id)
    if (problema) setErro(problema)
    else fechar()
  }

  return (
    <form onSubmit={enviar} className="flex flex-col gap-3" noValidate>
      <Campo rotulo="Nome" value={nome} onChange={(e) => setNome(e.target.value)} autoFocus maxLength={60} placeholder="Ex.: Reserva de emergência" />
      <div className="grid grid-cols-2 gap-3">
        <Campo rotulo="Valor da meta (R$)" inputMode="decimal" value={alvo} onChange={(e) => setAlvo(e.target.value)} placeholder="5.000,00" />
        <Campo rotulo="Prazo (opcional)" type="date" value={prazo} onChange={(e) => setPrazo(e.target.value)} />
      </div>
      <Erro>{erro}</Erro>
      <div className="flex gap-2">
        <Botao type="submit" variante="primario">Salvar</Botao>
        {meta && (
          <Botao
            variante="perigo"
            className="ml-auto"
            onClick={async () => {
              if (await confirmar({ titulo: `Apagar "${meta.nome}"?`, mensagem: 'A meta e todo o histórico de valores guardados serão apagados.' })) {
                await apagarMetaFinanceira(meta.id!)
                fechar()
              }
            }}
          >
            <Trash2 className="size-4" aria-hidden /> Apagar
          </Botao>
        )}
      </div>
    </form>
  )
}
