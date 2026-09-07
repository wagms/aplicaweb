import { describe, it, expect } from 'vitest'
import { hashSenha, verificarSenha, hashToken } from './senha'

describe('hashSenha', () => {
  it('gera um hash argon2id que não contém a senha', async () => {
    const resultado = await hashSenha('AdminWagner02050205!')
    expect(resultado).toMatch(/^\$argon2id\$/)
    expect(resultado).not.toContain('AdminWagner02050205!')
  })

  it('gera hashes diferentes para a mesma senha', async () => {
    const [a, b] = await Promise.all([hashSenha('admin123'), hashSenha('admin123')])
    expect(a).not.toBe(b)
  })
})

describe('verificarSenha', () => {
  it('aceita a senha correta', async () => {
    const armazenado = await hashSenha('admin123')
    expect(await verificarSenha(armazenado, 'admin123')).toBe(true)
  })

  it('recusa a senha errada', async () => {
    const armazenado = await hashSenha('admin123')
    expect(await verificarSenha(armazenado, 'admin124')).toBe(false)
  })

  it('recusa em vez de estourar quando o hash está corrompido', async () => {
    expect(await verificarSenha('não-é-um-hash', 'admin123')).toBe(false)
  })
})

describe('hashToken', () => {
  it('é determinístico e não devolve o token original', () => {
    const token = 'abc123'
    expect(hashToken(token)).toBe(hashToken(token))
    expect(hashToken(token)).not.toBe(token)
    expect(hashToken(token)).toHaveLength(64)
  })
})
