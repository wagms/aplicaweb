import { describe, it, expect } from 'vitest'
import { janelaSemana } from './semana'
import { diasEntre } from './datas'

const hoje = new Date('2026-09-08T14:00:00-03:00')

describe('janelaSemana', () => {
  it('devolve sete dias', () => {
    expect(janelaSemana(hoje, new Date('2026-09-11T09:00:00-03:00'))).toHaveLength(7)
  })

  it('termina na próxima dose, para ela ser sempre o destino visível', () => {
    const proxima = new Date('2026-09-11T09:00:00-03:00')
    const janela = janelaSemana(hoje, proxima)

    expect(diasEntre(janela[6], proxima)).toBe(0)
    expect(diasEntre(janela[0], proxima)).toBe(6)
  })

  it('inclui hoje mesmo quando a próxima dose está longe', () => {
    const proxima = new Date('2026-09-11T09:00:00-03:00')
    const janela = janelaSemana(hoje, proxima)

    expect(janela.some((dia) => diasEntre(dia, hoje) === 0)).toBe(true)
  })

  it('termina em hoje quando a dose está atrasada, senão hoje sairia da janela', () => {
    const atrasada = new Date('2026-08-20T09:00:00-03:00')
    const janela = janelaSemana(hoje, atrasada)

    expect(diasEntre(janela[6], hoje)).toBe(0)
    expect(janela.some((dia) => diasEntre(dia, hoje) === 0)).toBe(true)
  })

  it('termina em hoje quando ainda não existe próxima dose', () => {
    const janela = janelaSemana(hoje, null)

    expect(janela).toHaveLength(7)
    expect(diasEntre(janela[6], hoje)).toBe(0)
  })

  it('devolve dias consecutivos, sem buraco nem repetição', () => {
    const janela = janelaSemana(hoje, new Date('2026-09-11T09:00:00-03:00'))

    for (let i = 1; i < janela.length; i += 1) {
      expect(diasEntre(janela[i - 1], janela[i])).toBe(1)
    }
  })
})
