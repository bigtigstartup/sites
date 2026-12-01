/*
  FUNÇÕES DE TEMPO
  ----------------
  "Dia" no app é sempre uma chave de texto AAAA-MM-DD no horário do seu aparelho
  (no Brasil, horário de Brasília). O dia vira à meia-noite.
*/

import type { Sessao } from '../db/banco'

export const UM_MINUTO = 60_000

const doisDigitos = (n: number) => String(n).padStart(2, '0')

/** Converte uma data/horário em chave de dia: "2026-11-30". */
export function chaveDia(data: Date | number): string {
  const d = new Date(data)
  return `${d.getFullYear()}-${doisDigitos(d.getMonth() + 1)}-${doisDigitos(d.getDate())}`
}

/** Meia-noite (início) do dia da chave. */
export function inicioDoDia(chave: string): Date {
  const [ano, mes, dia] = chave.split('-').map(Number)
  return new Date(ano, mes - 1, dia)
}

/** Soma (ou subtrai) dias de uma chave. */
export function somarDias(chave: string, dias: number): string {
  const d = inicioDoDia(chave)
  d.setDate(d.getDate() + dias)
  return chaveDia(d)
}

/** 0 = domingo … 6 = sábado. */
export function diaDaSemana(chave: string): number {
  return inicioDoDia(chave).getDay()
}

/**
 * Soma os SEGUNDOS feitos em cada dia, por categoria.
 * Resultado: { "2026-11-30": { 1: 3600, 2: 900 }, ... }
 * - Sessão rodando (fim = null) conta até "agora".
 * - Sessão que passa da meia-noite é dividida entre os dois dias.
 */
export function segundosPorDia(sessoes: Sessao[], agora: number) {
  const resultado: Record<string, Record<number, number>> = {}
  for (const s of sessoes) {
    const fim = s.fim ?? agora
    let trecho = s.inicio
    while (trecho < fim) {
      const dia = chaveDia(trecho)
      const proximaMeiaNoite = inicioDoDia(somarDias(dia, 1)).getTime()
      const fimTrecho = Math.min(fim, proximaMeiaNoite)
      const doDia = (resultado[dia] ??= {})
      doDia[s.categoriaId] = (doDia[s.categoriaId] ?? 0) + (fimTrecho - trecho) / 1000
      trecho = fimTrecho
    }
  }
  return resultado
}

/** 3725 segundos → "1h 02m"; 300 → "5m". */
export function formatarDuracao(segundos: number): string {
  const totalMin = Math.floor(Math.max(0, segundos) / 60)
  const h = Math.floor(totalMin / 60)
  const m = totalMin % 60
  if (h === 0) return `${m}m`
  return `${h}h ${doisDigitos(m)}m`
}

/** 3725 segundos → "01:02:05" (visor do cronômetro). */
export function formatarCronometro(segundos: number): string {
  const s = Math.floor(Math.max(0, segundos))
  return `${doisDigitos(Math.floor(s / 3600))}:${doisDigitos(Math.floor((s % 3600) / 60))}:${doisDigitos(s % 60)}`
}

export const NOMES_DIAS = ['Dom', 'Seg', 'Ter', 'Qua', 'Qui', 'Sex', 'Sáb']

/** Rótulo dos botões rápidos: 90 → "+1h30" ; 15 → "+15m" ; 60 → "+1h". */
export function rotuloRapido(min: number): string {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h === 0) return `+${m}m`
  return m ? `+${h}h${doisDigitos(m)}` : `+${h}h`
}
