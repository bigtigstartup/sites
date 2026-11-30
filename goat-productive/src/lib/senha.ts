/*
  SENHA DO CADEADO
  ----------------
  A senha NUNCA é guardada como texto. Guardamos só um "hash":
  uma impressão digital da senha feita com PBKDF2 (padrão do navegador).
  Para conferir, refazemos o hash da senha digitada e comparamos.

  Atenção: sem servidor, isso é uma tranca de tela, não um cofre.
  Ela impede que alguém abra o app no seu aparelho, mas quem tiver
  acesso técnico ao navegador ainda consegue ler o banco local.
*/

const ITERACOES = 210_000 // quanto maior, mais lento para quem tenta adivinhar

export interface SenhaGuardada {
  sal: string // valor aleatório misturado à senha (em base64)
  hash: string // resultado final (em base64)
  iteracoes: number
}

function paraBase64(bytes: ArrayBuffer | Uint8Array): string {
  const arr = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes)
  return btoa(String.fromCharCode(...arr))
}

function deBase64(texto: string): Uint8Array<ArrayBuffer> {
  return Uint8Array.from(atob(texto), (c) => c.charCodeAt(0))
}

async function calcularHash(senha: string, sal: Uint8Array<ArrayBuffer>, iteracoes: number) {
  const chave = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(senha),
    'PBKDF2',
    false,
    ['deriveBits'],
  )
  const bits = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: iteracoes },
    chave,
    256,
  )
  return paraBase64(bits)
}

/** Cria o hash de uma senha nova (para guardar). */
export async function criarSenha(senha: string): Promise<SenhaGuardada> {
  const sal = crypto.getRandomValues(new Uint8Array(16))
  const hash = await calcularHash(senha, sal, ITERACOES)
  return { sal: paraBase64(sal), hash, iteracoes: ITERACOES }
}

/** Confere se a senha digitada bate com a guardada. */
export async function conferirSenha(senha: string, guardada: SenhaGuardada): Promise<boolean> {
  const hash = await calcularHash(senha, deBase64(guardada.sal), guardada.iteracoes)
  return hash === guardada.hash
}

/** Regra mínima de senha. Devolve a mensagem de erro, ou null se estiver ok. */
export function validarSenhaNova(senha: string, confirmacao: string): string | null {
  if (senha.length < 6) return 'A senha precisa ter pelo menos 6 caracteres.'
  if (senha !== confirmacao) return 'As senhas não são iguais.'
  return null
}
