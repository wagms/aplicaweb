import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const FONTE = readFileSync(path.resolve(__dirname, 'acoes.ts'), 'utf8')

describe('ações de administração', () => {
  const exportadas = [...FONTE.matchAll(/export async function (\w+)\(([\s\S]*?)\n\}/g)]

  it('existem ações para conferir', () => {
    expect(exportadas.length).toBeGreaterThan(0)
  })

  // A guarda tem que ser a PRIMEIRA espera do corpo, não só aparecer antes de
  // uma lista conhecida de escritas: uma ação nova que escrevesse por outro
  // caminho — `prisma.usuario.delete` direto, um helper novo — escaparia de
  // qualquer lista fixa sem que o teste falhasse.
  it.each(exportadas.map((achado) => [achado[1], achado[0]]))(
    '%s chama exigirAdmin antes de qualquer outra espera',
    (_nome, corpo) => {
      expect(corpo).toContain('await exigirAdmin()')
      const esperas = [...corpo.matchAll(/await [\w.$]+\(/g)]
      expect(esperas.length).toBeGreaterThan(0)
      expect(esperas[0][0]).toBe('await exigirAdmin(')
    },
  )
})
