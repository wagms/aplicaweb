import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { GraficoPeso } from './GraficoPeso'

const pesagens = [
  { medidaEm: new Date('2026-08-23T08:00:00-03:00'), pesoKg: 97.5 },
  { medidaEm: new Date('2026-08-30T08:00:00-03:00'), pesoKg: 96 },
  { medidaEm: new Date('2026-09-06T08:00:00-03:00'), pesoKg: 94.2 },
]

describe('GraficoPeso', () => {
  it('convida a pesar quando não há dados', () => {
    render(<GraficoPeso pesagens={[]} pesoMetaKg={85} />)
    expect(
      screen.getByText('Informe seu peso ao registrar uma aplicação para ver o gráfico.'),
    ).toBeInTheDocument()
  })

  it('desenha um ponto por pesagem', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    expect(screen.getAllByTestId('ponto-peso')).toHaveLength(3)
  })

  it('desenha a linha da meta quando ela está definida', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    expect(screen.getByTestId('linha-meta')).toBeInTheDocument()
  })

  it('omite a linha da meta quando não há meta', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={null} />)
    expect(screen.queryByTestId('linha-meta')).not.toBeInTheDocument()
  })

  it('descreve a série para quem usa leitor de tela', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    expect(
      screen.getByLabelText('Peso de 97,5 kg em 23 de agosto a 94,2 kg em 6 de setembro.'),
    ).toBeInTheDocument()
  })

  it('não quebra com uma única pesagem', () => {
    render(<GraficoPeso pesagens={[pesagens[0]]} pesoMetaKg={85} />)
    expect(screen.getAllByTestId('ponto-peso')).toHaveLength(1)
  })
})
