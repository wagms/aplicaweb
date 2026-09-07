import { describe, it, expect } from 'vitest'
import { estadoCiclo, proximaDose, ultimaAplicacao } from './ciclo'
import type { AplicacaoRegistro } from './tipos'

function aplicacao(id: string, iso: string): AplicacaoRegistro {
  return { id, localId: 'local-1', aplicadaEm: new Date(iso), doseMg: 12.5 }
}

describe('ultimaAplicacao', () => {
  it('devolve null sem aplicações', () => {
    expect(ultimaAplicacao([])).toBeNull()
  })

  it('escolhe a mais recente mesmo fora de ordem', () => {
    const lista = [
      aplicacao('a', '2026-08-16T09:00:00-03:00'),
      aplicacao('c', '2026-08-30T09:00:00-03:00'),
      aplicacao('b', '2026-08-23T09:00:00-03:00'),
    ]
    expect(ultimaAplicacao(lista)?.id).toBe('c')
  })
})

describe('proximaDose', () => {
  it('soma a frequência à última aplicação real', () => {
    const lista = [aplicacao('a', '2026-08-30T09:00:00-03:00')]
    expect(proximaDose(lista, 7)?.toISOString()).toBe(
      new Date('2026-09-06T09:00:00-03:00').toISOString(),
    )
  })

  it('desloca o ciclo quando a dose é adiantada por viagem', () => {
    const lista = [
      aplicacao('a', '2026-08-30T09:00:00-03:00'),
      aplicacao('b', '2026-09-05T09:00:00-03:00'), // um dia antes do previsto
    ]
    expect(proximaDose(lista, 7)?.toISOString()).toBe(
      new Date('2026-09-12T09:00:00-03:00').toISOString(),
    )
  })

  it('aceita frequência quinzenal e valores livres', () => {
    const lista = [aplicacao('a', '2026-08-30T09:00:00-03:00')]
    expect(proximaDose(lista, 14)?.toISOString()).toBe(
      new Date('2026-09-13T09:00:00-03:00').toISOString(),
    )
    expect(proximaDose(lista, 10)?.toISOString()).toBe(
      new Date('2026-09-09T09:00:00-03:00').toISOString(),
    )
  })

  it('não existe sem nenhuma aplicação registrada', () => {
    expect(proximaDose([], 7)).toBeNull()
  })

  it('ignora aplicações retroativas lançadas depois', () => {
    const lista = [
      aplicacao('recente', '2026-08-30T09:00:00-03:00'),
      aplicacao('antiga', '2026-07-05T09:00:00-03:00'),
    ]
    expect(proximaDose(lista, 7)?.toISOString()).toBe(
      new Date('2026-09-06T09:00:00-03:00').toISOString(),
    )
  })
})

describe('estadoCiclo', () => {
  const agora = new Date('2026-09-04T12:00:00-03:00')

  it('conta os dias restantes até a próxima dose', () => {
    const estado = estadoCiclo([aplicacao('a', '2026-08-30T09:00:00-03:00')], 7, agora)
    expect(estado.diasRestantes).toBe(2)
    expect(estado.atrasada).toBe(false)
  })

  it('marca atraso quando a data já passou', () => {
    const estado = estadoCiclo([aplicacao('a', '2026-08-20T09:00:00-03:00')], 7, agora)
    expect(estado.diasRestantes).toBe(-8)
    expect(estado.atrasada).toBe(true)
  })

  it('posiciona o marcador de hoje entre 0 e 1 no trilho', () => {
    const estado = estadoCiclo([aplicacao('a', '2026-08-30T09:00:00-03:00')], 7, agora)
    expect(estado.progresso).toBeCloseTo(5 / 7, 5)
  })

  it('limita o progresso a 1 quando a dose está atrasada', () => {
    const estado = estadoCiclo([aplicacao('a', '2026-08-01T09:00:00-03:00')], 7, agora)
    expect(estado.progresso).toBe(1)
  })

  it('devolve estado vazio sem aplicações', () => {
    const estado = estadoCiclo([], 7, agora)
    expect(estado).toEqual({
      ultima: null,
      proxima: null,
      diasRestantes: null,
      progresso: 0,
      atrasada: false,
    })
  })
})
