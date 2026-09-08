import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import path from 'node:path'

const FONTE = readFileSync(path.resolve(__dirname, 'acoes.ts'), 'utf8')

describe('ações de administração', () => {
  const exportadas = [...FONTE.matchAll(/export async function (\w+)\(([\s\S]*?)\n\}/g)]

  it('existem ações para conferir', () => {
    expect(exportadas.length).toBeGreaterThan(0)
  })

  it.each(exportadas.map((achado) => [achado[1], achado[0]]))(
    '%s chama exigirAdmin antes de qualquer escrita',
    (_nome, corpo) => {
      expect(corpo).toContain('await exigirAdmin()')
      const posicaoGuarda = corpo.indexOf('await exigirAdmin()')
      const posicaoEscrita = corpo.search(/await (criarUsuario|definirPapel|definirAtivo|redefinirSenha)/)
      if (posicaoEscrita !== -1) {
        expect(posicaoGuarda).toBeLessThan(posicaoEscrita)
      }
    },
  )
})
