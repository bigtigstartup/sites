/*
  ROTEIROS DE VÍDEO
  Etapas do quadro: Ideia → Roteiro → Gravação → Edição → Postado
*/

import { db, type Roteiro, type StatusRoteiro } from '../db/banco'

export const ETAPAS_ROTEIRO: { id: StatusRoteiro; rotulo: string; cor: string }[] = [
  { id: 'ideia', rotulo: 'Ideia', cor: '#a78bfa' },
  { id: 'roteiro', rotulo: 'Roteiro', cor: '#5b8def' },
  { id: 'gravacao', rotulo: 'Gravação', cor: '#f472b6' },
  { id: 'edicao', rotulo: 'Edição', cor: '#facc15' },
  { id: 'postado', rotulo: 'Postado', cor: '#34d399' },
]

export async function criarRoteiro(titulo = '', status: StatusRoteiro = 'ideia'): Promise<number> {
  const agora = Date.now()
  return (await db.roteiros.add({
    titulo,
    conteudo: [],
    texto: '',
    status,
    ordem: await db.roteiros.count(),
    criadoEm: agora,
    atualizadoEm: agora,
  })) as number
}

export async function atualizarRoteiro(id: number, mudancas: Partial<Roteiro>): Promise<void> {
  await db.roteiros.update(id, { ...mudancas, atualizadoEm: Date.now() })
}

export async function apagarRoteiro(id: number): Promise<void> {
  await db.roteiros.delete(id)
}

/** Primeira imagem do roteiro (usada como capa no cartão do quadro). */
export function primeiraImagem(conteudo: unknown[]): string | null {
  for (const b of conteudo as { type?: string; props?: { url?: string }; children?: unknown[] }[]) {
    if (b?.type === 'image' && b.props?.url) return b.props.url
    const filha = b?.children ? primeiraImagem(b.children) : null
    if (filha) return filha
  }
  return null
}
