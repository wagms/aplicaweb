import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const PASTA = path.resolve(__dirname)
// usuarios.ts administra contas, não dados de saúde: é a única exceção à regra
// de escopo por usuário, e quem a protege é o teste de exigirAdmin em src/app/admin.
const EXCECOES = ['prisma.ts', 'usuarios.ts']
const ARQUIVOS = readdirSync(PASTA).filter(
  (nome) => nome.endsWith('.ts') && !nome.endsWith('.test.ts') && !EXCECOES.includes(nome),
)

describe('camada de dados', () => {
  it('tem arquivos para conferir', () => {
    expect(ARQUIVOS.length).toBeGreaterThan(0)
  })

  it.each(ARQUIVOS)('%s recebe usuarioId em toda função exportada', (arquivo) => {
    const fonte = readFileSync(path.join(PASTA, arquivo), 'utf8')
    const exportadas = [...fonte.matchAll(/export async function (\w+)\(([^)]*)\)/g)]

    expect(exportadas.length).toBeGreaterThan(0)
    for (const [, nome, parametros] of exportadas) {
      expect(parametros.trim().startsWith('usuarioId: string'), nome).toBe(true)
    }
  })

  it.each(ARQUIVOS)('%s filtra toda consulta por usuarioId', (arquivo) => {
    const fonte = readFileSync(path.join(PASTA, arquivo), 'utf8')
    const chamadas = [...fonte.matchAll(/prisma\.\w+\.\w+\(/g)]

    expect(chamadas.length).toBeGreaterThan(0)
    for (const chamada of chamadas) {
      const trecho = fonte.slice(chamada.index, chamada.index! + 400)
      expect(trecho.includes('usuarioId'), trecho.slice(0, 80)).toBe(true)
    }
  })
})
