import { describe, it, expect } from 'vitest'
import {
  formatarContagem,
  formatarData,
  formatarDataCompleta,
  formatarDose,
  formatarKg,
  formatarNumero,
} from './formato'

describe('formatarData', () => {
  it('escreve dia e mês por extenso', () => {
    expect(formatarData(new Date('2026-09-06T09:00:00-03:00'))).toBe('6 de setembro')
  })

  it('usa o fuso de Brasília', () => {
    // 01:00 UTC do dia 7 ainda é 6 de setembro em Brasília
    expect(formatarData(new Date('2026-09-07T01:00:00Z'))).toBe('6 de setembro')
  })
})

describe('formatarDataCompleta', () => {
  it('inclui o dia da semana e o ano', () => {
    expect(formatarDataCompleta(new Date('2026-09-06T09:00:00-03:00'))).toBe(
      'domingo, 6 de setembro de 2026',
    )
  })
})

describe('formatarNumero', () => {
  it('usa vírgula decimal e corta zeros à direita', () => {
    expect(formatarNumero(12.5)).toBe('12,5')
    expect(formatarNumero(10)).toBe('10')
    expect(formatarNumero(1.25, 2)).toBe('1,25')
  })
})

describe('formatarDose e formatarKg', () => {
  it('acrescentam a unidade', () => {
    expect(formatarDose(12.5)).toBe('12,5 mg')
    expect(formatarKg(1.8)).toBe('1,8 kg')
  })
})

describe('formatarContagem', () => {
  it('conta os dias que faltam', () => {
    expect(formatarContagem(2)).toBe('faltam 2 dias')
  })

  it('usa singular para um dia', () => {
    expect(formatarContagem(1)).toBe('falta 1 dia')
  })

  it('diz que é hoje', () => {
    expect(formatarContagem(0)).toBe('é hoje')
  })

  it('avisa o atraso', () => {
    expect(formatarContagem(-1)).toBe('atrasada em 1 dia')
    expect(formatarContagem(-3)).toBe('atrasada em 3 dias')
  })
})
