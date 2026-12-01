import { useEffect, useRef } from 'react'
import { useCreateBlockNote } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/mantine'
import { pt } from '@blocknote/core/locales'
import type { PartialBlock } from '@blocknote/core'
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import { imagemParaDataUrl } from '../lib/paginas'

/*
  EDITOR EM BLOCOS (BlockNote)
  - Digite "/" para inserir: títulos, listas, checklist, citação, imagem,
    divisória, toggle, tabela, código…
  - Arraste blocos pela alça "⋮⋮" à esquerda.
  - Imagens ficam guardadas dentro da própria página (até 3 MB cada).
  Este arquivo é carregado só quando você abre uma página (deixa o app mais leve).
*/

export default function EditorBlocos({ conteudo, aoMudar }: { conteudo: unknown[]; aoMudar: (blocos: unknown[]) => void }) {
  const editor = useCreateBlockNote({
    initialContent: conteudo.length ? (conteudo as PartialBlock[]) : undefined,
    dictionary: {
      ...pt,
      placeholders: { ...pt.placeholders, emptyDocument: 'Digite "/" para ver os blocos…', default: 'Digite "/" para comandos' },
    },
    uploadFile: (arquivo: File) => imagemParaDataUrl(arquivo),
  })

  // Guarda a função mais recente sem recriar o editor
  const aoMudarRef = useRef(aoMudar)
  useEffect(() => {
    aoMudarRef.current = aoMudar
  }, [aoMudar])

  return (
    <BlockNoteView
      editor={editor}
      theme="dark"
      onChange={() => aoMudarRef.current(editor.document as unknown[])}
      className="editor-goat"
    />
  )
}
