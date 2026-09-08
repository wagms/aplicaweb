import { describe, it, expect, vi, beforeEach } from 'vitest'

vi.mock('@/auth/guarda', () => ({ exigirUsuario: vi.fn() }))
vi.mock('@/dados/locais', () => ({ apagarLocal: vi.fn() }))
vi.mock('next/cache', () => ({ revalidatePath: vi.fn() }))

import { exigirUsuario } from '@/auth/guarda'
import { apagarLocal } from '@/dados/locais'
import { removerLocal } from './acoes'

function formulario(campos: Record<string, string>): FormData {
  const dados = new FormData()
  for (const [chave, valor] of Object.entries(campos)) dados.set(chave, valor)
  return dados
}

beforeEach(() => {
  vi.clearAllMocks()
  vi.mocked(exigirUsuario).mockResolvedValue({
    id: 'u1',
    nome: 'Wagner',
    email: 'w@exemplo.com',
    papel: 'USUARIO',
    precisaTrocarSenha: false,
  })
})

describe('removerLocal', () => {
  it('apaga o local quando ele nunca foi usado', async () => {
    vi.mocked(apagarLocal).mockResolvedValue({ apagado: true, aplicacoes: 0 })

    const estado = await removerLocal({}, formulario({ id: 'l1' }))

    expect(apagarLocal).toHaveBeenCalledWith('u1', 'l1')
    expect(estado.erro).toBeUndefined()
  })

  it('recusa e explica quando o local já tem aplicações, em vez de apagar histórico', async () => {
    vi.mocked(apagarLocal).mockResolvedValue({ apagado: false, aplicacoes: 12 })

    const estado = await removerLocal({}, formulario({ id: 'l1' }))

    expect(estado.erro).toContain('12')
    expect(estado.erro?.toLowerCase()).toContain('em uso')
  })

  it('usa o id do usuário da sessão, nunca um id vindo do formulário', async () => {
    vi.mocked(apagarLocal).mockResolvedValue({ apagado: true, aplicacoes: 0 })

    await removerLocal({}, formulario({ id: 'l1', usuarioId: 'de-outra-pessoa' }))

    expect(apagarLocal).toHaveBeenCalledWith('u1', 'l1')
  })

  it('não chama o banco quando o formulário vem sem id', async () => {
    const estado = await removerLocal({}, formulario({}))

    expect(apagarLocal).not.toHaveBeenCalled()
    expect(estado.erro).toBeTruthy()
  })
})
