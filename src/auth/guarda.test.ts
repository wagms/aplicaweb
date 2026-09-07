import { describe, it, expect, vi } from 'vitest'
import { destinoPermitido, exigirAdmin, exigirUsuario } from './guarda'
import type { UsuarioSessao } from './sessao'

// Mocks usados só pelo bloco "exigirAdmin / exigirUsuario" abaixo: provam que cada
// wrapper avalia a rota representativa certa (admin/usuário), sem exercitar cookies
// nem banco de verdade.
vi.mock('./sessao', () => ({
  lerSessao: vi.fn(),
}))
vi.mock('next/navigation', () => ({
  redirect: vi.fn((rota: string) => {
    throw new Error(`REDIRECT:${rota}`)
  }),
}))

import { lerSessao } from './sessao'
import { redirect } from 'next/navigation'

const comum: UsuarioSessao = {
  id: 'u1',
  nome: 'Comum',
  email: 'comum@exemplo.com',
  papel: 'USUARIO',
  precisaTrocarSenha: false,
}

const admin: UsuarioSessao = { ...comum, id: 'u2', papel: 'ADMIN' }
const novato: UsuarioSessao = { ...comum, id: 'u3', precisaTrocarSenha: true }

describe('destinoPermitido', () => {
  it('manda visitante sem sessão para o login', () => {
    expect(destinoPermitido(null, '/inicio')).toEqual({
      permitido: false,
      redirecionarPara: '/entrar',
    })
  })

  it('deixa visitante sem sessão ver o login', () => {
    expect(destinoPermitido(null, '/entrar')).toEqual({ permitido: true })
  })

  it('prende quem tem senha temporária na troca de senha', () => {
    expect(destinoPermitido(novato, '/inicio')).toEqual({
      permitido: false,
      redirecionarPara: '/trocar-senha',
    })
    expect(destinoPermitido(novato, '/progresso')).toEqual({
      permitido: false,
      redirecionarPara: '/trocar-senha',
    })
    expect(destinoPermitido(novato, '/trocar-senha')).toEqual({ permitido: true })
  })

  it('nega a área de admin ao usuário comum', () => {
    expect(destinoPermitido(comum, '/admin')).toEqual({
      permitido: false,
      redirecionarPara: '/inicio',
    })
    expect(destinoPermitido(comum, '/admin/novo')).toEqual({
      permitido: false,
      redirecionarPara: '/inicio',
    })
  })

  it('libera a área de admin ao administrador', () => {
    expect(destinoPermitido(admin, '/admin')).toEqual({ permitido: true })
  })

  it('libera as telas comuns a qualquer usuário autenticado', () => {
    for (const rota of ['/inicio', '/registrar', '/historico', '/progresso', '/ajustes']) {
      expect(destinoPermitido(comum, rota)).toEqual({ permitido: true })
      expect(destinoPermitido(admin, rota)).toEqual({ permitido: true })
    }
  })

  it('tira quem já está logado da tela de login', () => {
    expect(destinoPermitido(comum, '/entrar')).toEqual({
      permitido: false,
      redirecionarPara: '/inicio',
    })
  })
})

describe('exigirAdmin / exigirUsuario', () => {
  it('exigirAdmin nega usuário comum e redireciona para /inicio', async () => {
    vi.mocked(lerSessao).mockResolvedValue(comum)

    await expect(exigirAdmin()).rejects.toThrow('REDIRECT:/inicio')
    expect(redirect).toHaveBeenCalledWith('/inicio')
  })

  it('exigirUsuario libera o mesmo usuário comum sem redirecionar', async () => {
    vi.mocked(lerSessao).mockResolvedValue(comum)

    await expect(exigirUsuario()).resolves.toEqual(comum)
    expect(redirect).not.toHaveBeenCalled()
  })
})
