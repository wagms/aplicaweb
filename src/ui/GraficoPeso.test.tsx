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

  // Faixa desenhável: LARGURA=320, ALTURA=140, MARGEM=12 → x ∈ [12,308], y ∈ [12,128].
  const X_MIN = 12
  const X_MAX = 308
  const Y_MIN = 12
  const Y_MAX = 128

  function numeroAtributo(elemento: HTMLElement, nome: string): number {
    return Number(elemento.getAttribute(nome))
  }

  it('posiciona o primeiro e o último ponto nos extremos da faixa desenhável', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    const pontos = screen.getAllByTestId('ponto-peso')
    expect(pontos).toHaveLength(3)

    const primeiro = pontos[0]
    const ultimo = pontos[pontos.length - 1]

    const cxPrimeiro = numeroAtributo(primeiro, 'cx')
    const cyPrimeiro = numeroAtributo(primeiro, 'cy')
    const cxUltimo = numeroAtributo(ultimo, 'cx')
    const cyUltimo = numeroAtributo(ultimo, 'cy')

    expect(Number.isFinite(cxPrimeiro)).toBe(true)
    expect(Number.isFinite(cyPrimeiro)).toBe(true)
    expect(Number.isFinite(cxUltimo)).toBe(true)
    expect(Number.isFinite(cyUltimo)).toBe(true)

    // Primeira pesagem é a mais recuada no tempo e a mais pesada: canto esquerdo, topo.
    expect(cxPrimeiro).toBe(X_MIN)
    expect(cyPrimeiro).toBe(Y_MIN)
    // Última pesagem é a mais recente: canto direito.
    expect(cxUltimo).toBe(X_MAX)

    expect(cxPrimeiro).toBeGreaterThanOrEqual(X_MIN)
    expect(cxPrimeiro).toBeLessThanOrEqual(X_MAX)
    expect(cyPrimeiro).toBeGreaterThanOrEqual(Y_MIN)
    expect(cyPrimeiro).toBeLessThanOrEqual(Y_MAX)
    expect(cxUltimo).toBeGreaterThanOrEqual(X_MIN)
    expect(cxUltimo).toBeLessThanOrEqual(X_MAX)
    expect(cyUltimo).toBeGreaterThanOrEqual(Y_MIN)
    expect(cyUltimo).toBeLessThanOrEqual(Y_MAX)
  })

  it('mantém coordenada finita e dentro da faixa com uma única pesagem e sem meta', () => {
    render(<GraficoPeso pesagens={[pesagens[0]]} pesoMetaKg={null} />)
    const [ponto] = screen.getAllByTestId('ponto-peso')

    const cx = numeroAtributo(ponto, 'cx')
    const cy = numeroAtributo(ponto, 'cy')

    // minimo === maximo (uma pesagem só) → amplitude cai no fallback `|| 1`.
    // inicio === fim (uma data só) → duracao cai no fallback `|| 1`.
    expect(Number.isFinite(cx)).toBe(true)
    expect(Number.isFinite(cy)).toBe(true)
    expect(cx).toBe(X_MIN)
    expect(cy).toBe(Y_MAX)
    expect(cx).toBeGreaterThanOrEqual(X_MIN)
    expect(cx).toBeLessThanOrEqual(X_MAX)
    expect(cy).toBeGreaterThanOrEqual(Y_MIN)
    expect(cy).toBeLessThanOrEqual(Y_MAX)
  })

  it('mantém coordenada finita e dentro da faixa quando todas as pesagens têm o mesmo peso', () => {
    const mesmoPeso = [
      { medidaEm: new Date('2026-08-23T08:00:00-03:00'), pesoKg: 90 },
      { medidaEm: new Date('2026-08-30T08:00:00-03:00'), pesoKg: 90 },
      { medidaEm: new Date('2026-09-06T08:00:00-03:00'), pesoKg: 90 },
    ]
    render(<GraficoPeso pesagens={mesmoPeso} pesoMetaKg={null} />)
    const pontos = screen.getAllByTestId('ponto-peso')
    expect(pontos).toHaveLength(3)

    // amplitude = maximo - minimo = 0 → cai no fallback `|| 1`, sem divisão por zero.
    for (const ponto of pontos) {
      const cx = numeroAtributo(ponto, 'cx')
      const cy = numeroAtributo(ponto, 'cy')
      expect(Number.isFinite(cx)).toBe(true)
      expect(Number.isFinite(cy)).toBe(true)
      expect(cx).toBeGreaterThanOrEqual(X_MIN)
      expect(cx).toBeLessThanOrEqual(X_MAX)
      expect(cy).toBe(Y_MAX)
    }
  })

  it('mantém a linha da meta com coordenadas finitas e dentro da faixa', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    const linha = screen.getByTestId('linha-meta')

    const x1 = numeroAtributo(linha, 'x1')
    const x2 = numeroAtributo(linha, 'x2')
    const y1 = numeroAtributo(linha, 'y1')
    const y2 = numeroAtributo(linha, 'y2')

    expect(Number.isFinite(x1)).toBe(true)
    expect(Number.isFinite(x2)).toBe(true)
    expect(Number.isFinite(y1)).toBe(true)
    expect(Number.isFinite(y2)).toBe(true)

    // Meta (85) é o mínimo entre os candidatos (85, 97.5, 96, 94.2) → fica na base do gráfico.
    expect(y1).toBe(Y_MAX)
    expect(y2).toBe(Y_MAX)
    expect(x1).toBe(X_MIN)
    expect(x2).toBe(X_MAX)

    expect(x1).toBeGreaterThanOrEqual(X_MIN)
    expect(x1).toBeLessThanOrEqual(X_MAX)
    expect(y1).toBeGreaterThanOrEqual(Y_MIN)
    expect(y1).toBeLessThanOrEqual(Y_MAX)
  })
})
