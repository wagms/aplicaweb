import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/dados/prisma', () => ({
  prisma: { usuario: { findUnique: vi.fn() } },
}))
vi.mock('@/auth/senha', () => ({ verificarSenha: vi.fn() }))
vi.mock('@/auth/sessao', () => ({ criarSessao: vi.fn() }))
vi.mock('next/navigation', () => ({
  redirect: vi.fn((destino: string) => {
    throw new Error(`REDIRECIONOU:${destino}`)
  }),
}))

import { prisma } from '@/dados/prisma'
import { verificarSenha } from '@/auth/senha'
import { entrar } from './acoes'

function formulario(campos: Record<string, string>): FormData {
  const dados = new FormData()
  for (const [chave, valor] of Object.entries(campos)) dados.set(chave, valor)
  return dados
}

const CREDENCIAIS = { email: 'wagner@exemplo.com', senha: 'uma-senha-qualquer' }

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(verificarSenha).mockResolvedValue(false)
})

describe('entrar', () => {
  it('devolve mensagem legível quando o banco está inacessível, em vez de estourar', async () => {
    vi.mocked(prisma.usuario.findUnique).mockRejectedValue(
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
    )

    const estado = await entrar({}, formulario(CREDENCIAIS))

    expect(estado.erro).toBeTruthy()
    // A causa fica no log do servidor; a tela nunca mostra detalhe de infraestrutura.
    expect(estado.erro).not.toContain('ECONNREFUSED')
    expect(estado.erro).not.toContain('127.0.0.1')
  })

  it('registra a causa no log do servidor para o diagnóstico ser possível', async () => {
    const registro = vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.mocked(prisma.usuario.findUnique).mockRejectedValue(
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
    )

    await entrar({}, formulario(CREDENCIAIS))

    expect(registro).toHaveBeenCalled()
    // Error não sobrevive a JSON.stringify: a causa tem que ser lida do próprio objeto.
    const [rotulo, causa] = registro.mock.calls[0]
    expect(String(rotulo)).toContain('[entrar]')
    expect((causa as Error).message).toContain('ECONNREFUSED')
    registro.mockRestore()
  })

  it('continua sem revelar quem tem conta quando o banco responde', async () => {
    vi.mocked(prisma.usuario.findUnique).mockResolvedValue(null)

    const estado = await entrar({}, formulario(CREDENCIAIS))

    expect(estado.erro).toBe('E-mail ou senha não conferem.')
    // O hash-isca tem que rodar mesmo sem usuário, senão o tempo de resposta entrega o fato.
    expect(verificarSenha).toHaveBeenCalled()
  })
})
