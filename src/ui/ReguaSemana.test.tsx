import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { ReguaSemana } from './ReguaSemana'

const hoje = new Date('2026-09-08T14:00:00-03:00')
const proxima = new Date('2026-09-11T09:00:00-03:00')
const ultima = new Date('2026-09-04T09:00:00-03:00')

describe('ReguaSemana', () => {
  it('mostra sete dias', () => {
    render(<ReguaSemana hoje={hoje} proximaEm={proxima} ultimaEm={ultima} />)
    expect(screen.getAllByRole('listitem')).toHaveLength(7)
  })

  it('marca hoje, e só hoje', () => {
    render(<ReguaSemana hoje={hoje} proximaEm={proxima} ultimaEm={ultima} />)

    const marcados = screen
      .getAllByRole('listitem')
      .filter((dia) => dia.getAttribute('data-hoje') === 'true')

    expect(marcados).toHaveLength(1)
    expect(marcados[0]).toHaveTextContent('8')
  })

  it('marca a próxima dose na ponta direita', () => {
    render(<ReguaSemana hoje={hoje} proximaEm={proxima} ultimaEm={ultima} />)

    // Com ciclo de sete dias a janela é 5..11, então a dose anterior (dia 4)
    // fica fora dela de propósito: a régua olha para frente.
    const doses = screen
      .getAllByRole('listitem')
      .filter((dia) => dia.getAttribute('data-dose') === 'true')

    expect(doses).toHaveLength(1)
    expect(doses[0]).toHaveTextContent('11')
  })

  it('mostra também a dose anterior quando o ciclo é mais curto que a janela', () => {
    const anteontem = new Date('2026-09-06T09:00:00-03:00')
    render(<ReguaSemana hoje={hoje} proximaEm={proxima} ultimaEm={anteontem} />)

    const doses = screen
      .getAllByRole('listitem')
      .filter((dia) => dia.getAttribute('data-dose') === 'true')
      .map((dia) => dia.textContent)

    expect(doses).toHaveLength(2)
    expect(doses.join(' ')).toContain('6')
    expect(doses.join(' ')).toContain('11')
  })

  it('não marca dose nenhuma quando ainda não há histórico', () => {
    render(<ReguaSemana hoje={hoje} proximaEm={null} ultimaEm={null} />)

    const doses = screen
      .getAllByRole('listitem')
      .filter((dia) => dia.getAttribute('data-dose') === 'true')

    expect(doses).toHaveLength(0)
    expect(screen.getAllByRole('listitem')).toHaveLength(7)
  })

  it('diz em texto o que a cor diz, para quem não distingue cor', () => {
    render(<ReguaSemana hoje={hoje} proximaEm={proxima} ultimaEm={ultima} />)

    expect(screen.getByLabelText("8 de setembro, hoje")).toBeInTheDocument()
    expect(screen.getByLabelText("11 de setembro, próxima dose")).toBeInTheDocument()
  })
})
