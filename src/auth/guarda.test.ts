import { describe, it, expect } from 'vitest'
import { destinoPermitido } from './guarda'
import type { UsuarioSessao } from './sessao'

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
