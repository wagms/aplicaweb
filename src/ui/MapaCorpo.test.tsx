import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MapaCorpo } from './MapaCorpo'
import type { EstadoLocal } from '@/dominio/rodizio'

const estados: EstadoLocal[] = [
  {
    local: { id: 'a', nome: 'Abdômen esquerdo', zona: 'ABDOMEN_ESQ', ordem: 1 },
    ultimaAplicacaoEm: new Date('2026-09-05T09:00:00-03:00'),
    diasDescanso: 1,
    elegivel: false,
  },
  {
    local: { id: 'b', nome: 'Coxa direita', zona: 'COXA_DIR', ordem: 2 },
    ultimaAplicacaoEm: new Date('2026-07-01T09:00:00-03:00'),
    diasDescanso: 67,
    elegivel: true,
  },
  {
    local: { id: 'c', nome: 'Braço esquerdo', zona: 'BRACO_ESQ', ordem: 3 },
    ultimaAplicacaoEm: null,
    diasDescanso: null,
    elegivel: true,
  },
]

describe('MapaCorpo', () => {
  it('descreve cada local com seu descanso', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)

    expect(screen.getByLabelText('Abdômen esquerdo, descansando há 1 dia')).toBeInTheDocument()
    expect(screen.getByLabelText('Coxa direita, descansando há 67 dias')).toBeInTheDocument()
    expect(screen.getByLabelText('Braço esquerdo, nunca usado')).toBeInTheDocument()
  })

  it('marca em alerta quem não completou o descanso mínimo', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)

    expect(screen.getByTestId('zona-a')).toHaveAttribute('data-elegivel', 'false')
    expect(screen.getByTestId('zona-b')).toHaveAttribute('data-elegivel', 'true')
  })

  it('preenche a zona conforme a fração de descanso cumprida', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)

    // 1 de 28 dias
    expect(screen.getByTestId('zona-a')).toHaveAttribute('data-preenchimento', '0.04')
    // além do mínimo, cheio
    expect(screen.getByTestId('zona-b')).toHaveAttribute('data-preenchimento', '1')
    expect(screen.getByTestId('zona-c')).toHaveAttribute('data-preenchimento', '1')
  })

  it('trava o raio em número finito quando diasDescanso é negativo', () => {
    const estadosComNegativo: EstadoLocal[] = [
      {
        local: { id: 'd', nome: 'Coxa esquerda', zona: 'COXA_ESQ', ordem: 4 },
        ultimaAplicacaoEm: new Date('2026-09-20T09:00:00-03:00'),
        diasDescanso: -14,
        elegivel: false,
      },
    ]
    render(<MapaCorpo estados={estadosComNegativo} descansoMinimoDias={28} />)

    expect(screen.getByTestId('zona-d')).toHaveAttribute('data-preenchimento', '0')
    const nivel = screen.getByTestId('zona-d').querySelector('.mapa__nivel')
    expect(nivel).not.toBeNull()
    expect(Number.isFinite(Number(nivel!.getAttribute('r')))).toBe(true)
  })

  it('é só leitura sem onSelecionar', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('vira seleção quando onSelecionar é passado', async () => {
    const aoSelecionar = vi.fn()
    render(
      <MapaCorpo
        estados={estados}
        descansoMinimoDias={28}
        selecionadoId="b"
        onSelecionar={aoSelecionar}
      />,
    )

    expect(screen.getByTestId('zona-b')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByLabelText('Coxa direita, descansando há 67 dias'))
    expect(aoSelecionar).toHaveBeenCalledWith('b')
  })
})

describe('MapaCorpo — momento animado', () => {
  it('não esvazia nada quando a tela não vem de um salvamento', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)

    expect(screen.getByTestId('zona-a')).toHaveAttribute('data-esvaziando', 'false')
    expect(screen.queryByTestId('esvaziando-a')).not.toBeInTheDocument()
  })

  it('esvazia só o local recém-usado, do cheio até o nível novo dele', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} esvaziandoId="a" />)

    expect(screen.getByTestId('zona-a')).toHaveAttribute('data-esvaziando', 'true')
    expect(screen.getByTestId('zona-b')).toHaveAttribute('data-esvaziando', 'false')

    // Preenchimento de 'a' é 1/28 = 0,04; o raio é 9*sqrt(0,04), então a escala
    // final da bolha que esvazia é sqrt(0,04) = 0,2.
    const bolha = screen.getByTestId('esvaziando-a')
    expect(Number(bolha.style.getPropertyValue('--nivel-final'))).toBeCloseTo(0.2, 4)
  })

  it('ignora um id que não é de nenhum local do usuário', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} esvaziandoId="de-outra-pessoa" />)

    for (const id of ['a', 'b', 'c']) {
      expect(screen.getByTestId(`zona-${id}`)).toHaveAttribute('data-esvaziando', 'false')
    }
  })
})
