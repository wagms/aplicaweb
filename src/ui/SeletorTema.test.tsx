import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SeletorTema } from './SeletorTema'

describe('SeletorTema', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-tema')
  })

  it('começa em Sistema quando nada foi escolhido', () => {
    render(<SeletorTema />)
    expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked()
  })

  it('marca o tema escuro no documento e guarda a escolha', async () => {
    render(<SeletorTema />)
    await userEvent.click(screen.getByRole('radio', { name: 'Escuro' }))

    expect(document.documentElement.dataset.tema).toBe('escuro')
    expect(localStorage.getItem('aplicaweb:tema')).toBe('escuro')
  })

  it('volta a seguir o sistema removendo o atributo', async () => {
    render(<SeletorTema />)
    await userEvent.click(screen.getByRole('radio', { name: 'Claro' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Sistema' }))

    expect(document.documentElement.dataset.tema).toBeUndefined()
    expect(localStorage.getItem('aplicaweb:tema')).toBe('sistema')
  })

  it('carrega a escolha anterior ao montar', () => {
    localStorage.setItem('aplicaweb:tema', 'claro')
    render(<SeletorTema />)
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked()
  })
})
