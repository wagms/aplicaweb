'use client'

import { useActionState } from 'react'
import { removerLocal } from './acoes'
import type { EstadoLocal } from './estado'

const inicial: EstadoLocal = {}

/**
 * Apagar é destrutivo e fica atrás de um passo a mais, de propósito. Quando o
 * local já tem aplicações, a ação recusa e explica — a mensagem aparece aqui.
 */
export function ApagarLocal({ id, nome }: { id: string; nome: string }) {
  const [estado, acao, enviando] = useActionState(removerLocal, inicial)

  return (
    <details className="apagar-local">
      <summary>Apagar</summary>

      <form action={acao}>
        <input type="hidden" name="id" value={id} />
        <p className="ajuda">
          Apagar <strong>{nome}</strong> tira o local da lista para sempre. Isso não pode ser
          desfeito.
        </p>

        {estado.erro && (
          <p role="alert" className="erro">
            {estado.erro}
          </p>
        )}

        <button type="submit" className="botao-perigo" disabled={enviando}>
          {enviando ? 'Apagando…' : `Apagar ${nome}`}
        </button>
      </form>
    </details>
  )
}
