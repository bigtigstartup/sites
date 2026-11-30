import { createContext, useContext, useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { Lock } from 'lucide-react'
import { lerConfig, salvarConfig } from '../db/banco'
import { conferirSenha, criarSenha, validarSenhaNova, type SenhaGuardada } from '../lib/senha'

/*
  CADEADO (o "login" do app)
  --------------------------
  - Na primeira vez: você cria uma senha.
  - Depois: o app pede a senha sempre que é aberto numa aba nova.
  - Enquanto a aba estiver aberta, fica desbloqueado (guardado no sessionStorage,
    que some quando a aba/janela fecha).
*/

const CHAVE_SENHA = 'senha'
const CHAVE_SESSAO = 'goat-desbloqueado'

interface CadeadoContexto {
  bloquear: () => void
}

const Contexto = createContext<CadeadoContexto>({ bloquear: () => {} })

/** Use em qualquer tela para ter o botão "bloquear". */
export const useCadeado = () => useContext(Contexto)

function sessaoAberta(): boolean {
  try {
    return sessionStorage.getItem(CHAVE_SESSAO) === '1'
  } catch {
    return false
  }
}

function marcarSessao(aberta: boolean) {
  try {
    if (aberta) sessionStorage.setItem(CHAVE_SESSAO, '1')
    else sessionStorage.removeItem(CHAVE_SESSAO)
  } catch {
    /* navegador sem sessionStorage: só pede a senha de novo depois */
  }
}

type Estado = 'carregando' | 'criar' | 'bloqueado' | 'aberto'

export function Cadeado({ children }: { children: ReactNode }) {
  const [estado, setEstado] = useState<Estado>('carregando')
  const [guardada, setGuardada] = useState<SenhaGuardada>()

  // Ao abrir: descobre se já existe senha e se a aba já foi desbloqueada.
  useEffect(() => {
    lerConfig<SenhaGuardada>(CHAVE_SENHA).then((s) => {
      setGuardada(s)
      if (!s) setEstado('criar')
      else setEstado(sessaoAberta() ? 'aberto' : 'bloqueado')
    })
  }, [])

  const bloquear = () => {
    marcarSessao(false)
    setEstado('bloqueado')
  }

  if (estado === 'carregando') {
    return <div className="grid min-h-dvh place-items-center text-suave">Carregando…</div>
  }

  if (estado === 'aberto') {
    return <Contexto.Provider value={{ bloquear }}>{children}</Contexto.Provider>
  }

  return (
    <TelaSenha
      modo={estado}
      aoCriar={async (senha) => {
        const nova = await criarSenha(senha)
        await salvarConfig(CHAVE_SENHA, nova)
        setGuardada(nova)
        marcarSessao(true)
        setEstado('aberto')
      }}
      aoEntrar={async (senha) => {
        if (!guardada || !(await conferirSenha(senha, guardada))) return false
        marcarSessao(true)
        setEstado('aberto')
        return true
      }}
    />
  )
}

/** Formulário de criar senha / entrar. */
function TelaSenha(props: {
  modo: 'criar' | 'bloqueado'
  aoCriar: (senha: string) => Promise<void>
  aoEntrar: (senha: string) => Promise<boolean>
}) {
  const [senha, setSenha] = useState('')
  const [confirmacao, setConfirmacao] = useState('')
  const [erro, setErro] = useState<string | null>(null)
  const [enviando, setEnviando] = useState(false)
  const criando = props.modo === 'criar'

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(null)
    if (criando) {
      const problema = validarSenhaNova(senha, confirmacao)
      if (problema) return setErro(problema)
    }
    setEnviando(true)
    try {
      if (criando) await props.aoCriar(senha)
      else if (!(await props.aoEntrar(senha))) setErro('Senha incorreta.')
    } catch {
      setErro('Algo deu errado. Tente de novo.')
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="grid min-h-dvh place-items-center px-4">
      <form onSubmit={enviar} className="vidro w-full max-w-sm p-6 sm:p-8" noValidate>
        <div className="mb-6 flex items-center gap-3">
          <div className="grid size-11 place-items-center rounded-xl border border-borda bg-marinho">
            <Lock className="size-5 text-azul" aria-hidden />
          </div>
          <div>
            <h1 className="text-lg font-semibold">GOAT Productive</h1>
            <p className="text-sm text-suave">
              {criando ? 'Crie sua senha para proteger o app' : 'Digite sua senha para entrar'}
            </p>
          </div>
        </div>

        <label className="mb-1 block text-sm text-suave" htmlFor="senha">
          Senha
        </label>
        <input
          id="senha"
          type="password"
          autoFocus
          autoComplete={criando ? 'new-password' : 'current-password'}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
          aria-invalid={!!erro}
          aria-describedby={erro ? 'erro-senha' : undefined}
          className="mb-4 w-full rounded-lg border border-borda bg-black/40 px-3 py-2.5 outline-none focus:border-azul"
        />

        {criando && (
          <>
            <label className="mb-1 block text-sm text-suave" htmlFor="confirmacao">
              Repita a senha
            </label>
            <input
              id="confirmacao"
              type="password"
              autoComplete="new-password"
              value={confirmacao}
              onChange={(e) => setConfirmacao(e.target.value)}
              className="mb-4 w-full rounded-lg border border-borda bg-black/40 px-3 py-2.5 outline-none focus:border-azul"
            />
          </>
        )}

        {erro && (
          <p id="erro-senha" role="alert" className="mb-4 text-sm text-perigo">
            {erro}
          </p>
        )}

        <button
          type="submit"
          disabled={enviando}
          className="w-full rounded-lg bg-azul px-4 py-2.5 font-medium text-white transition hover:brightness-110 disabled:opacity-60"
        >
          {enviando ? 'Aguarde…' : criando ? 'Criar senha e entrar' : 'Entrar'}
        </button>

        {criando && (
          <p className="mt-4 text-xs leading-relaxed text-suave">
            Seus dados ficam salvos só neste navegador. Não há como recuperar a senha:
            se esquecer, será preciso apagar os dados do app.
          </p>
        )}
      </form>
    </main>
  )
}
