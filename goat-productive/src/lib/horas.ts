/*
  AÇÕES DE HORAS
  --------------
  Tudo que grava no banco relacionado a categorias e tempo fica aqui,
  para as telas só chamarem funções simples.
*/

import { db, lerConfig, salvarConfig, type Categoria } from '../db/banco'
import { UM_MINUTO, chaveDia, inicioDoDia, somarDias } from './tempo'

const h = (horas: number) => horas * 60 // horas → minutos

/** Cria as categorias iniciais na primeira vez que o app abre. */
export async function garantirCategoriasIniciais(): Promise<void> {
  if (await lerConfig('categoriasIniciais')) return
  await db.transaction('rw', db.categorias, db.historicoMetas, db.config, async () => {
    if ((await db.categorias.count()) === 0) {
      const semana = (horas: number) => [0, h(horas), h(horas), h(horas), h(horas), h(horas), 0]
      await db.categorias.bulkAdd([
        { nome: 'Estudo', cor: '#5b8def', metas: semana(2), ordem: 0, arquivada: false },
        { nome: 'Trabalho', cor: '#a78bfa', metas: semana(4), ordem: 1, arquivada: false },
        { nome: 'YouTube', cor: '#2dd4bf', metas: [0, 0, 0, 0, 0, 0, 0], ordem: 2, arquivada: false },
      ])
      await registrarHistoricoMetas()
    }
    await salvarConfig('categoriasIniciais', true)
  })
}

/**
 * Guarda a "foto" das metas atuais valendo a partir de hoje.
 * Chamada sempre que uma meta ou categoria muda.
 */
export async function registrarHistoricoMetas(): Promise<void> {
  const ativas = await db.categorias.filter((c) => !c.arquivada).toArray()
  const metas: Record<number, number[]> = {}
  for (const c of ativas) metas[c.id!] = [...c.metas]
  await db.historicoMetas.put({ desde: chaveDia(Date.now()), metas })
}

/** Valida e salva (cria ou edita) uma categoria. Devolve mensagem de erro ou null. */
export async function salvarCategoria(dados: Omit<Categoria, 'ordem' | 'arquivada'> & { id?: number }) {
  const nome = dados.nome.trim()
  if (!nome) return 'Dê um nome para a categoria.'
  if (nome.length > 30) return 'Nome muito longo (máx. 30 letras).'
  if (dados.metas.length !== 7 || dados.metas.some((m) => !Number.isFinite(m) || m < 0 || m > 24 * 60)) {
    return 'Cada meta diária deve ficar entre 0 e 24 horas.'
  }
  return db.transaction('rw', db.categorias, db.historicoMetas, async () => {
    const repetida = await db.categorias
      .filter((c) => !c.arquivada && c.id !== dados.id && c.nome.toLowerCase() === nome.toLowerCase())
      .first()
    if (repetida) return 'Já existe uma categoria com esse nome.'
    const metas = dados.metas.map((m) => Math.round(m))
    if (dados.id) {
      await db.categorias.update(dados.id, { nome, cor: dados.cor, metas })
    } else {
      const ordem = await db.categorias.count()
      await db.categorias.add({ nome, cor: dados.cor, metas, ordem, arquivada: false })
    }
    await registrarHistoricoMetas()
    return null
  })
}

/**
 * Arquiva uma categoria: some das telas, mas as horas antigas continuam
 * contando no histórico (e no foguinho dos dias passados).
 */
export async function arquivarCategoria(id: number): Promise<void> {
  await db.transaction('rw', db.categorias, db.sessoes, db.historicoMetas, async () => {
    await pausarCronometro(id) // só para o cronômetro se for desta categoria
    await db.categorias.update(id, { arquivada: true })
    await registrarHistoricoMetas()
  })
}

/** Abaixo disso, play/pause foi sem querer e o registro é descartado. */
export const MINIMO_CRONOMETRO_MS = 10_000

/**
 * Fecha o cronômetro que estiver rodando (se houver; opcionalmente só de uma categoria).
 * Se rodou menos de 10 segundos, apaga em vez de guardar (evita registros de "0m").
 */
export async function pausarCronometro(categoriaId?: number): Promise<void> {
  const agora = Date.now()
  const rodando = db.sessoes.filter((s) => s.fim === null && (categoriaId === undefined || s.categoriaId === categoriaId))
  await db.transaction('rw', db.sessoes, async () => {
    const lista = await rodando.toArray()
    for (const s of lista) {
      if (agora - s.inicio < MINIMO_CRONOMETRO_MS) await db.sessoes.delete(s.id!)
      else await db.sessoes.update(s.id!, { fim: agora })
    }
  })
}

/** Dá play numa categoria. Se outra estava rodando, ela é pausada antes. */
export async function iniciarCronometro(categoriaId: number): Promise<void> {
  await db.transaction('rw', db.sessoes, async () => {
    await pausarCronometro()
    await db.sessoes.add({ categoriaId, inicio: Date.now(), fim: null, origem: 'cronometro' })
  })
}

/**
 * Lança tempo sem cronômetro.
 * - Sem "dia" (ou dia = hoje): termina agora (ex.: "+30m" = os últimos 30 minutos).
 * - Dia passado: o bloco é gravado a partir da meia-noite daquele dia.
 * Devolve mensagem de erro ou null.
 */
export async function lancarTempo(categoriaId: number, minutos: number, dia?: string) {
  if (!Number.isFinite(minutos) || minutos < 1) return 'Informe pelo menos 1 minuto.'
  if (minutos > 24 * 60) return 'No máximo 24 horas por lançamento.'
  const agora = Date.now()
  const hoje = chaveDia(agora)
  if (dia && dia > hoje) return 'Não dá para lançar horas no futuro.'

  const duracao = Math.round(minutos) * UM_MINUTO
  let inicio: number
  let origem: 'rapido' | 'manual' = 'rapido'
  if (!dia || dia === hoje) {
    // Não deixa o lançamento "voltar" para ontem: no máximo desde a meia-noite de hoje.
    inicio = Math.max(agora - duracao, inicioDoDia(hoje).getTime())
    if (dia) origem = 'manual'
  } else {
    inicio = inicioDoDia(dia).getTime()
    origem = 'manual'
  }
  const fim = !dia || dia === hoje ? Math.min(inicio + duracao, agora) : inicio + duracao
  if (fim - inicio < UM_MINUTO) return 'Ainda não passou esse tempo hoje.'
  await db.sessoes.add({ categoriaId, inicio, fim, origem })
  return null
}

/** Apaga um registro de tempo (para corrigir erros). */
export async function apagarSessao(id: number): Promise<void> {
  await db.sessoes.delete(id)
}

/** "14:30" → minutos desde a meia-noite (870). null se inválido. */
export function lerHorario(texto: string): number | null {
  const m = /^(\d{1,2}):(\d{2})$/.exec(texto.trim())
  if (!m) return null
  const h = Number(m[1])
  const min = Number(m[2])
  if (h > 23 || min > 59) return null
  return h * 60 + min
}

/**
 * Lança um bloco com horário de início e fim (ex.: das 14:00 às 16:30).
 * Se o fim for menor que o início, entende que passou da meia-noite.
 */
export async function lancarIntervalo(categoriaId: number, dia: string, de: string, ate: string) {
  const ini = lerHorario(de)
  const fim = lerHorario(ate)
  if (ini === null || fim === null) return 'Use horários no formato 14:30.'
  if (ini === fim) return 'O início e o fim não podem ser iguais.'
  const inicioMs = inicioDoDia(dia).getTime() + ini * UM_MINUTO
  const fimMs = fim > ini ? inicioDoDia(dia).getTime() + fim * UM_MINUTO : inicioDoDia(somarDias(dia, 1)).getTime() + fim * UM_MINUTO
  if (fimMs > Date.now()) return 'Esse horário ainda não terminou.'
  await db.sessoes.add({ categoriaId, inicio: inicioMs, fim: fimMs, origem: 'manual' })
  return null
}

/** Corrige um registro: categoria e horários. Devolve erro ou null. */
export async function editarSessao(id: number, dados: { categoriaId: number; inicio: number; fim: number | null }) {
  if (dados.fim !== null && dados.fim <= dados.inicio) return 'O fim precisa ser depois do início.'
  if (dados.inicio > Date.now() || (dados.fim ?? 0) > Date.now()) return 'Não dá para registrar no futuro.'
  if (dados.fim !== null && dados.fim - dados.inicio > 24 * 60 * UM_MINUTO) return 'No máximo 24 horas por registro.'
  await db.sessoes.update(id, dados)
  return null
}

/**
 * Define metas SÓ para um dia (ex.: hoje). metas = { categoriaId: minutos }.
 * Passar um objeto vazio volta tudo ao padrão da semana.
 */
export async function salvarMetasDoDia(dia: string, metas: Record<number, number>) {
  for (const m of Object.values(metas)) {
    if (!Number.isFinite(m) || m < 0 || m > 24 * 60) return 'Cada meta deve ficar entre 0 e 24 horas.'
  }
  if (Object.keys(metas).length === 0) await db.metasDia.delete(dia)
  else await db.metasDia.put({ dia, metas })
  return null
}

// ---------- Botões rápidos ----------

export const BOTOES_PADRAO = [15, 30, 60, 120]

export async function lerBotoesRapidos(): Promise<number[]> {
  return (await lerConfig<number[]>('botoesRapidos')) ?? BOTOES_PADRAO
}

export async function salvarBotoesRapidos(minutos: number[]) {
  const limpos = [...new Set(minutos.map(Math.round))].filter((m) => m >= 1 && m <= 24 * 60).sort((a, b) => a - b)
  if (limpos.length === 0) return 'Deixe pelo menos um botão.'
  if (limpos.length > 8) return 'No máximo 8 botões.'
  await salvarConfig('botoesRapidos', limpos)
  return null
}

/** Sobe (-1) ou desce (+1) uma categoria na lista. */
export async function moverCategoria(id: number, direcao: -1 | 1) {
  await db.transaction('rw', db.categorias, async () => {
    const lista = await db.categorias.orderBy('ordem').filter((c) => !c.arquivada).toArray()
    const i = lista.findIndex((c) => c.id === id)
    const j = i + direcao
    if (i < 0 || j < 0 || j >= lista.length) return
    ;[lista[i], lista[j]] = [lista[j], lista[i]]
    await Promise.all(lista.map((c, ordem) => db.categorias.update(c.id!, { ordem })))
  })
}
