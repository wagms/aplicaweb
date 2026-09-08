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
      // O argumento da própria chamada, não uma janela de caracteres: assim a
      // palavra usuarioId num comentário vizinho não conta como filtro.
      const argumento = argumentoDaChamada(fonte, chamada.index! + chamada[0].length - 1)
      expect(argumento.includes('usuarioId'), fonte.slice(chamada.index, chamada.index! + 80)).toBe(
        true,
      )
    }
  })

  // Escritas dentro de prisma.$transaction usam o cliente `tx`, que não começa
  // com `prisma.` e por isso escapava do teste acima. Elas operam sobre ids já
  // provados, e a prova é a leitura anterior filtrada por usuarioId na mesma
  // função — é isso que este teste exige.
  it.each(ARQUIVOS)('%s prova a posse antes de escrever dentro de transação', (arquivo) => {
    const fonte = readFileSync(path.join(PASTA, arquivo), 'utf8')

    for (const chamada of fonte.matchAll(/\btx\.\w+\.\w+\(/g)) {
      const funcao = funcaoQueContem(fonte, chamada.index!)
      expect(funcao, `chamada ${chamada[0]} fora de função exportada`).not.toBeNull()

      const antes = fonte.slice(funcao!.index, chamada.index)
      expect(
        /find\w+\(\{\s*where:\s*\{[^}]*usuarioId/.test(antes),
        `${funcao![1]} escreve com ${chamada[0]} sem ter lido nada filtrado por usuarioId antes`,
      ).toBe(true)
    }
  })
})

/** Texto do argumento da chamada cujo parêntese de abertura está em `abre`. */
function argumentoDaChamada(fonte: string, abre: number): string {
  let profundidade = 0
  for (let i = abre; i < fonte.length; i++) {
    if (fonte[i] === '(') profundidade += 1
    else if (fonte[i] === ')') {
      profundidade -= 1
      if (profundidade === 0) return fonte.slice(abre + 1, i)
    }
  }
  return fonte.slice(abre)
}

/** Última `export async function` que começa antes de `posicao`. */
function funcaoQueContem(fonte: string, posicao: number): RegExpMatchArray | null {
  let achada: RegExpMatchArray | null = null
  for (const encontro of fonte.matchAll(/export async function (\w+)\(/g)) {
    if (encontro.index! >= posicao) break
    achada = encontro
  }
  return achada
}
