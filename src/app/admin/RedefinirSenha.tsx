'use client'

import { useActionState } from 'react'
import { resetarSenha } from './acoes'
import type { EstadoConta } from './estado'

export function RedefinirSenha({ id, nome }: { id: string; nome: string }) {
  const [estado, acao, enviando] = useActionState(resetarSenha, {} as EstadoConta)

  return (
    <form action={acao} className="redefinir-senha">
      <input type="hidden" name="id" value={id} />

      <label htmlFor={`senha-${id}`}>Nova senha temporária para {nome}</label>
      <input id={`senha-${id}`} name="senha" type="password" minLength={8} required />

      {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}
      {estado.aviso && <p role="status">{estado.aviso}</p>}

      <button type="submit" className="botao-discreto" disabled={enviando}>
        {enviando ? 'Redefinindo…' : 'Redefinir senha'}
      </button>
    </form>
  )
}
