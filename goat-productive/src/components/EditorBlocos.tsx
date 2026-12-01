import { memo, useEffect, useRef } from 'react'
import { useCreateBlockNote } from '@blocknote/react'
import { BlockNoteView } from '@blocknote/mantine'
import { pt } from '@blocknote/core/locales'
import type { PartialBlock } from '@blocknote/core'
import '@blocknote/core/fonts/inter.css'
import '@blocknote/mantine/style.css'
import { imagemParaDataUrl } from '../lib/paginas'

/*
  EDITOR EM BLOCOS (BlockNote) — usado nas Páginas e nos Roteiros
  - Digite "/" para inserir: títulos, listas, checklist, citação, imagem,
    divisória, lista expansível (toggle), tabela, código…
  - Arraste blocos pela alça "⋮⋮" à esquerda.
  - Imagens ficam guardadas dentro da própria página (até 3 MB cada).

  SALVAMENTO: o editor espera você parar de digitar (0,5 s) e salva direto.
  Ele NÃO atualiza o estado da tela a cada tecla (isso causava um loop de
  atualizações no React quando o menu "/" estava aberto).
  Ao sair da tela, salva na hora o que estiver pendente.
*/

export type EstadoSalvo = 'salvo' | 'pendente' | 'erro'

const ESPERA_MS = 500

export default memo(function EditorBlocos({
  conteudo,
  salvar,
  aoEstado,
}: {
  conteudo: unknown[]
  salvar: (blocos: unknown[]) => Promise<void>
  aoEstado: (estado: EstadoSalvo) => void
}) {
  const editor = useCreateBlockNote({
    initialContent: conteudo.length ? (conteudo as PartialBlock[]) : undefined,
    dictionary: {
      ...pt,
      placeholders: { ...pt.placeholders, emptyDocument: 'Digite "/" para ver os blocos…', default: 'Digite "/" para comandos' },
    },
    uploadFile: (arquivo: File) => imagemParaDataUrl(arquivo),
  })

  // Sempre a versão mais nova das funções, sem recriar o editor
  const salvarRef = useRef(salvar)
  const aoEstadoRef = useRef(aoEstado)
  useEffect(() => {
    salvarRef.current = salvar
    aoEstadoRef.current = aoEstado
  })

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)

  function salvarAgora() {
    timer.current = null
    salvarRef.current(editor.document as unknown[]).then(
      () => aoEstadoRef.current('salvo'),
      () => aoEstadoRef.current('erro'),
    )
  }

  function aoMudar() {
    const jaPendente = timer.current !== null
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(salvarAgora, ESPERA_MS)
    // Avisa "Salvando…" fora do ciclo do editor (setTimeout 0), uma vez por rajada
    if (!jaPendente) setTimeout(() => aoEstadoRef.current('pendente'), 0)
  }

  // Ao sair da tela: salva o que ainda não foi salvo
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current)
        void salvarRef.current(editor.document as unknown[])
      }
    },
    [editor],
  )

  return <BlockNoteView editor={editor} theme="dark" onChange={aoMudar} className="editor-goat" />
})
