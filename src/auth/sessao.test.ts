import { describe, it, expect, vi, beforeEach } from 'vitest'

type CookieGravado = {
  value: string
  httpOnly?: boolean
  sameSite?: string
  secure?: boolean
  path?: string
  expires?: Date
}

const cookieStore = new Map<string, CookieGravado>()

vi.mock('next/headers', () => ({
  cookies: async () => ({
    set: (nome: string, valor: string, opcoes: Record<string, unknown>) => {
      cookieStore.set(nome, { value: valor, ...opcoes })
    },
    get: (nome: string) => {
      const gravado = cookieStore.get(nome)
      return gravado ? { value: gravado.value } : undefined
    },
    delete: (nome: string) => {
      cookieStore.delete(nome)
    },
  }),
}))

const sessoesGravadas: { tokenHash: string; usuarioId: string; expiraEm: Date }[] = []

vi.mock('@/dados/prisma', () => ({
  prisma: {
    sessao: {
      create: async ({ data }: { data: { tokenHash: string; usuarioId: string; expiraEm: Date } }) => {
        sessoesGravadas.push(data)
        return { id: 'sessao-fake', ...data }
      },
    },
  },
}))

const { criarSessao, sessaoValida } = await import('./sessao')
const { hashToken } = await import('./senha')

describe('sessaoValida', () => {
  const agora = new Date('2026-09-07T12:00:00Z')

  it('recusa quando não há sessão', () => {
    expect(sessaoValida(null, agora)).toBe(false)
  })

  it('recusa sessão expirada', () => {
    const expirada = {
      expiraEm: new Date('2026-09-06T12:00:00Z'),
      usuario: { ativo: true },
    }
    expect(sessaoValida(expirada, agora)).toBe(false)
  })

  it('recusa quando o usuário está inativo', () => {
    const usuarioInativo = {
      expiraEm: new Date('2026-09-08T12:00:00Z'),
      usuario: { ativo: false },
    }
    expect(sessaoValida(usuarioInativo, agora)).toBe(false)
  })

  it('aceita sessão não expirada com usuário ativo', () => {
    const valida = {
      expiraEm: new Date('2026-09-08T12:00:00Z'),
      usuario: { ativo: true },
    }
    expect(sessaoValida(valida, agora)).toBe(true)
  })
})

describe('criarSessao', () => {
  beforeEach(() => {
    cookieStore.clear()
    sessoesGravadas.length = 0
  })

  it('grava o cookie como httpOnly e no banco só o hash do token, nunca o token em claro', async () => {
    await criarSessao('usuario-1')

    const cookie = cookieStore.get('sessao')
    expect(cookie).toBeDefined()
    expect(cookie!.httpOnly).toBe(true)

    expect(sessoesGravadas).toHaveLength(1)
    const gravado = sessoesGravadas[0]
    expect(gravado.usuarioId).toBe('usuario-1')
    expect(gravado.tokenHash).not.toBe(cookie!.value)
    expect(gravado.tokenHash).toBe(hashToken(cookie!.value))
  })
})
