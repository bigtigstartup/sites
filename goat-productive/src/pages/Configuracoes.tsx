import { useRef, useState, type ChangeEvent } from 'react'
import { Download, Upload } from 'lucide-react'
import { baixarBackup, restaurarBackup } from '../lib/backup'
import { EditorCategorias } from '../components/EditorCategorias'
import { useConfirmar } from '../components/Confirmar'

/*
  CONFIGURAÇÕES
  - Categorias e metas diárias (por dia da semana)
  - Backup (exportar / importar)
*/
export function Configuracoes() {
  const arquivoRef = useRef<HTMLInputElement>(null)
  const [aviso, setAviso] = useState<{ tipo: 'ok' | 'erro'; texto: string } | null>(null)
  const confirmar = useConfirmar()

  async function importar(e: ChangeEvent<HTMLInputElement>) {
    const arquivo = e.target.files?.[0]
    e.target.value = '' // permite escolher o mesmo arquivo de novo
    if (!arquivo) return
    const confirmou = await confirmar({
      titulo: 'Importar backup?',
      mensagem: 'Isso vai SUBSTITUIR todos os dados deste aparelho pelos do backup (inclusive a senha).',
      botao: 'Importar',
    })
    if (!confirmou) return
    try {
      await restaurarBackup(JSON.parse(await arquivo.text()))
      setAviso({ tipo: 'ok', texto: 'Backup importado. Recarregando…' })
      setTimeout(() => location.reload(), 800)
    } catch (err) {
      setAviso({ tipo: 'erro', texto: err instanceof Error ? err.message : 'Arquivo inválido.' })
    }
  }

  return (
    <section>
      <h1 className="mb-4 text-2xl font-semibold">Configurações</h1>

      <div className="flex flex-col gap-4">
        <EditorCategorias />
  
        <div className="vidro p-6">
          <h2 className="text-lg font-medium">Backup dos dados</h2>
          <p className="mt-1 mb-4 text-sm text-suave">
            Seus dados ficam só neste navegador. Exporte um backup para guardar ou para levar
            ao celular/PC e importe lá.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => baixarBackup()}
              className="flex items-center gap-2 rounded-lg bg-azul px-4 py-2 text-sm font-medium text-white hover:brightness-110"
            >
              <Download className="size-4" aria-hidden /> Exportar backup
            </button>
            <button
              type="button"
              onClick={() => arquivoRef.current?.click()}
              className="flex items-center gap-2 rounded-lg border border-borda px-4 py-2 text-sm hover:bg-white/5"
            >
              <Upload className="size-4" aria-hidden /> Importar backup
            </button>
            <input ref={arquivoRef} type="file" accept="application/json,.json" hidden onChange={importar} />
          </div>
          {aviso && (
            <p role="status" className={`mt-4 text-sm ${aviso.tipo === 'ok' ? 'text-sucesso' : 'text-perigo'}`}>
            {aviso.texto}
          </p>
        )}
      </div>
      </div>
    </section>
  )
}
