'use client'

import { useActionState } from 'react'
import { entrar, type EstadoLogin } from './acoes'

const inicial: EstadoLogin = {}

export default function Entrar() {
  const [estado, acao, enviando] = useActionState(entrar, inicial)

  return (
    <main className="entrar">
      <h1>AplicaWeb</h1>
      <p className="entrar__linha">Acompanhe suas aplicações e seu progresso.</p>

      <form action={acao} className="formulario">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required />

        <label htmlFor="senha">Senha</label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
        />

        {estado.erro && (
          <p role="alert" className="erro">
            {estado.erro}
          </p>
        )}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
