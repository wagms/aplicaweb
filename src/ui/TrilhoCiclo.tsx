import type { CSSProperties } from 'react'
import { formatarContagem, formatarData } from './formato'

type Props = {
  ultimaEm: Date | null
  proximaEm: Date | null
  diasRestantes: number | null
  progresso: number
  atrasada: boolean
  /** Só na volta de um salvamento: o trilho reinicia, o único movimento do app. */
  reiniciando?: boolean
}

export function TrilhoCiclo({
  ultimaEm,
  proximaEm,
  diasRestantes,
  progresso,
  atrasada,
  reiniciando = false,
}: Props) {
  if (!ultimaEm || !proximaEm || diasRestantes === null) {
    return (
      <section className="trilho trilho--vazio">
        <p>Registre sua primeira aplicação para o ciclo começar.</p>
      </section>
    )
  }

  const posicao = 2 + progresso * 96

  return (
    <section className="trilho" data-atrasada={atrasada} data-testid="trilho">
      <svg viewBox="0 0 100 12" className="trilho__desenho" aria-hidden="true">
        <line x1="2" y1="6" x2="98" y2="6" className="trilho__linha" />
        <line x1="2" y1="6" x2={posicao} y2="6" className="trilho__percorrido" />
        <circle cx="2" cy="6" r="3" className="trilho__ponta" />
        <circle cx="98" cy="6" r="3" className="trilho__ponta trilho__ponta--fim" />

        {/* O trilho cheio do ciclo que acabou, drenando de volta para a origem. */}
        {reiniciando && (
          <line
            x1="2"
            y1="6"
            x2="98"
            y2="6"
            className="trilho__reinicio"
            data-testid="trilho-reinicio"
          />
        )}

        <circle
          cx={posicao}
          cy="6"
          r="4"
          className="trilho__hoje"
          data-testid="marcador-hoje"
          data-reiniciando={reiniciando}
          style={{ '--recuo': String(98 - posicao) } as CSSProperties}
        />
      </svg>

      <div className="trilho__pontas">
        <span>{formatarData(ultimaEm)}</span>
        <span>{formatarData(proximaEm)}</span>
      </div>

      <p className="trilho__contagem">{formatarContagem(diasRestantes)}</p>
    </section>
  )
}
