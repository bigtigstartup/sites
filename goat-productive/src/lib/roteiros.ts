/*
  ROTEIROS DE VÍDEO
  Etapas do quadro: Ideia → Roteiro → Gravação → Edição → Postado
*/

import { db, type Roteiro, type StatusRoteiro } from '../db/banco'
import { novoId } from './util'

export const ETAPAS_ROTEIRO: { id: StatusRoteiro; rotulo: string }[] = [
  { id: 'ideia', rotulo: 'Ideia' },
  { id: 'roteiro', rotulo: 'Roteiro' },
  { id: 'gravacao', rotulo: 'Gravação' },
  { id: 'edicao', rotulo: 'Edição' },
  { id: 'postado', rotulo: 'Postado' },
]

export const TIPOS_NOTA = {
  meme: '😂 Meme',
  som: '🔊 Efeito sonoro',
  zoom: '🔍 Zoom',
  outro: '✏️ Outro',
} as const

export async function criarRoteiro(titulo = '', status: StatusRoteiro = 'ideia'): Promise<number> {
  const agora = Date.now()
  return (await db.roteiros.add({
    titulo,
    gancho: '',
    cenas: [{ id: novoId(), titulo: 'Cena 1', texto: '' }],
    notasEdicao: [],
    thumbnailIdeia: '',
    thumbnailImagem: null,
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
