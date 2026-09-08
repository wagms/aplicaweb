import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TrilhoCiclo } from './TrilhoCiclo'

const ultima = new Date('2026-08-30T09:00:00-03:00')
const proxima = new Date('2026-09-06T09:00:00-03:00')

describe('TrilhoCiclo', () => {
  it('mostra as duas pontas e a contagem', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={2}
        progresso={5 / 7}
        atrasada={false}
      />,
    )

    expect(screen.getByText('30 de agosto')).toBeInTheDocument()
    expect(screen.getByText('6 de setembro')).toBeInTheDocument()
    expect(screen.getByText('faltam 2 dias')).toBeInTheDocument()
  })

  it('posiciona o marcador de hoje conforme o progresso', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={2}
        progresso={0.5}
        atrasada={false}
      />,
    )

    expect(screen.getByTestId('marcador-hoje')).toHaveAttribute('cx', '50')
  })

  it('senta o marcador na ponta final quando o progresso é 1', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={-3}
        progresso={1}
        atrasada
      />,
    )

    expect(screen.getByTestId('marcador-hoje')).toHaveAttribute('cx', '98')
  })

  it('marca o atraso para leitores de tela e no estilo', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={-3}
        progresso={1}
        atrasada
      />,
    )

    expect(screen.getByText('atrasada em 3 dias')).toBeInTheDocument()
    expect(screen.getByTestId('trilho')).toHaveAttribute('data-atrasada', 'true')
  })

  it('convida a registrar a primeira aplicação quando não há histórico', () => {
    render(
      <TrilhoCiclo
        ultimaEm={null}
        proximaEm={null}
        diasRestantes={null}
        progresso={0}
        atrasada={false}
      />,
    )

    expect(
      screen.getByText('Registre sua primeira aplicação para o ciclo começar.'),
    ).toBeInTheDocument()
  })
})

describe('TrilhoCiclo — momento animado', () => {
  it('não desenha o reinício quando a tela não vem de um salvamento', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={2}
        progresso={5 / 7}
        atrasada={false}
      />,
    )

    expect(screen.queryByTestId('trilho-reinicio')).not.toBeInTheDocument()
  })

  it('desenha o reinício e recua o marcador da ponta final até a posição de hoje', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={7}
        progresso={0}
        atrasada={false}
        reiniciando
      />,
    )

    expect(screen.getByTestId('trilho-reinicio')).toBeInTheDocument()

    // O marcador parte da ponta final (98) e chega em 2 + 0 * 96 = 2, então
    // recua 96 unidades do viewBox.
    const marcador = screen.getByTestId('marcador-hoje')
    expect(marcador).toHaveAttribute('data-reiniciando', 'true')
    expect(marcador.style.getPropertyValue('--recuo')).toBe('96')
  })
})
