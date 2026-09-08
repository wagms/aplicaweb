import { describe, it, expect } from 'vitest'
import { deTextoLocal, diasEntre, paraTextoLocal, somarDias } from './datas'

describe('diasEntre', () => {
  it('conta dias-calendário, não períodos de 24 horas', () => {
    const noite = new Date('2026-09-06T23:00:00-03:00')
    const manha = new Date('2026-09-07T07:00:00-03:00')
    expect(diasEntre(noite, manha)).toBe(1)
  })

  it('trata o mesmo dia como zero', () => {
    const cedo = new Date('2026-09-06T06:00:00-03:00')
    const tarde = new Date('2026-09-06T22:00:00-03:00')
    expect(diasEntre(cedo, tarde)).toBe(0)
  })

  it('usa o fuso de Brasília e não o UTC', () => {
    // 02:00 UTC do dia 7 ainda é dia 6 em Brasília
    const a = new Date('2026-09-06T12:00:00-03:00')
    const b = new Date('2026-09-07T02:00:00Z')
    expect(diasEntre(a, b)).toBe(0)
  })

  it('devolve negativo quando o fim é anterior ao início', () => {
    const a = new Date('2026-09-10T12:00:00-03:00')
    const b = new Date('2026-09-07T12:00:00-03:00')
    expect(diasEntre(a, b)).toBe(-3)
  })
})

describe('somarDias', () => {
  it('avança a data preservando o horário', () => {
    const base = new Date('2026-09-06T14:30:00-03:00')
    expect(somarDias(base, 7).toISOString()).toBe(
      new Date('2026-09-13T14:30:00-03:00').toISOString(),
    )
  })
})

describe('deTextoLocal', () => {
  it('lê o texto do campo como horário de Brasília', () => {
    expect(deTextoLocal('2026-09-06T14:30').toISOString()).toBe(
      new Date('2026-09-06T14:30:00-03:00').toISOString(),
    )
  })

  it('não desloca a data para o dia anterior perto da meia-noite', () => {
    expect(deTextoLocal('2026-09-06T23:30').toISOString()).toBe(
      new Date('2026-09-06T23:30:00-03:00').toISOString(),
    )
  })
})

describe('paraTextoLocal', () => {
  it('devolve o texto que o campo datetime-local espera', () => {
    expect(paraTextoLocal(new Date('2026-09-06T14:30:00-03:00'))).toBe('2026-09-06T14:30')
  })

  it('mostra em Brasília um instante gravado em UTC', () => {
    expect(paraTextoLocal(new Date('2026-09-07T01:00:00Z'))).toBe('2026-09-06T22:00')
  })

  it('faz ida e volta sem perder o valor', () => {
    const texto = '2026-12-24T08:05'
    expect(paraTextoLocal(deTextoLocal(texto))).toBe(texto)
  })
})
