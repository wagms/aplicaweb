import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/dados/prisma', () => ({
  prisma: {
    usuario: { findUniqueOrThrow: vi.fn(), update: vi.fn() },
    sessao: { deleteMany: vi.fn() },
    $transaction: vi.fn((operacoes: unknown[]) => Promise.all(operacoes)),
  },
}))
vi.mock('@/auth/sessao', () => ({ lerSessao: vi.fn(), criarSessao: vi.fn() }))
vi.mock('@/auth/senha', () => ({ verificarSenha: vi.fn(), hashSenha: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: vi.fn((destino: string) => {
    throw new Error(`REDIRECIONOU:${destino}`)
  }),
}))

import { prisma } from '@/dados/prisma'
import { lerSessao, criarSessao } from '@/auth/sessao'
import { verificarSenha, hashSenha } from '@/auth/senha'
import { trocarSenha } from './acoes'

const SESSAO = {
  id: 'u1',
  nome: 'Wagner',
  email: 'w@exemplo.com',
  papel: 'USUARIO' as const,
  precisaTrocarSenha: true,
}

function formulario(campos: Record<string, string>): FormData {
  const dados = new FormData()
  for (const [chave, valor] of Object.entries(campos)) dados.set(chave, valor)
  return dados
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(lerSessao).mockResolvedValue(SESSAO)
  vi.mocked(prisma.usuario.findUniqueOrThrow).mockResolvedValue({
    id: 'u1',
    senhaHash: 'hash-da-atual',
  } as never)
  vi.mocked(hashSenha).mockResolvedValue('hash-da-nova')
  vi.mocked(verificarSenha).mockResolvedValue(true)
})

describe('trocarSenha', () => {
  it('recusa quando a senha atual não confere e não grava nada', async () => {
    vi.mocked(verificarSenha).mockResolvedValue(false)

    const estado = await trocarSenha(
      {},
      formulario({ senhaAtual: 'errada', senha: 'novasenha1', confirmacao: 'novasenha1' }),
    )

    expect(estado.erro).toBeTruthy()
    expect(prisma.usuario.update).not.toHaveBeenCalled()
    expect(prisma.sessao.deleteMany).not.toHaveBeenCalled()
  })

  it('exige a senha atual mesmo quando a troca é obrigatória', async () => {
    const estado = await trocarSenha(
      {},
      formulario({ senha: 'novasenha1', confirmacao: 'novasenha1' }),
    )

    expect(estado.erro).toBeTruthy()
    expect(prisma.usuario.update).not.toHaveBeenCalled()
  })

  it('recusa quando a nova senha é igual à atual', async () => {
    const estado = await trocarSenha(
      {},
      formulario({ senhaAtual: 'novasenha1', senha: 'novasenha1', confirmacao: 'novasenha1' }),
    )

    expect(estado.erro).toBeTruthy()
    expect(prisma.usuario.update).not.toHaveBeenCalled()
  })

  it('grava o hash novo e depois derruba toda sessão do usuário e emite uma nova', async () => {
    await expect(
      trocarSenha(
        {},
        formulario({ senhaAtual: 'atual123', senha: 'novasenha1', confirmacao: 'novasenha1' }),
      ),
    ).rejects.toThrow('REDIRECIONOU:/inicio')

    expect(prisma.usuario.update).toHaveBeenCalledWith({
      where: { id: 'u1' },
      data: { senhaHash: 'hash-da-nova', precisaTrocarSenha: false },
    })
    expect(prisma.sessao.deleteMany).toHaveBeenCalledWith({ where: { usuarioId: 'u1' } })
    expect(criarSessao).toHaveBeenCalledWith('u1')

    const gravou = vi.mocked(prisma.usuario.update).mock.invocationCallOrder[0]
    const apagou = vi.mocked(prisma.sessao.deleteMany).mock.invocationCallOrder[0]
    const criou = vi.mocked(criarSessao).mock.invocationCallOrder[0]
    expect(gravou).toBeLessThan(apagou)
    expect(apagou).toBeLessThan(criou)
  })

  it('grava a senha e derruba as sessões na MESMA transação', async () => {
    await expect(
      trocarSenha(
        {},
        formulario({ senhaAtual: 'atual123', senha: 'novasenha1', confirmacao: 'novasenha1' }),
      ),
    ).rejects.toThrow('REDIRECIONOU:/inicio')

    // Fora de uma transação, uma falha entre as duas escritas deixaria a senha
    // trocada com as sessões antigas ainda válidas.
    expect(prisma.$transaction).toHaveBeenCalledTimes(1)
    expect(vi.mocked(prisma.$transaction).mock.calls[0][0]).toHaveLength(2)
  })

  it('manda para o login, e não para o início, quando a sessão nova falha', async () => {
    vi.mocked(criarSessao).mockRejectedValue(new Error('banco fora'))

    await expect(
      trocarSenha(
        {},
        formulario({ senhaAtual: 'atual123', senha: 'novasenha1', confirmacao: 'novasenha1' }),
      ),
    ).rejects.toThrow('REDIRECIONOU:/entrar')
  })

  it('manda para o login quando não há sessão', async () => {
    vi.mocked(lerSessao).mockResolvedValue(null)

    await expect(trocarSenha({}, formulario({}))).rejects.toThrow('REDIRECIONOU:/entrar')
    expect(prisma.usuario.update).not.toHaveBeenCalled()
  })
})
