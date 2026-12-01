import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import type { HistoricoMetas, Sessao } from '../db/banco'
import { db } from '../db/banco'
import { calcularFoguinho, metasEfetivas, nivelDoFogo, statusDoDia } from '../lib/foguinho'
import { segundosPorDia, formatarDuracao, inicioDoDia, rotuloRapido } from '../lib/tempo'
import {
  arquivarCategoria,
  editarSessao,
  lancarIntervalo,
  salvarBotoesRapidos,
  lerBotoesRapidos,
  salvarMetasDoDia,
  garantirCategoriasIniciais,
  iniciarCronometro,
  lancarTempo,
  pausarCronometro,
  salvarCategoria,
} from '../lib/horas'

// Ajudantes: horário local de um dia + hora
const em = (dia: string, hora = 0, min = 0) => inicioDoDia(dia).getTime() + (hora * 60 + min) * 60_000
const bloco = (categoriaId: number, dia: string, horas: number, horaInicio = 8): Sessao => ({
  categoriaId,
  inicio: em(dia, horaInicio),
  fim: em(dia, horaInicio) + horas * 3_600_000,
  origem: 'manual',
})
// Meta de 1h todos os dias para a categoria 1
const todoDia1h: HistoricoMetas[] = [{ desde: '2026-01-01', metas: { 1: [60, 60, 60, 60, 60, 60, 60] } }]

describe('tempo', () => {
  it('divide sessão que passa da meia-noite entre os dois dias', () => {
    const s: Sessao = { categoriaId: 1, inicio: em('2026-11-29', 23), fim: em('2026-11-30', 1), origem: 'cronometro' }
    const r = segundosPorDia([s], em('2026-11-30', 12))
    expect(r['2026-11-29'][1]).toBe(3600)
    expect(r['2026-11-30'][1]).toBe(3600)
  })

  it('cronômetro rodando conta até agora', () => {
    const s: Sessao = { categoriaId: 1, inicio: em('2026-11-30', 10), fim: null, origem: 'cronometro' }
    expect(segundosPorDia([s], em('2026-11-30', 10, 30))['2026-11-30'][1]).toBe(1800)
  })

  it('formata duração', () => {
    expect(formatarDuracao(3725)).toBe('1h 02m')
    expect(formatarDuracao(300)).toBe('5m')
  })
})

describe('foguinho', () => {
  it('conta dias seguidos cumpridos', () => {
    const sessoes = ['2026-11-27', '2026-11-28', '2026-11-29'].map((d) => bloco(1, d, 1))
    const r = calcularFoguinho(sessoes, todoDia1h, em('2026-11-30', 9))
    expect(r).toEqual({ atual: 3, recorde: 3, hoje: 'pendente' }) // hoje ainda não zera
  })

  it('zera quando falha um dia, mas guarda o recorde', () => {
    const sessoes = [
      ...['2026-11-20', '2026-11-21', '2026-11-22', '2026-11-23'].map((d) => bloco(1, d, 1)),
      bloco(1, '2026-11-24', 0.5), // não bateu
      ...['2026-11-28', '2026-11-29'].map((d) => bloco(1, d, 1)), // 25-27 sem nada = falhou
    ]
    const r = calcularFoguinho(sessoes, todoDia1h, em('2026-11-30', 9))
    expect(r.atual).toBe(2)
    expect(r.recorde).toBe(4)
  })

  it('dia de folga (meta 0) não zera nem soma', () => {
    // Domingo (2026-11-29) com meta 0
    const hist: HistoricoMetas[] = [{ desde: '2026-01-01', metas: { 1: [0, 60, 60, 60, 60, 60, 60] } }]
    const sessoes = [bloco(1, '2026-11-27', 1), bloco(1, '2026-11-28', 1), bloco(1, '2026-11-30', 1)]
    const r = calcularFoguinho(sessoes, hist, em('2026-11-30', 20))
    expect(r).toEqual({ atual: 3, recorde: 3, hoje: 'cumprido' })
  })

  it('precisa bater TODAS as categorias com meta', () => {
    const metas = { 1: [60, 60, 60, 60, 60, 60, 60], 2: [30, 30, 30, 30, 30, 30, 30] }
    expect(statusDoDia('2026-11-29', '2026-11-30', metas, { 1: 3600 })).toBe('falhou')
    expect(statusDoDia('2026-11-29', '2026-11-30', metas, { 1: 3600, 2: 1800 })).toBe('cumprido')
  })

  it('aumentar a meta hoje não quebra a sequência dos dias passados', () => {
    const hist: HistoricoMetas[] = [
      ...todoDia1h,
      { desde: '2026-11-30', metas: { 1: [180, 180, 180, 180, 180, 180, 180] } }, // agora 3h
    ]
    const sessoes = ['2026-11-28', '2026-11-29'].map((d) => bloco(1, d, 1))
    expect(calcularFoguinho(sessoes, hist, em('2026-11-30', 9)).atual).toBe(2)
  })

  it('nível do fogo cresce em 3, 7 e 30 dias', () => {
    expect([0, 1, 3, 7, 30].map(nivelDoFogo)).toEqual([0, 1, 2, 3, 4])
  })
})

describe('ações de horas (banco)', () => {
  beforeEach(async () => {
    await Promise.all([db.categorias.clear(), db.sessoes.clear(), db.historicoMetas.clear(), db.config.clear()])
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(em('2026-11-30', 15))
  })
  afterEach(() => vi.useRealTimers())

  it('cria categorias iniciais uma única vez', async () => {
    await garantirCategoriasIniciais()
    await garantirCategoriasIniciais()
    expect((await db.categorias.toArray()).map((c) => c.nome)).toEqual(['Estudo', 'Trabalho', 'YouTube'])
    expect(await db.historicoMetas.count()).toBe(1)
  })

  it('só um cronômetro roda por vez', async () => {
    await iniciarCronometro(1)
    vi.setSystemTime(em('2026-11-30', 15, 30))
    await iniciarCronometro(2)
    vi.setSystemTime(em('2026-11-30', 16))
    const rodando = (await db.sessoes.toArray()).filter((s) => s.fim === null)
    expect(rodando.map((s) => s.categoriaId)).toEqual([2])
    await pausarCronometro()
    expect((await db.sessoes.toArray()).every((s) => s.fim !== null)).toBe(true)
  })

  it('lançamento rápido termina agora; manual de outro dia começa à meia-noite', async () => {
    expect(await lancarTempo(1, 30)).toBeNull()
    expect(await lancarTempo(1, 90, '2026-11-29')).toBeNull()
    const [rapido, manual] = await db.sessoes.toArray()
    expect(rapido.fim! - rapido.inicio).toBe(30 * 60_000)
    expect(rapido.fim).toBe(Date.now())
    expect(manual.inicio).toBe(em('2026-11-29'))
  })

  it('recusa lançamentos inválidos', async () => {
    expect(await lancarTempo(1, 0)).toMatch(/1 minuto/)
    expect(await lancarTempo(1, 30, '2026-12-01')).toMatch(/futuro/)
    expect(await db.sessoes.count()).toBe(0)
  })

  it('valida categoria e grava histórico de metas', async () => {
    expect(await salvarCategoria({ nome: ' ', cor: '#fff', metas: [0, 0, 0, 0, 0, 0, 0] })).toMatch(/nome/)
    expect(await salvarCategoria({ nome: 'Leitura', cor: '#fff', metas: [0, 30, 30, 30, 30, 30, 0] })).toBeNull()
    expect(await salvarCategoria({ nome: 'leitura', cor: '#fff', metas: [0, 0, 0, 0, 0, 0, 0] })).toMatch(/Já existe/)
    const h = await db.historicoMetas.get('2026-11-30')
    expect(Object.values(h!.metas)).toEqual([[0, 30, 30, 30, 30, 30, 0]])
  })

  it('arquivar não para o cronômetro de outra categoria', async () => {
    await salvarCategoria({ nome: 'A', cor: '#fff', metas: [0, 0, 0, 0, 0, 0, 0] })
    await salvarCategoria({ nome: 'B', cor: '#fff', metas: [0, 0, 0, 0, 0, 0, 0] })
    const [a, b] = await db.categorias.toArray()
    await iniciarCronometro(b.id!)
    await arquivarCategoria(a.id!)
    expect((await db.sessoes.toArray())[0].fim).toBeNull()
  })

  it('play/pause sem querer (menos de 10s) não vira registro', async () => {
    await iniciarCronometro(1)
    vi.setSystemTime(em('2026-11-30', 15) + 5_000)
    await pausarCronometro()
    expect(await db.sessoes.count()).toBe(0)
  })

  it('lança por horário, inclusive passando da meia-noite', async () => {
    expect(await lancarIntervalo(1, '2026-11-29', '14:00', '16:30')).toBeNull()
    expect(await lancarIntervalo(1, '2026-11-29', '23:00', '01:00')).toBeNull()
    expect(await lancarIntervalo(1, '2026-11-30', '14:00', '18:00')).toMatch(/não terminou/)
    expect(await lancarIntervalo(1, '2026-11-29', '25:00', '26:00')).toMatch(/formato/)
    const [a, b] = await db.sessoes.toArray()
    expect(a.fim! - a.inicio).toBe(150 * 60_000)
    expect(b.fim! - b.inicio).toBe(120 * 60_000)
  })

  it('edita registro e valida horários', async () => {
    const id = (await db.sessoes.add({ categoriaId: 1, inicio: em('2026-11-30', 10), fim: em('2026-11-30', 11), origem: 'manual' })) as number
    expect(await editarSessao(id, { categoriaId: 2, inicio: em('2026-11-30', 11), fim: em('2026-11-30', 10) })).toMatch(/depois do início/)
    expect(await editarSessao(id, { categoriaId: 2, inicio: em('2026-11-30', 9), fim: em('2026-11-30', 12) })).toBeNull()
    const s = await db.sessoes.get(id)
    expect([s!.categoriaId, (s!.fim! - s!.inicio) / 3_600_000]).toEqual([2, 3])
  })

  it('botões rápidos: ordena, tira repetidos e exige pelo menos um', async () => {
    expect(await lerBotoesRapidos()).toEqual([15, 30, 60, 120])
    expect(await salvarBotoesRapidos([90, 45, 45])).toBeNull()
    expect(await lerBotoesRapidos()).toEqual([45, 90])
    expect(await salvarBotoesRapidos([])).toMatch(/pelo menos um/)
    expect(rotuloRapido(90)).toBe('+1h30')
  })

  it('meta só de hoje muda o foguinho só naquele dia', async () => {
    const hist: HistoricoMetas[] = [{ desde: '2026-01-01', metas: { 1: [60, 60, 60, 60, 60, 60, 60] } }]
    await salvarMetasDoDia('2026-11-30', { 1: 30 })
    const doDia = await db.metasDia.toArray()
    expect(metasEfetivas(hist, doDia, '2026-11-30')[1][1]).toBe(30) // segunda
    expect(metasEfetivas(hist, doDia, '2026-11-29')[1][0]).toBe(60)
    const sessoes = [bloco(1, '2026-11-30', 0.5, 8)]
    expect(calcularFoguinho(sessoes, hist, em('2026-11-30', 15), doDia).hoje).toBe('cumprido')
    expect(calcularFoguinho(sessoes, hist, em('2026-11-30', 15), []).hoje).toBe('pendente')
    await salvarMetasDoDia('2026-11-30', {})
    expect(await db.metasDia.count()).toBe(0)
  })
})
