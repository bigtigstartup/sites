/** Gera um id curto e único (para itens dentro de listas: checklist, cenas…). */
export function novoId(): string {
  return crypto.randomUUID().slice(0, 8)
}

/** Formata centavos como dinheiro brasileiro: 123456 → "R$ 1.234,56". */
export function formatarReais(centavos: number): string {
  return (centavos / 100).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

/**
 * Converte o que você digitou em centavos. Aceita "1.234,56", "1234.56", "1234", "-50".
 * Devolve null se não for um número válido.
 */
export function lerReais(texto: string): number | null {
  let t = texto.trim().replace(/[R$\s]/g, '')
  if (!t) return null
  if (t.includes(',')) {
    t = t.replace(/\./g, '').replace(',', '.') // "1.234,56" → "1234.56"
  } else if (/^-?\d{1,3}(\.\d{3})+$/.test(t)) {
    t = t.replace(/\./g, '') // "5.000" ou "1.500.000" = pontos de milhar
  }
  const n = Number(t)
  if (!Number.isFinite(n)) return null
  return Math.round(n * 100)
}

/** "2026-12-25" → "25/12/2026". */
export function formatarData(dia: string | null): string {
  if (!dia) return ''
  const [a, m, d] = dia.split('-')
  return `${d}/${m}/${a}`
}

/** Limita um número entre mínimo e máximo. */
export const limitar = (n: number, min: number, max: number) => Math.min(max, Math.max(min, n))
