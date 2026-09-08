import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { BarraMeta } from './BarraMeta'
import type { ResumoPeso } from '@/dominio/peso'

const cheio: ResumoPeso = {
  pesoAtualKg: 94.2,
  perdaTotalKg: 5.8,
  perdaSemanaKg: 0.6,
  progressoMeta: 32.2,
  excedenteMetaKg: null,
}

describe('BarraMeta', () => {
  it('mostra peso inicial, atual e meta', () => {
    render(<BarraMeta resumo={cheio} pesoInicialKg={100} pesoMetaKg={82} />)

    expect(screen.getByText('100 kg')).toBeInTheDocument()
    expect(screen.getByText('94,2 kg')).toBeInTheDocument()
    expect(screen.getByText('82 kg')).toBeInTheDocument()
  })

  it('a barra carrega na proporção que o domínio calculou', () => {
    render(<BarraMeta resumo={cheio} pesoInicialKg={100} pesoMetaKg={82} />)

    const barra = screen.getByRole('progressbar')
    expect(barra).toHaveAttribute('aria-valuenow', '32')
    expect(barra.style.getPropertyValue('--progresso')).toBe('32.2')
  })

  it('diz quanto falta para a meta', () => {
    render(<BarraMeta resumo={cheio} pesoInicialKg={100} pesoMetaKg={82} />)
    expect(screen.getByText(/faltam 12,2 kg/i)).toBeInTheDocument()
  })

  it('convida a configurar quando ainda não há peso inicial nem meta', () => {
    const vazio: ResumoPeso = {
      pesoAtualKg: null,
      perdaTotalKg: null,
      perdaSemanaKg: null,
      progressoMeta: null,
      excedenteMetaKg: null,
    }

    render(<BarraMeta resumo={vazio} pesoInicialKg={null} pesoMetaKg={null} />)

    expect(screen.queryByRole('progressbar')).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /ajustes/i })).toBeInTheDocument()
  })

  it('comemora sem quebrar a barra quando a meta foi ultrapassada', () => {
    const passou: ResumoPeso = {
      pesoAtualKg: 80,
      perdaTotalKg: 20,
      perdaSemanaKg: 0.4,
      progressoMeta: 100,
      excedenteMetaKg: 2,
    }

    render(<BarraMeta resumo={passou} pesoInicialKg={100} pesoMetaKg={82} />)

    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '100')
    expect(screen.getByText(/meta alcançada/i)).toBeInTheDocument()
  })
})
