'use client'

import { useActionState } from 'react'
import { criarConta } from './acoes'
import type { EstadoConta } from './estado'

export function NovaConta() {
  const [estado, acao, enviando] = useActionState(criarConta, {} as EstadoConta)

  return (
    <form action={acao} className="formulario">
      <label htmlFor="nome">Nome</label>
      <input id="nome" name="nome" required />

      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" required />

      <label htmlFor="senha">Senha temporária</label>
      <input id="senha" name="senha" type="password" minLength={8} required />

      <label htmlFor="papel">Tipo de conta</label>
      <select id="papel" name="papel" defaultValue="USUARIO">
        <option value="USUARIO">Usuário comum</option>
        <option value="ADMIN">Administrador</option>
      </select>

      {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}
      {estado.aviso && <p role="status">{estado.aviso}</p>}

      <button type="submit" disabled={enviando}>
        {enviando ? 'Criando…' : 'Criar conta'}
      </button>
    </form>
  )
}
