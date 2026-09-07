import { describe, it, expect } from 'vitest'
import { resumoPeso } from './peso'
import type { PesagemRegistro } from './tipos'

function pesagem(iso: string, pesoKg: number): PesagemRegistro {
  return { medidaEm: new Date(iso), pesoKg }
}

describe('resumoPeso', () => {
  it('devolve tudo nulo sem pesagens', () => {
    const resumo = resumoPeso([], 100, 85)
    expect(resumo.pesoAtualKg).toBeNull()
    expect(resumo.perdaTotalKg).toBeNull()
    expect(resumo.perdaSemanaKg).toBeNull()
  })

  it('usa a pesagem mais recente como peso atual', () => {
    const pesagens = [
      pesagem('2026-08-30T08:00:00-03:00', 96),
      pesagem('2026-09-06T08:00:00-03:00', 94.2),
      pesagem('2026-08-23T08:00:00-03:00', 97.5),
    ]
    expect(resumoPeso(pesagens, 100, 85).pesoAtualKg).toBe(94.2)
  })

  it('calcula perda total como positivo quando perdeu peso', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 94)]
    expect(resumoPeso(pesagens, 100, 85).perdaTotalKg).toBeCloseTo(6, 5)
  })

  it('calcula perda total negativa quando ganhou peso', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 102)]
    expect(resumoPeso(pesagens, 100, 85).perdaTotalKg).toBeCloseTo(-2, 5)
  })

  it('omite a perda na semana com uma única pesagem', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 94)]
    expect(resumoPeso(pesagens, 100, 85).perdaSemanaKg).toBeNull()
  })

  it('compara com a pesagem mais próxima de 7 dias antes da atual', () => {
    const pesagens = [
      pesagem('2026-08-23T08:00:00-03:00', 97.5),
      pesagem('2026-08-30T08:00:00-03:00', 96),
      pesagem('2026-09-06T08:00:00-03:00', 94.2),
    ]
    expect(resumoPeso(pesagens, 100, 85).perdaSemanaKg).toBeCloseTo(1.8, 5)
  })

  it('escolhe a mais próxima de 7 dias mesmo com pesagens irregulares', () => {
    const pesagens = [
      pesagem('2026-08-25T08:00:00-03:00', 97),   // 12 dias antes
      pesagem('2026-08-31T08:00:00-03:00', 95.5), // 6 dias antes — a mais próxima de 7
      pesagem('2026-09-04T08:00:00-03:00', 94.8), // 2 dias antes
      pesagem('2026-09-06T08:00:00-03:00', 94.2),
    ]
    expect(resumoPeso(pesagens, 100, 85).perdaSemanaKg).toBeCloseTo(1.3, 5)
  })

  it('calcula o progresso da meta em porcentagem', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 94)]
    expect(resumoPeso(pesagens, 100, 85).progressoMeta).toBeCloseTo(40, 5)
  })

  it('limita o progresso a 100 e informa o excedente', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 82)]
    const resumo = resumoPeso(pesagens, 100, 85)
    expect(resumo.progressoMeta).toBe(100)
    expect(resumo.excedenteMetaKg).toBeCloseTo(3, 5)
  })

  it('não deixa o progresso ficar negativo ao ganhar peso', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 103)]
    expect(resumoPeso(pesagens, 100, 85).progressoMeta).toBe(0)
  })

  it('omite progresso quando peso inicial ou meta não estão definidos', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 94)]
    expect(resumoPeso(pesagens, null, 85).progressoMeta).toBeNull()
    expect(resumoPeso(pesagens, 100, null).progressoMeta).toBeNull()
  })

  it('omite progresso quando a meta não é menor que o peso inicial', () => {
    const pesagens = [pesagem('2026-09-06T08:00:00-03:00', 94)]
    expect(resumoPeso(pesagens, 100, 100).progressoMeta).toBeNull()
  })
})
