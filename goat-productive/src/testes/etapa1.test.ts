import { beforeEach, describe, expect, it } from 'vitest'
import { conferirSenha, criarSenha, validarSenhaNova } from '../lib/senha'
import { gerarBackup, restaurarBackup } from '../lib/backup'
import { db, lerConfig, salvarConfig } from '../db/banco'

describe('senha do cadeado', () => {
  it('aceita a senha certa e recusa a errada', async () => {
    const guardada = await criarSenha('minhaSenha123')
    expect(guardada.hash).not.toContain('minhaSenha123')
    expect(await conferirSenha('minhaSenha123', guardada)).toBe(true)
    expect(await conferirSenha('outra', guardada)).toBe(false)
  })

  it('gera hashes diferentes para a mesma senha (sal aleatório)', async () => {
    const a = await criarSenha('igual123')
    const b = await criarSenha('igual123')
    expect(a.hash).not.toBe(b.hash)
  })

  it('valida senha nova', () => {
    expect(validarSenhaNova('123', '123')).toMatch(/6 caracteres/)
    expect(validarSenhaNova('123456', '654321')).toMatch(/não são iguais/)
    expect(validarSenhaNova('123456', '123456')).toBeNull()
  })
})

describe('backup', () => {
  beforeEach(async () => {
    await db.config.clear()
  })

  it('exporta e restaura os dados', async () => {
    await salvarConfig('teste', 42)
    const backup = await gerarBackup()
    await salvarConfig('teste', 99)
    await restaurarBackup(JSON.parse(JSON.stringify(backup)))
    expect(await lerConfig('teste')).toBe(42)
  })

  it('recusa arquivo que não é backup e não mexe nos dados', async () => {
    await salvarConfig('teste', 1)
    await expect(restaurarBackup({ qualquer: 'coisa' })).rejects.toThrow(/não é um backup/)
    expect(await lerConfig('teste')).toBe(1)
  })
})
