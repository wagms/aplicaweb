'use client'

import { useActionState } from 'react'
import { trocarSenha, type EstadoTroca } from './acoes'

const inicial: EstadoTroca = {}

export default function TrocarSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, inicial)

  return (
    <main className="entrar">
      <h1>Defina sua senha</h1>
      <p className="entrar__linha">
        Digite sua senha atual e escolha uma nova para continuar.
      </p>

      <form action={acao} className="formulario">
        <label htmlFor="senhaAtual">Senha atual</label>
        <input
          id="senhaAtual"
          name="senhaAtual"
          type="password"
          autoComplete="current-password"
          required
        />

        <label htmlFor="senha">Nova senha</label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />

        <label htmlFor="confirmacao">Repita a nova senha</label>
        <input
          id="confirmacao"
          name="confirmacao"
          type="password"
          autoComplete="new-password"
          required
        />

        {estado.erro && (
          <p role="alert" className="erro">
            {estado.erro}
          </p>
        )}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar senha'}
        </button>
      </form>
    </main>
  )
}
