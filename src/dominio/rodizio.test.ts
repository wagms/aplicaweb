import { describe, it, expect } from 'vitest'
import { estadoLocais, proximoLocal } from './rodizio'
import type { AplicacaoRegistro, LocalRegistro, Zona } from './tipos'

function local(id: string, ordem: number, zona: Zona = 'ABDOMEN_ESQ'): LocalRegistro {
  return { id, nome: `Local ${id}`, zona, ordem }
}

function aplicacao(localId: string, iso: string): AplicacaoRegistro {
  return { id: `ap-${localId}-${iso}`, localId, aplicadaEm: new Date(iso), doseMg: 12.5 }
}

const cincoLocais = [local('a', 1), local('b', 2), local('c', 3), local('d', 4), local('e', 5)]

describe('estadoLocais', () => {
  const referencia = new Date('2026-09-06T09:00:00-03:00')

  it('marca como nunca usado o local sem aplicações', () => {
    const [estado] = estadoLocais([local('a', 1)], [], referencia, 28)
    expect(estado.ultimaAplicacaoEm).toBeNull()
    expect(estado.diasDescanso).toBeNull()
    expect(estado.elegivel).toBe(true)
  })

  it('conta o descanso a partir da última aplicação naquele local', () => {
    const aplicacoes = [
      aplicacao('a', '2026-08-02T09:00:00-03:00'),
      aplicacao('a', '2026-08-09T09:00:00-03:00'),
    ]
    const [estado] = estadoLocais([local('a', 1)], aplicacoes, referencia, 28)
    expect(estado.diasDescanso).toBe(28)
    expect(estado.elegivel).toBe(true)
  })

  it('considera não elegível quem está no 27º dia', () => {
    const aplicacoes = [aplicacao('a', '2026-08-10T09:00:00-03:00')]
    const [estado] = estadoLocais([local('a', 1)], aplicacoes, referencia, 28)
    expect(estado.diasDescanso).toBe(27)
    expect(estado.elegivel).toBe(false)
  })

  it('calcula na data de referência, não em hoje', () => {
    const aplicacoes = [aplicacao('a', '2026-08-10T09:00:00-03:00')]
    const emTresDias = new Date('2026-09-09T09:00:00-03:00')
    const [hoje] = estadoLocais([local('a', 1)], aplicacoes, referencia, 28)
    const [depois] = estadoLocais([local('a', 1)], aplicacoes, emTresDias, 28)
    expect(hoje.elegivel).toBe(false)
    expect(depois.diasDescanso).toBe(30)
    expect(depois.elegivel).toBe(true)
  })

  it('ignora aplicações de outros locais', () => {
    const aplicacoes = [aplicacao('b', '2026-09-05T09:00:00-03:00')]
    const [estado] = estadoLocais([local('a', 1)], aplicacoes, referencia, 28)
    expect(estado.diasDescanso).toBeNull()
  })

  it('ignora aplicação posterior à data de referência, tratando o local como nunca usado até ali', () => {
    const aplicacoes = [aplicacao('a', '2026-09-20T09:00:00-03:00')]
    const [estado] = estadoLocais([local('a', 1)], aplicacoes, referencia, 28)
    expect(estado.ultimaAplicacaoEm).toBeNull()
    expect(estado.diasDescanso).toBeNull()
    expect(estado.elegivel).toBe(true)
  })

  it('com uma aplicação antes e outra depois da referência, conta o descanso a partir da anterior', () => {
    const aplicacoes = [
      aplicacao('a', '2026-08-01T09:00:00-03:00'),
      aplicacao('a', '2026-09-20T09:00:00-03:00'),
    ]
    const [estado] = estadoLocais([local('a', 1)], aplicacoes, referencia, 28)
    expect(estado.ultimaAplicacaoEm).toEqual(new Date('2026-08-01T09:00:00-03:00'))
    expect(estado.diasDescanso).toBe(36)
    expect(estado.elegivel).toBe(true)
  })

  it('nunca devolve diasDescanso negativo, mesmo com referência anterior a toda aplicação do local', () => {
    const aplicacoes = [aplicacao('a', '2026-10-05T09:00:00-03:00')]
    const [estado] = estadoLocais([local('a', 1)], aplicacoes, referencia, 28)
    expect(estado.diasDescanso === null || estado.diasDescanso >= 0).toBe(true)
  })
})

describe('proximoLocal', () => {
  const referencia = new Date('2026-09-06T09:00:00-03:00')

  it('devolve null sem locais cadastrados', () => {
    expect(proximoLocal(estadoLocais([], [], referencia, 28))).toBeNull()
  })

  it('prioriza local nunca usado, na menor ordem', () => {
    const aplicacoes = [aplicacao('a', '2026-01-01T09:00:00-03:00')]
    const estados = estadoLocais([local('a', 1), local('c', 3), local('b', 2)], aplicacoes, referencia, 28)
    const sugestao = proximoLocal(estados)
    expect(sugestao?.local.id).toBe('b')
    expect(sugestao?.emAlerta).toBe(false)
  })

  it('entre os elegíveis, escolhe o de maior descanso', () => {
    const aplicacoes = [
      aplicacao('a', '2026-07-01T09:00:00-03:00'),
      aplicacao('b', '2026-06-01T09:00:00-03:00'),
      aplicacao('c', '2026-08-01T09:00:00-03:00'),
    ]
    const estados = estadoLocais([local('a', 1), local('b', 2), local('c', 3)], aplicacoes, referencia, 28)
    expect(proximoLocal(estados)?.local.id).toBe('b')
  })

  it('desempata por ordem de cadastro', () => {
    const aplicacoes = [
      aplicacao('b', '2026-07-01T09:00:00-03:00'),
      aplicacao('a', '2026-07-01T09:00:00-03:00'),
    ]
    const estados = estadoLocais([local('a', 1), local('b', 2)], aplicacoes, referencia, 28)
    expect(proximoLocal(estados)?.local.id).toBe('a')
  })

  it('sugere mesmo assim, em alerta, quando nenhum local está liberado', () => {
    const aplicacoes = [
      aplicacao('a', '2026-08-30T09:00:00-03:00'),
      aplicacao('b', '2026-08-20T09:00:00-03:00'),
    ]
    const estados = estadoLocais([local('a', 1), local('b', 2)], aplicacoes, referencia, 28)
    const sugestao = proximoLocal(estados)
    expect(sugestao?.local.id).toBe('b')
    expect(sugestao?.emAlerta).toBe(true)
  })

  it('com 5 locais e dose semanal, cada local volta a cada 35 dias', () => {
    let aplicacoes: AplicacaoRegistro[] = []
    let data = new Date('2026-01-05T09:00:00-03:00')
    const escolhidos: string[] = []

    for (let semana = 0; semana < 10; semana += 1) {
      const estados = estadoLocais(cincoLocais, aplicacoes, data, 28)
      const sugestao = proximoLocal(estados)
      expect(sugestao?.emAlerta).toBe(false)
      escolhidos.push(sugestao!.local.id)
      aplicacoes = [...aplicacoes, aplicacao(sugestao!.local.id, data.toISOString())]
      data = new Date(data.getTime() + 7 * 24 * 60 * 60 * 1000)
    }

    expect(escolhidos.slice(0, 5)).toEqual(['a', 'b', 'c', 'd', 'e'])
    expect(escolhidos.slice(5)).toEqual(['a', 'b', 'c', 'd', 'e'])
  })
})
