# AplicaWeb — Plano de Implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Construir um app web pessoal que registra aplicações de Mounjaro, controla o rodízio dos locais, calcula a próxima dose e acompanha a perda de peso rumo a uma meta, com contas criadas apenas por administrador.

**Architecture:** Next.js App Router com toda a lógica de negócio isolada em `src/dominio/` como funções puras — sem banco, sem React, testadas em unidade. Em volta ficam a camada de dados (Prisma), a autenticação (Argon2 + sessão em cookie) e as telas, que apenas chamam o domínio. Mutações são server actions validadas com Zod.

**Tech Stack:** Next.js 15 (App Router, TypeScript) · Prisma · Postgres (Neon) · Vitest + Testing Library · date-fns / date-fns-tz · @node-rs/argon2 · Zod · CSS próprio com variáveis · deploy na Vercel

**Spec:** `docs/superpowers/specs/2026-09-06-aplicaweb-mounjaro-design.md`

## Global Constraints

- **Idioma:** todo texto de interface, mensagem de erro, nome de rota e identificador de código em português. Sem mistura com inglês.
- **Fuso:** `America/Sao_Paulo` (horário de Brasília). Timestamps gravados em UTC; toda diferença em dias calculada em dias-calendário no fuso, nunca por subtração de milissegundos.
- **Sinal dos pesos:** valor positivo significa peso perdido, negativo significa ganho. O mesmo sinal em domínio e interface.
- **Cores (claro):** fundo `#EEF0EC`, texto `#14262B`, acento `#0E6B62`, pele `#E4CFC2`, alerta `#B5651D`.
- **Cores (escuro):** fundo `#101E22`, texto `#EEF0EC`, acento `#4FB3A3`, pele `#D8C3B6`, alerta `#E39A4E`.
- **Âmbar é exclusivo** de "local ainda não descansou o mínimo". Nenhum outro uso.
- **Tipografia:** Bricolage Grotesque em números e títulos, Archivo em texto e formulários. Nunca caixa alta espaçada como rótulo.
- **Movimento:** um único momento animado no app (salvar aplicação). Sem animação de entrada em cartões nem transição em hover. `prefers-reduced-motion` respeitado.
- **Segurança:** toda consulta filtra por `usuarioId` da sessão. Nenhuma rota aceita id de usuário vindo do cliente. Rotas de admin verificam papel no servidor. Nenhuma credencial em arquivo versionado.
- **Descanso mínimo padrão:** 28 dias. Frequência padrão: 7 dias.
- **Testes:** `npm test` roda tudo. Todo passo de implementação nasce de um teste que falha primeiro.

## Estrutura de arquivos

```
src/
  dominio/
    datas.ts        diferença em dias-calendário no fuso de Brasília
    ciclo.ts        última aplicação, próxima dose, estado do trilho
    rodizio.ts      descanso por local, elegibilidade, próximo local
    peso.ts         perda na semana, perda total, progresso da meta
    tipos.ts        tipos compartilhados do domínio
  dados/
    prisma.ts       cliente único
    usuarios.ts     consultas de usuário e admin
    locais.ts       CRUD de locais, sempre por usuarioId
    aplicacoes.ts   CRUD de aplicações e pesagens ligadas
    configuracao.ts leitura e escrita da configuração
  auth/
    senha.ts        hash e verificação Argon2
    sessao.ts       criar, ler e encerrar sessão em cookie
    guarda.ts       exigirUsuario, exigirAdmin, regras puras de permissão
  app/
    layout.tsx, globals.css
    entrar/         login
    trocar-senha/   troca obrigatória
    (app)/          telas autenticadas: inicio, registrar, historico, progresso, ajustes
    admin/          gestão de usuários
  ui/
    TrilhoCiclo.tsx, MapaCorpo.tsx, GraficoPeso.tsx, SeletorTema.tsx,
    Navegacao.tsx, campos.tsx
prisma/
  schema.prisma, seed.ts
```

Divisão por responsabilidade, não por camada técnica: `rodizio.ts` guarda tudo sobre rodízio — cálculo, elegibilidade e escolha — e nada mais.

---

### Task 1: Esqueleto do projeto e suíte de testes

**Files:**
- Create: `package.json`, `tsconfig.json`, `next.config.ts`, `vitest.config.ts`, `vitest.setup.ts`, `.gitignore`, `.env.local.exemplo`
- Test: `src/dominio/fumaca.test.ts`

**Interfaces:**
- Consumes: nada
- Produces: alias `@/` apontando para `src/`; comandos `npm run dev`, `npm test`, `npm run build`

- [ ] **Step 1: Criar o projeto Next.js na pasta atual**

```bash
npx create-next-app@latest . --typescript --app --src-dir --eslint --no-tailwind --import-alias "@/*" --use-npm
```

A pasta já contém `.git` e `docs/`; o instalador aceita e não sobrescreve nenhum dos dois.

- [ ] **Step 2: Instalar dependências**

```bash
npm install prisma @prisma/client zod date-fns date-fns-tz @node-rs/argon2
npm install -D vitest @vitejs/plugin-react jsdom @testing-library/react @testing-library/jest-dom @testing-library/user-event tsx
```

- [ ] **Step 3: Configurar o Vitest**

`vitest.config.ts`:

```ts
import { defineConfig } from 'vitest/config'
import react from '@vitejs/plugin-react'
import path from 'node:path'

export default defineConfig({
  plugins: [react()],
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./vitest.setup.ts'],
  },
  resolve: {
    alias: { '@': path.resolve(__dirname, 'src') },
  },
})
```

`vitest.setup.ts`:

```ts
import '@testing-library/jest-dom/vitest'
```

Em `package.json`, dentro de `"scripts"`, adicionar:

```json
"test": "vitest run",
"test:watch": "vitest"
```

- [ ] **Step 4: Escrever o teste de fumaça**

`src/dominio/fumaca.test.ts`:

```ts
import { describe, it, expect } from 'vitest'

describe('suíte de testes', () => {
  it('roda', () => {
    expect(1 + 1).toBe(2)
  })
})
```

- [ ] **Step 5: Rodar os testes**

Run: `npm test`
Expected: PASS, 1 teste.

- [ ] **Step 6: Proteger segredos e criar o arquivo de exemplo**

Acrescentar ao final de `.gitignore`:

```
.env
.env.local
.env*.local
```

Criar `.env.local.exemplo` (este sim é versionado, sem valores reais):

```
DATABASE_URL="postgresql://usuario:senha@host/banco?sslmode=require"
ADMIN_EMAIL="voce@exemplo.com"
ADMIN_SENHA="troque-no-primeiro-acesso"
```

- [ ] **Step 7: Confirmar que o app sobe**

Run: `npm run dev`
Expected: servidor em `http://localhost:3000` respondendo com a página inicial padrão. Encerrar com Ctrl+C.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "chore: esqueleto Next.js com Vitest e protecao de segredos"
```

---

### Task 2: Datas no fuso de Brasília e ciclo da dose

**Files:**
- Create: `src/dominio/tipos.ts`, `src/dominio/datas.ts`, `src/dominio/ciclo.ts`
- Test: `src/dominio/datas.test.ts`, `src/dominio/ciclo.test.ts`
- Delete: `src/dominio/fumaca.test.ts`

**Interfaces:**
- Consumes: nada
- Produces:
  - `FUSO: 'America/Sao_Paulo'`
  - `diasEntre(inicio: Date, fim: Date): number`
  - `somarDias(data: Date, dias: number): Date`
  - `type AplicacaoRegistro = { id: string; localId: string; aplicadaEm: Date; doseMg: number }`
  - `ultimaAplicacao(aplicacoes: AplicacaoRegistro[]): AplicacaoRegistro | null`
  - `proximaDose(aplicacoes: AplicacaoRegistro[], frequenciaDias: number): Date | null`
  - `type EstadoCiclo = { ultima: AplicacaoRegistro | null; proxima: Date | null; diasRestantes: number | null; progresso: number; atrasada: boolean }`
  - `estadoCiclo(aplicacoes: AplicacaoRegistro[], frequenciaDias: number, agora: Date): EstadoCiclo`

- [ ] **Step 1: Escrever os testes de datas**

`src/dominio/datas.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { diasEntre, somarDias } from './datas'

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
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./datas".

- [ ] **Step 3: Implementar `datas.ts`**

```ts
import { addDays, differenceInCalendarDays } from 'date-fns'
import { toZonedTime } from 'date-fns-tz'

export const FUSO = 'America/Sao_Paulo'

/** Dias-calendário entre dois instantes, contados no horário de Brasília. */
export function diasEntre(inicio: Date, fim: Date): number {
  return differenceInCalendarDays(toZonedTime(fim, FUSO), toZonedTime(inicio, FUSO))
}

export function somarDias(data: Date, dias: number): Date {
  return addDays(data, dias)
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 5 testes.

- [ ] **Step 5: Escrever os testes de ciclo**

`src/dominio/ciclo.test.ts`:

```ts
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
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./ciclo".

- [ ] **Step 7: Implementar `tipos.ts` e `ciclo.ts`**

`src/dominio/tipos.ts`:

```ts
export type AplicacaoRegistro = {
  id: string
  localId: string
  aplicadaEm: Date
  doseMg: number
}

export type LocalRegistro = {
  id: string
  nome: string
  zona: Zona
  ordem: number
}

export type Zona =
  | 'BRACO_ESQ'
  | 'BRACO_DIR'
  | 'ABDOMEN_ESQ'
  | 'ABDOMEN_DIR'
  | 'COXA_ESQ'
  | 'COXA_DIR'

export type PesagemRegistro = {
  medidaEm: Date
  pesoKg: number
}
```

`src/dominio/ciclo.ts`:

```ts
import { diasEntre, somarDias } from './datas'
import type { AplicacaoRegistro } from './tipos'

export type EstadoCiclo = {
  ultima: AplicacaoRegistro | null
  proxima: Date | null
  diasRestantes: number | null
  /** Posição do marcador de hoje no trilho, de 0 (última dose) a 1 (próxima). */
  progresso: number
  atrasada: boolean
}

export function ultimaAplicacao(
  aplicacoes: AplicacaoRegistro[],
): AplicacaoRegistro | null {
  if (aplicacoes.length === 0) return null
  return aplicacoes.reduce((maior, atual) =>
    atual.aplicadaEm > maior.aplicadaEm ? atual : maior,
  )
}

export function proximaDose(
  aplicacoes: AplicacaoRegistro[],
  frequenciaDias: number,
): Date | null {
  const ultima = ultimaAplicacao(aplicacoes)
  if (!ultima) return null
  return somarDias(ultima.aplicadaEm, frequenciaDias)
}

export function estadoCiclo(
  aplicacoes: AplicacaoRegistro[],
  frequenciaDias: number,
  agora: Date,
): EstadoCiclo {
  const ultima = ultimaAplicacao(aplicacoes)
  if (!ultima) {
    return { ultima: null, proxima: null, diasRestantes: null, progresso: 0, atrasada: false }
  }

  const proxima = somarDias(ultima.aplicadaEm, frequenciaDias)
  const diasRestantes = diasEntre(agora, proxima)
  const decorridos = diasEntre(ultima.aplicadaEm, agora)
  const progresso = Math.min(1, Math.max(0, decorridos / frequenciaDias))

  return { ultima, proxima, diasRestantes, progresso, atrasada: diasRestantes < 0 }
}
```

- [ ] **Step 8: Rodar e ver passar**

Run: `npm test`
Expected: PASS, todos os testes de `datas` e `ciclo`.

- [ ] **Step 9: Remover o teste de fumaça e commitar**

```bash
rm src/dominio/fumaca.test.ts
npm test
git add -A
git commit -m "feat: datas no fuso de Brasilia e calculo do ciclo da dose"
```

---

### Task 3: Rodízio dos locais

**Files:**
- Create: `src/dominio/rodizio.ts`
- Test: `src/dominio/rodizio.test.ts`

**Interfaces:**
- Consumes: `diasEntre` de `@/dominio/datas`; `AplicacaoRegistro`, `LocalRegistro`, `Zona` de `@/dominio/tipos`
- Produces:
  - `type EstadoLocal = { local: LocalRegistro; ultimaAplicacaoEm: Date | null; diasDescanso: number | null; elegivel: boolean }`
  - `estadoLocais(locais: LocalRegistro[], aplicacoes: AplicacaoRegistro[], dataReferencia: Date, descansoMinimoDias: number): EstadoLocal[]`
  - `type Sugestao = { local: LocalRegistro; emAlerta: boolean }`
  - `proximoLocal(estados: EstadoLocal[]): Sugestao | null`

- [ ] **Step 1: Escrever os testes**

`src/dominio/rodizio.test.ts`:

```ts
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
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./rodizio".

- [ ] **Step 3: Implementar `rodizio.ts`**

```ts
import { diasEntre } from './datas'
import type { AplicacaoRegistro, LocalRegistro } from './tipos'

export type EstadoLocal = {
  local: LocalRegistro
  ultimaAplicacaoEm: Date | null
  /** Dias de descanso na data de referência. `null` quando o local nunca foi usado. */
  diasDescanso: number | null
  elegivel: boolean
}

export type Sugestao = {
  local: LocalRegistro
  emAlerta: boolean
}

export function estadoLocais(
  locais: LocalRegistro[],
  aplicacoes: AplicacaoRegistro[],
  dataReferencia: Date,
  descansoMinimoDias: number,
): EstadoLocal[] {
  return locais.map((local) => {
    const doLocal = aplicacoes.filter((a) => a.localId === local.id)

    if (doLocal.length === 0) {
      return { local, ultimaAplicacaoEm: null, diasDescanso: null, elegivel: true }
    }

    const ultimaAplicacaoEm = doLocal.reduce((maior, atual) =>
      atual.aplicadaEm > maior.aplicadaEm ? atual : maior,
    ).aplicadaEm

    const diasDescanso = diasEntre(ultimaAplicacaoEm, dataReferencia)

    return {
      local,
      ultimaAplicacaoEm,
      diasDescanso,
      elegivel: diasDescanso >= descansoMinimoDias,
    }
  })
}

export function proximoLocal(estados: EstadoLocal[]): Sugestao | null {
  if (estados.length === 0) return null

  const nuncaUsados = estados.filter((e) => e.diasDescanso === null)
  if (nuncaUsados.length > 0) {
    const escolhido = [...nuncaUsados].sort((a, b) => a.local.ordem - b.local.ordem)[0]
    return { local: escolhido.local, emAlerta: false }
  }

  const porDescanso = (a: EstadoLocal, b: EstadoLocal) =>
    b.diasDescanso! - a.diasDescanso! || a.local.ordem - b.local.ordem

  const elegiveis = estados.filter((e) => e.elegivel)
  if (elegiveis.length > 0) {
    return { local: [...elegiveis].sort(porDescanso)[0].local, emAlerta: false }
  }

  return { local: [...estados].sort(porDescanso)[0].local, emAlerta: true }
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, incluindo o teste de 10 semanas de rodízio.

- [ ] **Step 5: Commit**

```bash
git add src/dominio/rodizio.ts src/dominio/rodizio.test.ts
git commit -m "feat: rodizio de locais com descanso minimo e data de referencia"
```

---

### Task 4: Cálculos de peso

**Files:**
- Create: `src/dominio/peso.ts`
- Test: `src/dominio/peso.test.ts`

**Interfaces:**
- Consumes: `diasEntre` de `@/dominio/datas`; `PesagemRegistro` de `@/dominio/tipos`
- Produces:
  - `type ResumoPeso = { pesoAtualKg: number | null; perdaTotalKg: number | null; perdaSemanaKg: number | null; progressoMeta: number | null; excedenteMetaKg: number | null }`
  - `resumoPeso(pesagens: PesagemRegistro[], pesoInicialKg: number | null, pesoMetaKg: number | null): ResumoPeso`

- [ ] **Step 1: Escrever os testes**

`src/dominio/peso.test.ts`:

```ts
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
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./peso".

- [ ] **Step 3: Implementar `peso.ts`**

```ts
import { diasEntre } from './datas'
import type { PesagemRegistro } from './tipos'

export type ResumoPeso = {
  pesoAtualKg: number | null
  /** Positivo quando perdeu peso, negativo quando ganhou. */
  perdaTotalKg: number | null
  perdaSemanaKg: number | null
  /** De 0 a 100. `null` quando peso inicial ou meta não permitem o cálculo. */
  progressoMeta: number | null
  /** Quilos abaixo da meta, quando ela já foi ultrapassada. */
  excedenteMetaKg: number | null
}

const RESUMO_VAZIO: ResumoPeso = {
  pesoAtualKg: null,
  perdaTotalKg: null,
  perdaSemanaKg: null,
  progressoMeta: null,
  excedenteMetaKg: null,
}

export function resumoPeso(
  pesagens: PesagemRegistro[],
  pesoInicialKg: number | null,
  pesoMetaKg: number | null,
): ResumoPeso {
  if (pesagens.length === 0) return RESUMO_VAZIO

  const ordenadas = [...pesagens].sort(
    (a, b) => a.medidaEm.getTime() - b.medidaEm.getTime(),
  )
  const atual = ordenadas[ordenadas.length - 1]
  const anteriores = ordenadas.slice(0, -1)

  const perdaSemanaKg =
    anteriores.length === 0
      ? null
      : arredondar(referenciaSemanal(anteriores, atual).pesoKg - atual.pesoKg)

  const perdaTotalKg =
    pesoInicialKg === null ? null : arredondar(pesoInicialKg - atual.pesoKg)

  const metaValida =
    pesoInicialKg !== null && pesoMetaKg !== null && pesoMetaKg < pesoInicialKg

  const progressoMeta = metaValida
    ? Math.min(
        100,
        Math.max(0, ((pesoInicialKg! - atual.pesoKg) / (pesoInicialKg! - pesoMetaKg!)) * 100),
      )
    : null

  const excedenteMetaKg =
    metaValida && atual.pesoKg < pesoMetaKg! ? arredondar(pesoMetaKg! - atual.pesoKg) : null

  return {
    pesoAtualKg: atual.pesoKg,
    perdaTotalKg,
    perdaSemanaKg,
    progressoMeta,
    excedenteMetaKg,
  }
}

/** A pesagem anterior cuja distância até 7 dias antes da atual é a menor. */
function referenciaSemanal(
  anteriores: PesagemRegistro[],
  atual: PesagemRegistro,
): PesagemRegistro {
  return anteriores.reduce((melhor, candidata) =>
    Math.abs(diasEntre(candidata.medidaEm, atual.medidaEm) - 7) <
    Math.abs(diasEntre(melhor.medidaEm, atual.medidaEm) - 7)
      ? candidata
      : melhor,
  )
}

function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, todos os testes de peso.

- [ ] **Step 5: Commit**

```bash
git add src/dominio/peso.ts src/dominio/peso.test.ts
git commit -m "feat: calculos de perda semanal, total e progresso da meta"
```

---

### Task 5: Banco de dados, esquema e seed do administrador

**Files:**
- Create: `prisma/schema.prisma`, `prisma/seed.ts`, `src/dados/prisma.ts`, `.env.local`
- Modify: `package.json` (scripts `db:migrate`, `db:seed`, bloco `prisma`)

**Interfaces:**
- Consumes: `hashSenha` ainda não existe nesta altura — o seed usa `@node-rs/argon2` diretamente e a Task 6 o substitui por `hashSenha`.
- Produces:
  - `prisma` (cliente único) em `@/dados/prisma`
  - Enums `Papel` (`ADMIN` | `USUARIO`) e `Zona` (`BRACO_ESQ` | `BRACO_DIR` | `ABDOMEN_ESQ` | `ABDOMEN_DIR` | `COXA_ESQ` | `COXA_DIR`)
  - Modelos `Usuario`, `Sessao`, `Configuracao`, `Local`, `Aplicacao`, `Pesagem`

- [ ] **Step 1: Criar o banco na Neon e gravar as credenciais**

Criar um projeto Postgres gratuito em `https://neon.tech` e copiar a string de conexão. Criar `.env.local` (não versionado) com:

```
DATABASE_URL="<a string de conexão da Neon>"
ADMIN_EMAIL="voce@exemplo.com"
ADMIN_SENHA="troque-no-primeiro-acesso"
```

`ADMIN_SENHA` é temporária: o seed marca `precisaTrocarSenha`, e o primeiro login exige a definitiva.

- [ ] **Step 2: Escrever o esquema**

`prisma/schema.prisma`:

```prisma
generator client {
  provider = "prisma-client-js"
}

datasource db {
  provider = "postgresql"
  url      = env("DATABASE_URL")
}

enum Papel {
  ADMIN
  USUARIO
}

enum Zona {
  BRACO_ESQ
  BRACO_DIR
  ABDOMEN_ESQ
  ABDOMEN_DIR
  COXA_ESQ
  COXA_DIR
}

model Usuario {
  id                 String   @id @default(cuid())
  nome               String
  email              String   @unique
  senhaHash          String
  papel              Papel    @default(USUARIO)
  ativo              Boolean  @default(true)
  precisaTrocarSenha Boolean  @default(true)
  criadoEm           DateTime @default(now())

  configuracao Configuracao?
  sessoes      Sessao[]
  locais       Local[]
  aplicacoes   Aplicacao[]
  pesagens     Pesagem[]
}

model Sessao {
  id        String   @id @default(cuid())
  tokenHash String   @unique
  usuarioId String
  expiraEm  DateTime
  criadaEm  DateTime @default(now())

  usuario Usuario @relation(fields: [usuarioId], references: [id], onDelete: Cascade)

  @@index([usuarioId])
}

model Configuracao {
  id                 String @id @default(cuid())
  usuarioId          String @unique
  frequenciaDias     Int    @default(7)
  descansoMinimoDias Int    @default(28)
  pesoInicialKg      Float?
  pesoMetaKg         Float?

  usuario Usuario @relation(fields: [usuarioId], references: [id], onDelete: Cascade)
}

model Local {
  id        String  @id @default(cuid())
  usuarioId String
  nome      String
  zona      Zona
  ativo     Boolean @default(true)
  ordem     Int

  usuario    Usuario     @relation(fields: [usuarioId], references: [id], onDelete: Cascade)
  aplicacoes Aplicacao[]

  @@index([usuarioId])
}

model Aplicacao {
  id         String   @id @default(cuid())
  usuarioId  String
  localId    String
  aplicadaEm DateTime
  doseMg     Float
  observacao String?
  criadaEm   DateTime @default(now())

  usuario Usuario  @relation(fields: [usuarioId], references: [id], onDelete: Cascade)
  local   Local    @relation(fields: [localId], references: [id], onDelete: Restrict)
  pesagem Pesagem?

  @@index([usuarioId, aplicadaEm])
}

model Pesagem {
  id          String   @id @default(cuid())
  usuarioId   String
  medidaEm    DateTime
  pesoKg      Float
  aplicacaoId String?  @unique

  usuario   Usuario    @relation(fields: [usuarioId], references: [id], onDelete: Cascade)
  aplicacao Aplicacao? @relation(fields: [aplicacaoId], references: [id], onDelete: Cascade)

  @@index([usuarioId, medidaEm])
}
```

- [ ] **Step 3: Rodar a migração**

```bash
npx prisma migrate dev --name esquema-inicial
```

Expected: migração aplicada e cliente Prisma gerado.

- [ ] **Step 4: Criar o cliente único**

`src/dados/prisma.ts`:

```ts
import { PrismaClient } from '@prisma/client'

const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma = globalParaPrisma.prisma ?? new PrismaClient()

if (process.env.NODE_ENV !== 'production') globalParaPrisma.prisma = prisma
```

- [ ] **Step 5: Escrever o seed**

`prisma/seed.ts`:

```ts
import { PrismaClient, Zona } from '@prisma/client'
import { hash } from '@node-rs/argon2'

const prisma = new PrismaClient()

const LOCAIS_PADRAO: { nome: string; zona: Zona; ordem: number }[] = [
  { nome: 'Abdômen esquerdo', zona: 'ABDOMEN_ESQ', ordem: 1 },
  { nome: 'Abdômen direito', zona: 'ABDOMEN_DIR', ordem: 2 },
  { nome: 'Coxa esquerda', zona: 'COXA_ESQ', ordem: 3 },
  { nome: 'Coxa direita', zona: 'COXA_DIR', ordem: 4 },
  { nome: 'Braço esquerdo', zona: 'BRACO_ESQ', ordem: 5 },
]

async function main() {
  const email = process.env.ADMIN_EMAIL
  const senha = process.env.ADMIN_SENHA

  if (!email || !senha) {
    throw new Error('Defina ADMIN_EMAIL e ADMIN_SENHA em .env.local antes de rodar o seed.')
  }

  const existente = await prisma.usuario.findUnique({ where: { email } })
  if (existente) {
    console.log(`Administrador ${email} já existe. Nada a fazer.`)
    return
  }

  const usuario = await prisma.usuario.create({
    data: {
      nome: 'Administrador',
      email,
      senhaHash: await hash(senha),
      papel: 'ADMIN',
      precisaTrocarSenha: true,
      configuracao: { create: {} },
      locais: { create: LOCAIS_PADRAO },
    },
  })

  console.log(`Administrador criado: ${usuario.email}. Troque a senha no primeiro acesso.`)
}

main()
  .catch((erro) => {
    console.error(erro)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
```

- [ ] **Step 6: Ligar o seed ao npm**

Em `package.json`, adicionar aos `scripts`:

```json
"db:migrate": "prisma migrate dev",
"db:seed": "tsx --env-file=.env.local prisma/seed.ts"
```

- [ ] **Step 7: Rodar o seed e conferir**

```bash
npm run db:seed
npx prisma studio
```

Expected: mensagem "Administrador criado". No Prisma Studio, um `Usuario` com `papel: ADMIN`, `precisaTrocarSenha: true`, `senhaHash` começando com `$argon2id$`, uma `Configuracao` com `frequenciaDias: 7` e cinco `Local`. Encerrar o Studio com Ctrl+C.

- [ ] **Step 8: Confirmar que nada sensível foi versionado**

Run: `git status --porcelain --untracked-files=all | grep -i "env.local"`
Expected: nenhuma saída — `.env.local` está ignorado.

- [ ] **Step 9: Commit**

```bash
git add prisma package.json src/dados/prisma.ts
git commit -m "feat: esquema do banco e seed do administrador"
```

---

### Task 6: Senha, sessão e login

**Files:**
- Create: `src/auth/senha.ts`, `src/auth/sessao.ts`, `src/app/entrar/page.tsx`, `src/app/entrar/acoes.ts`
- Modify: `prisma/seed.ts` (usar `hashSenha` em vez de `hash` direto)
- Test: `src/auth/senha.test.ts`

**Interfaces:**
- Consumes: `prisma` de `@/dados/prisma`
- Produces:
  - `hashSenha(senha: string): Promise<string>`
  - `verificarSenha(hashArmazenado: string, senha: string): Promise<boolean>`
  - `hashToken(token: string): string`
  - `criarSessao(usuarioId: string): Promise<void>` — grava o cookie `sessao`
  - `lerSessao(): Promise<UsuarioSessao | null>` onde `UsuarioSessao = { id: string; nome: string; email: string; papel: 'ADMIN' | 'USUARIO'; precisaTrocarSenha: boolean }`
  - `encerrarSessao(): Promise<void>`

- [ ] **Step 1: Escrever os testes de senha e token**

`src/auth/senha.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { hashSenha, verificarSenha, hashToken } from './senha'

describe('hashSenha', () => {
  it('gera um hash argon2id que não contém a senha', async () => {
    const resultado = await hashSenha('AdminWagner02050205!')
    expect(resultado).toMatch(/^\$argon2id\$/)
    expect(resultado).not.toContain('AdminWagner02050205!')
  })

  it('gera hashes diferentes para a mesma senha', async () => {
    const [a, b] = await Promise.all([hashSenha('admin123'), hashSenha('admin123')])
    expect(a).not.toBe(b)
  })
})

describe('verificarSenha', () => {
  it('aceita a senha correta', async () => {
    const armazenado = await hashSenha('admin123')
    expect(await verificarSenha(armazenado, 'admin123')).toBe(true)
  })

  it('recusa a senha errada', async () => {
    const armazenado = await hashSenha('admin123')
    expect(await verificarSenha(armazenado, 'admin124')).toBe(false)
  })

  it('recusa em vez de estourar quando o hash está corrompido', async () => {
    expect(await verificarSenha('não-é-um-hash', 'admin123')).toBe(false)
  })
})

describe('hashToken', () => {
  it('é determinístico e não devolve o token original', () => {
    const token = 'abc123'
    expect(hashToken(token)).toBe(hashToken(token))
    expect(hashToken(token)).not.toBe(token)
    expect(hashToken(token)).toHaveLength(64)
  })
})
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./senha".

- [ ] **Step 3: Implementar `senha.ts`**

```ts
import { createHash } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'

export function hashSenha(senha: string): Promise<string> {
  return hash(senha)
}

export async function verificarSenha(
  hashArmazenado: string,
  senha: string,
): Promise<boolean> {
  try {
    return await verify(hashArmazenado, senha)
  } catch {
    return false
  }
}

/** O token do cookie nunca é gravado em texto: o banco guarda só este hash. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 6 testes novos.

- [ ] **Step 5: Implementar a sessão**

`src/auth/sessao.ts`:

```ts
import { randomBytes } from 'node:crypto'
import { cookies } from 'next/headers'
import { prisma } from '@/dados/prisma'
import { hashToken } from './senha'

const COOKIE = 'sessao'
const DURACAO_DIAS = 30

export type UsuarioSessao = {
  id: string
  nome: string
  email: string
  papel: 'ADMIN' | 'USUARIO'
  precisaTrocarSenha: boolean
}

export async function criarSessao(usuarioId: string): Promise<void> {
  const token = randomBytes(32).toString('hex')
  const expiraEm = new Date(Date.now() + DURACAO_DIAS * 24 * 60 * 60 * 1000)

  await prisma.sessao.create({
    data: { tokenHash: hashToken(token), usuarioId, expiraEm },
  })

  const armazem = await cookies()
  armazem.set(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    expires: expiraEm,
  })
}

export async function lerSessao(): Promise<UsuarioSessao | null> {
  const token = (await cookies()).get(COOKIE)?.value
  if (!token) return null

  const sessao = await prisma.sessao.findUnique({
    where: { tokenHash: hashToken(token) },
    include: { usuario: true },
  })

  if (!sessao || sessao.expiraEm < new Date() || !sessao.usuario.ativo) return null

  const { id, nome, email, papel, precisaTrocarSenha } = sessao.usuario
  return { id, nome, email, papel, precisaTrocarSenha }
}

export async function encerrarSessao(): Promise<void> {
  const armazem = await cookies()
  const token = armazem.get(COOKIE)?.value

  if (token) {
    await prisma.sessao.deleteMany({ where: { tokenHash: hashToken(token) } })
  }

  armazem.delete(COOKIE)
}
```

- [ ] **Step 6: Implementar a ação de login**

`src/app/entrar/acoes.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/dados/prisma'
import { verificarSenha } from '@/auth/senha'
import { criarSessao } from '@/auth/sessao'

const esquema = z.object({
  email: z.string().trim().toLowerCase().email('Digite um e-mail válido.'),
  senha: z.string().min(1, 'Digite sua senha.'),
})

export type EstadoLogin = { erro?: string }

export async function entrar(
  _anterior: EstadoLogin,
  dados: FormData,
): Promise<EstadoLogin> {
  const analise = esquema.safeParse({
    email: dados.get('email'),
    senha: dados.get('senha'),
  })

  if (!analise.success) {
    return { erro: analise.error.issues[0].message }
  }

  const usuario = await prisma.usuario.findUnique({
    where: { email: analise.data.email },
  })

  const senhaConfere =
    usuario !== null && (await verificarSenha(usuario.senhaHash, analise.data.senha))

  // Mesma mensagem para e-mail inexistente e senha errada: não revela quem tem conta.
  if (!usuario || !senhaConfere) {
    return { erro: 'E-mail ou senha não conferem.' }
  }

  if (!usuario.ativo) {
    return { erro: 'Esta conta está desativada. Fale com o administrador.' }
  }

  await criarSessao(usuario.id)
  redirect(usuario.precisaTrocarSenha ? '/trocar-senha' : '/inicio')
}
```

- [ ] **Step 7: Implementar a tela de login**

`src/app/entrar/page.tsx`:

```tsx
'use client'

import { useActionState } from 'react'
import { entrar, type EstadoLogin } from './acoes'

const inicial: EstadoLogin = {}

export default function Entrar() {
  const [estado, acao, enviando] = useActionState(entrar, inicial)

  return (
    <main className="entrar">
      <h1>AplicaWeb</h1>
      <p className="entrar__linha">Acompanhe suas aplicações e seu progresso.</p>

      <form action={acao} className="formulario">
        <label htmlFor="email">E-mail</label>
        <input id="email" name="email" type="email" autoComplete="email" required />

        <label htmlFor="senha">Senha</label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="current-password"
          required
        />

        {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Entrando…' : 'Entrar'}
        </button>
      </form>
    </main>
  )
}
```

- [ ] **Step 8: Alinhar o seed ao módulo de senha**

Em `prisma/seed.ts`, trocar `import { hash } from '@node-rs/argon2'` por `import { hashSenha } from '../src/auth/senha'` e `await hash(senha)` por `await hashSenha(senha)`. Rodar `npm run db:seed` e conferir a mensagem "já existe".

- [ ] **Step 9: Verificar o login manualmente**

Run: `npm run dev`, abrir `http://localhost:3000/entrar`.
Expected: entrar com o e-mail e a senha temporária redireciona para `/trocar-senha` (ainda 404 nesta altura — é o esperado). Senha errada mostra "E-mail ou senha não conferem." sem redirecionar.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: hash de senha, sessao em cookie e tela de login"
```

---

### Task 7: Guardas de acesso e troca obrigatória de senha

**Files:**
- Create: `src/auth/guarda.ts`, `src/app/trocar-senha/page.tsx`, `src/app/trocar-senha/acoes.ts`, `src/app/sair/route.ts`
- Test: `src/auth/guarda.test.ts`

**Interfaces:**
- Consumes: `lerSessao`, `encerrarSessao`, `UsuarioSessao` de `@/auth/sessao`; `hashSenha`, `verificarSenha` de `@/auth/senha`
- Produces:
  - `destinoPermitido(usuario: UsuarioSessao | null, rota: string): { permitido: boolean; redirecionarPara?: string }`
  - `exigirUsuario(): Promise<UsuarioSessao>` — redireciona para `/entrar` ou `/trocar-senha`
  - `exigirAdmin(): Promise<UsuarioSessao>` — redireciona para `/inicio` se não for admin

- [ ] **Step 1: Escrever os testes das regras puras**

`src/auth/guarda.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { destinoPermitido } from './guarda'
import type { UsuarioSessao } from './sessao'

const comum: UsuarioSessao = {
  id: 'u1',
  nome: 'Comum',
  email: 'comum@exemplo.com',
  papel: 'USUARIO',
  precisaTrocarSenha: false,
}

const admin: UsuarioSessao = { ...comum, id: 'u2', papel: 'ADMIN' }
const novato: UsuarioSessao = { ...comum, id: 'u3', precisaTrocarSenha: true }

describe('destinoPermitido', () => {
  it('manda visitante sem sessão para o login', () => {
    expect(destinoPermitido(null, '/inicio')).toEqual({
      permitido: false,
      redirecionarPara: '/entrar',
    })
  })

  it('deixa visitante sem sessão ver o login', () => {
    expect(destinoPermitido(null, '/entrar')).toEqual({ permitido: true })
  })

  it('prende quem tem senha temporária na troca de senha', () => {
    expect(destinoPermitido(novato, '/inicio')).toEqual({
      permitido: false,
      redirecionarPara: '/trocar-senha',
    })
    expect(destinoPermitido(novato, '/progresso')).toEqual({
      permitido: false,
      redirecionarPara: '/trocar-senha',
    })
    expect(destinoPermitido(novato, '/trocar-senha')).toEqual({ permitido: true })
  })

  it('nega a área de admin ao usuário comum', () => {
    expect(destinoPermitido(comum, '/admin')).toEqual({
      permitido: false,
      redirecionarPara: '/inicio',
    })
    expect(destinoPermitido(comum, '/admin/novo')).toEqual({
      permitido: false,
      redirecionarPara: '/inicio',
    })
  })

  it('libera a área de admin ao administrador', () => {
    expect(destinoPermitido(admin, '/admin')).toEqual({ permitido: true })
  })

  it('libera as telas comuns a qualquer usuário autenticado', () => {
    for (const rota of ['/inicio', '/registrar', '/historico', '/progresso', '/ajustes']) {
      expect(destinoPermitido(comum, rota)).toEqual({ permitido: true })
      expect(destinoPermitido(admin, rota)).toEqual({ permitido: true })
    }
  })

  it('tira quem já está logado da tela de login', () => {
    expect(destinoPermitido(comum, '/entrar')).toEqual({
      permitido: false,
      redirecionarPara: '/inicio',
    })
  })
})
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./guarda".

- [ ] **Step 3: Implementar `guarda.ts`**

```ts
import { redirect } from 'next/navigation'
import { lerSessao, type UsuarioSessao } from './sessao'

export type Destino = { permitido: boolean; redirecionarPara?: string }

const PUBLICAS = ['/entrar']
const TROCA_SENHA = '/trocar-senha'

/** Regra pura de acesso, testável sem cookies nem banco. */
export function destinoPermitido(
  usuario: UsuarioSessao | null,
  rota: string,
): Destino {
  const publica = PUBLICAS.includes(rota)

  if (!usuario) {
    return publica ? { permitido: true } : { permitido: false, redirecionarPara: '/entrar' }
  }

  if (publica) {
    return { permitido: false, redirecionarPara: '/inicio' }
  }

  if (usuario.precisaTrocarSenha) {
    return rota === TROCA_SENHA
      ? { permitido: true }
      : { permitido: false, redirecionarPara: TROCA_SENHA }
  }

  if (rota === TROCA_SENHA) {
    return { permitido: true }
  }

  if (rota.startsWith('/admin') && usuario.papel !== 'ADMIN') {
    return { permitido: false, redirecionarPara: '/inicio' }
  }

  return { permitido: true }
}

export async function exigirUsuario(): Promise<UsuarioSessao> {
  const usuario = await lerSessao()
  if (!usuario) redirect('/entrar')
  if (usuario.precisaTrocarSenha) redirect(TROCA_SENHA)
  return usuario
}

export async function exigirAdmin(): Promise<UsuarioSessao> {
  const usuario = await exigirUsuario()
  if (usuario.papel !== 'ADMIN') redirect('/inicio')
  return usuario
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 7 testes novos.

- [ ] **Step 5: Implementar a troca obrigatória de senha**

`src/app/trocar-senha/acoes.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/dados/prisma'
import { lerSessao } from '@/auth/sessao'
import { hashSenha, verificarSenha } from '@/auth/senha'

const esquema = z
  .object({
    senha: z.string().min(8, 'A senha precisa de pelo menos 8 caracteres.'),
    confirmacao: z.string(),
  })
  .refine((dados) => dados.senha === dados.confirmacao, {
    message: 'As duas senhas não são iguais.',
    path: ['confirmacao'],
  })

export type EstadoTroca = { erro?: string }

export async function trocarSenha(
  _anterior: EstadoTroca,
  dados: FormData,
): Promise<EstadoTroca> {
  const sessao = await lerSessao()
  if (!sessao) redirect('/entrar')

  const analise = esquema.safeParse({
    senha: dados.get('senha'),
    confirmacao: dados.get('confirmacao'),
  })

  if (!analise.success) {
    return { erro: analise.error.issues[0].message }
  }

  const usuario = await prisma.usuario.findUniqueOrThrow({ where: { id: sessao.id } })

  if (await verificarSenha(usuario.senhaHash, analise.data.senha)) {
    return { erro: 'Escolha uma senha diferente da atual.' }
  }

  await prisma.usuario.update({
    where: { id: sessao.id },
    data: {
      senhaHash: await hashSenha(analise.data.senha),
      precisaTrocarSenha: false,
    },
  })

  redirect('/inicio')
}
```

`src/app/trocar-senha/page.tsx`:

```tsx
'use client'

import { useActionState } from 'react'
import { trocarSenha, type EstadoTroca } from './acoes'

const inicial: EstadoTroca = {}

export default function TrocarSenha() {
  const [estado, acao, enviando] = useActionState(trocarSenha, inicial)

  return (
    <main className="entrar">
      <h1>Defina sua senha</h1>
      <p className="entrar__linha">
        Sua senha atual é temporária. Escolha uma nova para continuar.
      </p>

      <form action={acao} className="formulario">
        <label htmlFor="senha">Nova senha</label>
        <input
          id="senha"
          name="senha"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
        />

        <label htmlFor="confirmacao">Repita a nova senha</label>
        <input
          id="confirmacao"
          name="confirmacao"
          type="password"
          autoComplete="new-password"
          required
        />

        {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}

        <button type="submit" disabled={enviando}>
          {enviando ? 'Salvando…' : 'Salvar senha'}
        </button>
      </form>
    </main>
  )
}
```

- [ ] **Step 6: Implementar a saída**

`src/app/sair/route.ts`:

```ts
import { NextResponse } from 'next/server'
import { encerrarSessao } from '@/auth/sessao'

export async function POST(requisicao: Request) {
  await encerrarSessao()
  return NextResponse.redirect(new URL('/entrar', requisicao.url), { status: 303 })
}
```

- [ ] **Step 7: Verificar o fluxo manualmente**

Run: `npm run dev`
Expected: entrar com a senha temporária leva a `/trocar-senha`; tentar abrir `/inicio` antes de trocar volta para `/trocar-senha`; repetir a senha temporária mostra "Escolha uma senha diferente da atual."; salvar uma senha nova leva a `/inicio` (ainda 404 nesta altura) e um novo login já entra direto.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: guardas de acesso, troca obrigatoria de senha e saida"
```

---

### Task 8: Camada de dados

**Files:**
- Create: `src/dados/configuracao.ts`, `src/dados/locais.ts`, `src/dados/aplicacoes.ts`
- Test: `src/dados/escopo.test.ts`

**Interfaces:**
- Consumes: `prisma` de `@/dados/prisma`; `AplicacaoRegistro`, `LocalRegistro`, `PesagemRegistro`, `Zona` de `@/dominio/tipos`
- Produces:
  - `lerConfiguracao(usuarioId: string): Promise<Configuracao>` onde `Configuracao = { frequenciaDias: number; descansoMinimoDias: number; pesoInicialKg: number | null; pesoMetaKg: number | null }`
  - `salvarConfiguracao(usuarioId: string, dados: Configuracao): Promise<void>`
  - `listarLocais(usuarioId: string, incluirInativos?: boolean): Promise<LocalRegistro[]>`
  - `criarLocal(usuarioId: string, dados: { nome: string; zona: Zona }): Promise<void>`
  - `atualizarLocal(usuarioId: string, localId: string, dados: { nome: string; zona: Zona; ativo: boolean }): Promise<void>`
  - `listarAplicacoes(usuarioId: string): Promise<AplicacaoRegistro[]>`
  - `type AplicacaoDetalhada = AplicacaoRegistro & { localNome: string; observacao: string | null; pesoKg: number | null }`
  - `listarAplicacoesDetalhadas(usuarioId: string): Promise<AplicacaoDetalhada[]>`
  - `type DadosAplicacao = { localId: string; aplicadaEm: Date; doseMg: number; observacao: string | null; pesoKg: number | null }`
  - `criarAplicacao(usuarioId: string, dados: DadosAplicacao): Promise<void>`
  - `atualizarAplicacao(usuarioId: string, id: string, dados: DadosAplicacao): Promise<void>`
  - `excluirAplicacao(usuarioId: string, id: string): Promise<void>`
  - `listarPesagens(usuarioId: string): Promise<PesagemRegistro[]>`

Toda função recebe `usuarioId` como primeiro parâmetro e o usa no `where`. Nenhuma delas aceita um id vindo do formulário sem cruzar com o dono.

- [ ] **Step 1: Escrever o teste que trava o escopo por usuário**

Este teste lê o código-fonte da camada de dados. Ele existe porque um `where` sem `usuarioId` é a falha mais fácil de cometer e a mais difícil de perceber.

`src/dados/escopo.test.ts`:

```ts
import { describe, it, expect } from 'vitest'
import { readFileSync, readdirSync } from 'node:fs'
import path from 'node:path'

const PASTA = path.resolve(__dirname)
const ARQUIVOS = readdirSync(PASTA).filter(
  (nome) => nome.endsWith('.ts') && !nome.endsWith('.test.ts') && nome !== 'prisma.ts',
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
    const consultas = [...fonte.matchAll(/prisma\.\w+\.\w+\(\{[\s\S]*?\n  \}\)/g)]

    expect(consultas.length).toBeGreaterThan(0)
    for (const [consulta] of consultas) {
      expect(consulta.includes('usuarioId'), consulta.slice(0, 80)).toBe(true)
    }
  })
})
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "tem arquivos para conferir" falha, porque só existe `prisma.ts`.

- [ ] **Step 3: Implementar `configuracao.ts`**

```ts
import { prisma } from './prisma'

export type Configuracao = {
  frequenciaDias: number
  descansoMinimoDias: number
  pesoInicialKg: number | null
  pesoMetaKg: number | null
}

export async function lerConfiguracao(usuarioId: string): Promise<Configuracao> {
  const registro = await prisma.configuracao.upsert({
    where: { usuarioId },
    create: { usuarioId },
    update: {},
  })

  return {
    frequenciaDias: registro.frequenciaDias,
    descansoMinimoDias: registro.descansoMinimoDias,
    pesoInicialKg: registro.pesoInicialKg,
    pesoMetaKg: registro.pesoMetaKg,
  }
}

export async function salvarConfiguracao(
  usuarioId: string,
  dados: Configuracao,
): Promise<void> {
  await prisma.configuracao.upsert({
    where: { usuarioId },
    create: { usuarioId, ...dados },
    update: dados,
  })
}
```

- [ ] **Step 4: Implementar `locais.ts`**

```ts
import { prisma } from './prisma'
import type { LocalRegistro, Zona } from '@/dominio/tipos'

export async function listarLocais(
  usuarioId: string,
  incluirInativos = false,
): Promise<LocalRegistro[]> {
  const registros = await prisma.local.findMany({
    where: { usuarioId, ...(incluirInativos ? {} : { ativo: true }) },
    orderBy: { ordem: 'asc' },
  })

  return registros.map(({ id, nome, zona, ordem }) => ({ id, nome, zona, ordem }))
}

export async function criarLocal(
  usuarioId: string,
  dados: { nome: string; zona: Zona },
): Promise<void> {
  const ultimo = await prisma.local.findFirst({
    where: { usuarioId },
    orderBy: { ordem: 'desc' },
    select: { ordem: true },
  })

  await prisma.local.create({
    data: { usuarioId, nome: dados.nome, zona: dados.zona, ordem: (ultimo?.ordem ?? 0) + 1 },
  })
}

export async function atualizarLocal(
  usuarioId: string,
  localId: string,
  dados: { nome: string; zona: Zona; ativo: boolean },
): Promise<void> {
  // updateMany com usuarioId no where: id de outro dono simplesmente não casa.
  await prisma.local.updateMany({
    where: { id: localId, usuarioId },
    data: dados,
  })
}
```

- [ ] **Step 5: Implementar `aplicacoes.ts`**

```ts
import { prisma } from './prisma'
import type { AplicacaoRegistro, PesagemRegistro } from '@/dominio/tipos'

export type AplicacaoDetalhada = AplicacaoRegistro & {
  localNome: string
  observacao: string | null
  pesoKg: number | null
}

export type DadosAplicacao = {
  localId: string
  aplicadaEm: Date
  doseMg: number
  observacao: string | null
  pesoKg: number | null
}

export async function listarAplicacoes(usuarioId: string): Promise<AplicacaoRegistro[]> {
  const registros = await prisma.aplicacao.findMany({
    where: { usuarioId },
    orderBy: { aplicadaEm: 'desc' },
  })

  return registros.map(({ id, localId, aplicadaEm, doseMg }) => ({
    id,
    localId,
    aplicadaEm,
    doseMg,
  }))
}

export async function listarAplicacoesDetalhadas(
  usuarioId: string,
): Promise<AplicacaoDetalhada[]> {
  const registros = await prisma.aplicacao.findMany({
    where: { usuarioId },
    orderBy: { aplicadaEm: 'desc' },
    include: { local: true, pesagem: true },
  })

  return registros.map((registro) => ({
    id: registro.id,
    localId: registro.localId,
    aplicadaEm: registro.aplicadaEm,
    doseMg: registro.doseMg,
    localNome: registro.local.nome,
    observacao: registro.observacao,
    pesoKg: registro.pesagem?.pesoKg ?? null,
  }))
}

export async function criarAplicacao(
  usuarioId: string,
  dados: DadosAplicacao,
): Promise<void> {
  const local = await prisma.local.findFirst({
    where: { id: dados.localId, usuarioId },
    select: { id: true },
  })

  if (!local) throw new Error('Local não encontrado.')

  await prisma.aplicacao.create({
    data: {
      usuarioId,
      localId: dados.localId,
      aplicadaEm: dados.aplicadaEm,
      doseMg: dados.doseMg,
      observacao: dados.observacao,
      ...(dados.pesoKg === null
        ? {}
        : {
            pesagem: {
              create: { usuarioId, medidaEm: dados.aplicadaEm, pesoKg: dados.pesoKg },
            },
          }),
    },
  })
}

export async function atualizarAplicacao(
  usuarioId: string,
  id: string,
  dados: DadosAplicacao,
): Promise<void> {
  const atual = await prisma.aplicacao.findFirst({
    where: { id, usuarioId },
    include: { pesagem: true },
  })

  if (!atual) throw new Error('Aplicação não encontrada.')

  const local = await prisma.local.findFirst({
    where: { id: dados.localId, usuarioId },
    select: { id: true },
  })

  if (!local) throw new Error('Local não encontrado.')

  await prisma.$transaction(async (tx) => {
    await tx.aplicacao.update({
      where: { id },
      data: {
        localId: dados.localId,
        aplicadaEm: dados.aplicadaEm,
        doseMg: dados.doseMg,
        observacao: dados.observacao,
      },
    })

    if (dados.pesoKg === null && atual.pesagem) {
      await tx.pesagem.delete({ where: { id: atual.pesagem.id } })
    } else if (dados.pesoKg !== null && atual.pesagem) {
      await tx.pesagem.update({
        where: { id: atual.pesagem.id },
        data: { pesoKg: dados.pesoKg, medidaEm: dados.aplicadaEm },
      })
    } else if (dados.pesoKg !== null) {
      await tx.pesagem.create({
        data: { usuarioId, aplicacaoId: id, medidaEm: dados.aplicadaEm, pesoKg: dados.pesoKg },
      })
    }
  })
}

export async function excluirAplicacao(usuarioId: string, id: string): Promise<void> {
  await prisma.aplicacao.deleteMany({ where: { id, usuarioId } })
}

export async function listarPesagens(usuarioId: string): Promise<PesagemRegistro[]> {
  const registros = await prisma.pesagem.findMany({
    where: { usuarioId },
    orderBy: { medidaEm: 'asc' },
  })

  return registros.map(({ medidaEm, pesoKg }) => ({ medidaEm, pesoKg }))
}
```

Nota sobre `atualizarAplicacao` e `criarAplicacao`: elas usam `prisma.aplicacao.update` e `tx.pesagem.*` com `where: { id }` simples, mas só depois de confirmar a posse com um `findFirst` filtrado por `usuarioId`. O teste de escopo cobre as consultas de leitura e as de `updateMany`/`deleteMany`; a verificação de posse acima é o que protege as demais.

- [ ] **Step 6: Rodar e ver passar**

Run: `npm test`
Expected: PASS. Se o teste de escopo reclamar de alguma consulta, o `where` daquela consulta está sem `usuarioId` — corrigir a consulta, nunca o teste.

- [ ] **Step 7: Commit**

```bash
git add src/dados
git commit -m "feat: camada de dados com escopo por usuario garantido em teste"
```

---

### Task 9: Casca visual, tema claro/escuro e navegação

**Files:**
- Create: `src/app/globals.css`, `src/ui/ScriptTema.tsx`, `src/ui/SeletorTema.tsx`, `src/ui/Navegacao.tsx`, `src/app/(app)/layout.tsx`
- Modify: `src/app/layout.tsx`, `src/app/page.tsx`
- Test: `src/ui/SeletorTema.test.tsx`

**Interfaces:**
- Consumes: `exigirUsuario` de `@/auth/guarda`
- Produces:
  - `<ScriptTema />` — aplica o tema salvo antes da primeira pintura
  - `<SeletorTema />` — three-way: `claro` | `escuro` | `sistema`, guardado em `localStorage` sob a chave `aplicaweb:tema`
  - `<Navegacao papel={'ADMIN' | 'USUARIO'} />` — barra inferior no celular, lateral no computador
  - Layout `(app)` que exige sessão e envolve as telas autenticadas

- [ ] **Step 1: Escrever o teste do seletor de tema**

`src/ui/SeletorTema.test.tsx`:

```tsx
import { describe, it, expect, beforeEach } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SeletorTema } from './SeletorTema'

describe('SeletorTema', () => {
  beforeEach(() => {
    localStorage.clear()
    document.documentElement.removeAttribute('data-tema')
  })

  it('começa em Sistema quando nada foi escolhido', () => {
    render(<SeletorTema />)
    expect(screen.getByRole('radio', { name: 'Sistema' })).toBeChecked()
  })

  it('marca o tema escuro no documento e guarda a escolha', async () => {
    render(<SeletorTema />)
    await userEvent.click(screen.getByRole('radio', { name: 'Escuro' }))

    expect(document.documentElement.dataset.tema).toBe('escuro')
    expect(localStorage.getItem('aplicaweb:tema')).toBe('escuro')
  })

  it('volta a seguir o sistema removendo o atributo', async () => {
    render(<SeletorTema />)
    await userEvent.click(screen.getByRole('radio', { name: 'Claro' }))
    await userEvent.click(screen.getByRole('radio', { name: 'Sistema' }))

    expect(document.documentElement.dataset.tema).toBeUndefined()
    expect(localStorage.getItem('aplicaweb:tema')).toBe('sistema')
  })

  it('carrega a escolha anterior ao montar', () => {
    localStorage.setItem('aplicaweb:tema', 'claro')
    render(<SeletorTema />)
    expect(screen.getByRole('radio', { name: 'Claro' })).toBeChecked()
  })
})
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./SeletorTema".

- [ ] **Step 3: Implementar o seletor e o script de tema**

`src/ui/SeletorTema.tsx`:

```tsx
'use client'

import { useEffect, useState } from 'react'

export const CHAVE_TEMA = 'aplicaweb:tema'

type Tema = 'claro' | 'escuro' | 'sistema'

const OPCOES: { valor: Tema; rotulo: string }[] = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
  { valor: 'sistema', rotulo: 'Sistema' },
]

function aplicar(tema: Tema) {
  if (tema === 'sistema') {
    delete document.documentElement.dataset.tema
  } else {
    document.documentElement.dataset.tema = tema
  }
}

export function SeletorTema() {
  const [tema, setTema] = useState<Tema>('sistema')

  useEffect(() => {
    const salvo = localStorage.getItem(CHAVE_TEMA) as Tema | null
    if (salvo === 'claro' || salvo === 'escuro' || salvo === 'sistema') setTema(salvo)
  }, [])

  function escolher(novo: Tema) {
    setTema(novo)
    localStorage.setItem(CHAVE_TEMA, novo)
    aplicar(novo)
  }

  return (
    <fieldset className="seletor-tema">
      <legend>Aparência</legend>
      {OPCOES.map((opcao) => (
        <label key={opcao.valor}>
          <input
            type="radio"
            name="tema"
            value={opcao.valor}
            checked={tema === opcao.valor}
            onChange={() => escolher(opcao.valor)}
          />
          {opcao.rotulo}
        </label>
      ))}
    </fieldset>
  )
}
```

`src/ui/ScriptTema.tsx`:

```tsx
const SCRIPT = `
try {
  var t = localStorage.getItem('aplicaweb:tema');
  if (t === 'claro' || t === 'escuro') document.documentElement.dataset.tema = t;
} catch (e) {}
`

/** Roda antes da primeira pintura para o app nunca piscar branco no escuro. */
export function ScriptTema() {
  return <script dangerouslySetInnerHTML={{ __html: SCRIPT }} />
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 4 testes do seletor.

- [ ] **Step 5: Escrever os tokens visuais**

`src/app/globals.css` (substituir todo o conteúdo gerado pelo Next):

```css
:root {
  --fundo: #eef0ec;
  --fundo-elevado: #e5e8e3;
  --texto: #14262b;
  --texto-suave: #4d6168;
  --acento: #0e6b62;
  --acento-contraste: #ffffff;
  --pele: #e4cfc2;
  --alerta: #b5651d;
  --linha: #d3d8d2;

  --fonte-titulo: var(--fonte-bricolage), system-ui, sans-serif;
  --fonte-texto: var(--fonte-archivo), system-ui, sans-serif;

  --passo: 0.5rem;
  --raio: 10px;
  --largura-texto: 62ch;
}

@media (prefers-color-scheme: dark) {
  :root:not([data-tema='claro']) {
    --fundo: #101e22;
    --fundo-elevado: #17282d;
    --texto: #eef0ec;
    --texto-suave: #9db0b3;
    --acento: #4fb3a3;
    --acento-contraste: #0b171a;
    --pele: #d8c3b6;
    --alerta: #e39a4e;
    --linha: #26383d;
  }
}

:root[data-tema='escuro'] {
  --fundo: #101e22;
  --fundo-elevado: #17282d;
  --texto: #eef0ec;
  --texto-suave: #9db0b3;
  --acento: #4fb3a3;
  --acento-contraste: #0b171a;
  --pele: #d8c3b6;
  --alerta: #e39a4e;
  --linha: #26383d;
}

* {
  box-sizing: border-box;
}

body {
  margin: 0;
  background: var(--fundo);
  color: var(--texto);
  font-family: var(--fonte-texto);
  font-size: 1rem;
  line-height: 1.55;
}

h1,
h2,
h3 {
  font-family: var(--fonte-titulo);
  font-weight: 600;
  line-height: 1.15;
  letter-spacing: -0.01em;
  margin: 0;
}

h1 {
  font-size: 1.75rem;
}

p {
  max-width: var(--largura-texto);
}

a {
  color: var(--acento);
}

:focus-visible {
  outline: 2px solid var(--acento);
  outline-offset: 2px;
}

button {
  font: inherit;
  border: 1px solid transparent;
  border-radius: var(--raio);
  padding: 0.7rem 1.1rem;
  background: var(--acento);
  color: var(--acento-contraste);
  cursor: pointer;
}

button[disabled] {
  opacity: 0.6;
  cursor: progress;
}

.formulario {
  display: grid;
  gap: calc(var(--passo) * 0.75);
  max-width: 26rem;
}

.formulario label {
  color: var(--texto-suave);
}

input,
select,
textarea {
  font: inherit;
  color: inherit;
  background: var(--fundo-elevado);
  border: 1px solid var(--linha);
  border-radius: var(--raio);
  padding: 0.6rem 0.7rem;
}

.erro {
  color: var(--alerta);
}

.entrar {
  max-width: 26rem;
  margin: 0 auto;
  padding: 3rem 1.25rem;
}

.entrar__linha {
  color: var(--texto-suave);
}

.seletor-tema {
  display: flex;
  gap: 1rem;
  border: 1px solid var(--linha);
  border-radius: var(--raio);
  padding: 0.75rem 1rem;
}

.seletor-tema label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

@media (prefers-reduced-motion: reduce) {
  *,
  *::before,
  *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

- [ ] **Step 6: Ligar as fontes e o script de tema no layout raiz**

`src/app/layout.tsx`:

```tsx
import type { Metadata } from 'next'
import { Archivo, Bricolage_Grotesque } from 'next/font/google'
import { ScriptTema } from '@/ui/ScriptTema'
import './globals.css'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--fonte-bricolage',
  display: 'swap',
})

const archivo = Archivo({
  subsets: ['latin'],
  variable: '--fonte-archivo',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'AplicaWeb',
  description: 'Acompanhe suas aplicações de Mounjaro, o rodízio dos locais e seu progresso.',
}

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${bricolage.variable} ${archivo.variable}`}>
      <head>
        <ScriptTema />
      </head>
      <body>{children}</body>
    </html>
  )
}
```

- [ ] **Step 7: Implementar a navegação e o layout autenticado**

`src/ui/Navegacao.tsx`:

```tsx
'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITENS = [
  { href: '/inicio', rotulo: 'Início' },
  { href: '/registrar', rotulo: 'Registrar' },
  { href: '/historico', rotulo: 'Histórico' },
  { href: '/progresso', rotulo: 'Progresso' },
  { href: '/ajustes', rotulo: 'Ajustes' },
]

export function Navegacao({ papel }: { papel: 'ADMIN' | 'USUARIO' }) {
  const atual = usePathname()
  const itens = papel === 'ADMIN' ? [...ITENS, { href: '/admin', rotulo: 'Contas' }] : ITENS

  return (
    <nav className="navegacao" aria-label="Seções do app">
      {itens.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="navegacao__item"
          aria-current={atual.startsWith(item.href) ? 'page' : undefined}
        >
          {item.rotulo}
        </Link>
      ))}
    </nav>
  )
}
```

`src/app/(app)/layout.tsx`:

```tsx
import { exigirUsuario } from '@/auth/guarda'
import { Navegacao } from '@/ui/Navegacao'

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const usuario = await exigirUsuario()

  return (
    <div className="casca">
      <Navegacao papel={usuario.papel} />
      <main className="conteudo">{children}</main>
    </div>
  )
}
```

Acrescentar ao final de `globals.css`:

```css
.casca {
  min-height: 100dvh;
  display: grid;
  grid-template-rows: 1fr auto;
}

.conteudo {
  padding: 1.25rem 1.25rem 1.5rem;
  max-width: 68rem;
  margin: 0 auto;
  width: 100%;
}

.navegacao {
  order: 2;
  display: flex;
  justify-content: space-around;
  gap: 0.25rem;
  padding: 0.5rem 0.5rem calc(0.5rem + env(safe-area-inset-bottom));
  background: var(--fundo-elevado);
  border-top: 1px solid var(--linha);
}

.navegacao__item {
  color: var(--texto-suave);
  text-decoration: none;
  padding: 0.5rem 0.6rem;
  border-radius: var(--raio);
  font-size: 0.9rem;
}

.navegacao__item[aria-current='page'] {
  color: var(--acento);
  background: var(--fundo);
}

@media (min-width: 60rem) {
  .casca {
    grid-template-rows: none;
    grid-template-columns: 14rem 1fr;
  }

  .navegacao {
    order: 0;
    flex-direction: column;
    justify-content: flex-start;
    border-top: none;
    border-right: 1px solid var(--linha);
    padding: 1.5rem 1rem;
  }

  .conteudo {
    padding: 2rem;
  }
}
```

- [ ] **Step 8: Redirecionar a raiz**

`src/app/page.tsx`:

```tsx
import { redirect } from 'next/navigation'

export default function Raiz() {
  redirect('/inicio')
}
```

- [ ] **Step 9: Verificar manualmente**

Run: `npm run dev`
Expected: abrir `/` sem sessão leva ao login. Depois de entrar, a navegação aparece embaixo no celular (largura estreita nas ferramentas do navegador) e à esquerda a partir de 960px. Alternar o tema em `/ajustes` (ainda inexistente — testar montando `SeletorTema` em qualquer página temporária) troca as cores e sobrevive ao recarregar, sem piscar branco.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: casca visual com tokens, tema claro/escuro e navegacao responsiva"
```

---

### Task 10: Formatação em português e o trilho do ciclo

**Files:**
- Create: `src/ui/formato.ts`, `src/ui/TrilhoCiclo.tsx`
- Test: `src/ui/formato.test.ts`, `src/ui/TrilhoCiclo.test.tsx`

**Interfaces:**
- Consumes: `FUSO` de `@/dominio/datas`
- Produces:
  - `formatarData(data: Date): string` — "6 de setembro"
  - `formatarDataCompleta(data: Date): string` — "domingo, 6 de setembro de 2026"
  - `formatarNumero(valor: number, casas?: number): string` — vírgula decimal
  - `formatarDose(doseMg: number): string` — "12,5 mg"
  - `formatarKg(valor: number): string` — "1,8 kg"
  - `formatarContagem(diasRestantes: number): string` — "faltam 2 dias", "é hoje", "atrasada em 3 dias"
  - `<TrilhoCiclo ultimaEm proximaEm diasRestantes progresso atrasada />`

- [ ] **Step 1: Escrever os testes de formatação**

`src/ui/formato.test.ts`:

```ts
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
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./formato".

- [ ] **Step 3: Implementar `formato.ts`**

```ts
import { FUSO } from '@/dominio/datas'

const DATA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  day: 'numeric',
  month: 'long',
})

const DATA_COMPLETA = new Intl.DateTimeFormat('pt-BR', {
  timeZone: FUSO,
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

export function formatarData(data: Date): string {
  return DATA.format(data)
}

export function formatarDataCompleta(data: Date): string {
  return DATA_COMPLETA.format(data)
}

export function formatarNumero(valor: number, casas = 1): string {
  return new Intl.NumberFormat('pt-BR', { maximumFractionDigits: casas }).format(valor)
}

export function formatarDose(doseMg: number): string {
  return `${formatarNumero(doseMg)} mg`
}

export function formatarKg(valor: number): string {
  return `${formatarNumero(valor)} kg`
}

export function formatarContagem(diasRestantes: number): string {
  if (diasRestantes === 0) return 'é hoje'

  if (diasRestantes < 0) {
    const atraso = Math.abs(diasRestantes)
    return `atrasada em ${atraso} ${atraso === 1 ? 'dia' : 'dias'}`
  }

  return diasRestantes === 1 ? 'falta 1 dia' : `faltam ${diasRestantes} dias`
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 10 testes de formatação.

- [ ] **Step 5: Escrever o teste do trilho**

`src/ui/TrilhoCiclo.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { TrilhoCiclo } from './TrilhoCiclo'

const ultima = new Date('2026-08-30T09:00:00-03:00')
const proxima = new Date('2026-09-06T09:00:00-03:00')

describe('TrilhoCiclo', () => {
  it('mostra as duas pontas e a contagem', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={2}
        progresso={5 / 7}
        atrasada={false}
      />,
    )

    expect(screen.getByText('30 de agosto')).toBeInTheDocument()
    expect(screen.getByText('6 de setembro')).toBeInTheDocument()
    expect(screen.getByText('faltam 2 dias')).toBeInTheDocument()
  })

  it('posiciona o marcador de hoje conforme o progresso', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={2}
        progresso={0.5}
        atrasada={false}
      />,
    )

    expect(screen.getByTestId('marcador-hoje')).toHaveAttribute('cx', '50')
  })

  it('marca o atraso para leitores de tela e no estilo', () => {
    render(
      <TrilhoCiclo
        ultimaEm={ultima}
        proximaEm={proxima}
        diasRestantes={-3}
        progresso={1}
        atrasada
      />,
    )

    expect(screen.getByText('atrasada em 3 dias')).toBeInTheDocument()
    expect(screen.getByTestId('trilho')).toHaveAttribute('data-atrasada', 'true')
  })

  it('convida a registrar a primeira aplicação quando não há histórico', () => {
    render(
      <TrilhoCiclo
        ultimaEm={null}
        proximaEm={null}
        diasRestantes={null}
        progresso={0}
        atrasada={false}
      />,
    )

    expect(
      screen.getByText('Registre sua primeira aplicação para o ciclo começar.'),
    ).toBeInTheDocument()
  })
})
```

- [ ] **Step 6: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./TrilhoCiclo".

- [ ] **Step 7: Implementar `TrilhoCiclo.tsx`**

```tsx
import { formatarContagem, formatarData } from './formato'

type Props = {
  ultimaEm: Date | null
  proximaEm: Date | null
  diasRestantes: number | null
  progresso: number
  atrasada: boolean
}

export function TrilhoCiclo({
  ultimaEm,
  proximaEm,
  diasRestantes,
  progresso,
  atrasada,
}: Props) {
  if (!ultimaEm || !proximaEm || diasRestantes === null) {
    return (
      <section className="trilho trilho--vazio">
        <p>Registre sua primeira aplicação para o ciclo começar.</p>
      </section>
    )
  }

  const posicao = Math.round(progresso * 100)

  return (
    <section className="trilho" data-atrasada={atrasada} data-testid="trilho">
      <svg viewBox="0 0 100 12" className="trilho__desenho" aria-hidden="true">
        <line x1="2" y1="6" x2="98" y2="6" className="trilho__linha" />
        <line x1="2" y1="6" x2={posicao} y2="6" className="trilho__percorrido" />
        <circle cx="2" cy="6" r="3" className="trilho__ponta" />
        <circle cx="98" cy="6" r="3" className="trilho__ponta trilho__ponta--fim" />
        <circle cx={posicao} cy="6" r="4" className="trilho__hoje" data-testid="marcador-hoje" />
      </svg>

      <div className="trilho__pontas">
        <span>{formatarData(ultimaEm)}</span>
        <span>{formatarData(proximaEm)}</span>
      </div>

      <p className="trilho__contagem">{formatarContagem(diasRestantes)}</p>
    </section>
  )
}
```

Acrescentar ao final de `globals.css`:

```css
.trilho {
  margin: 0 auto 2rem;
  max-width: 32rem;
  text-align: center;
}

.trilho__desenho {
  width: 100%;
  height: 2.5rem;
  overflow: visible;
}

.trilho__linha {
  stroke: var(--linha);
  stroke-width: 1.5;
  stroke-linecap: round;
}

.trilho__percorrido {
  stroke: var(--acento);
  stroke-width: 1.5;
  stroke-linecap: round;
}

.trilho__ponta {
  fill: var(--acento);
}

.trilho__ponta--fim {
  fill: var(--fundo);
  stroke: var(--acento);
  stroke-width: 1.5;
}

.trilho__hoje {
  fill: var(--fundo);
  stroke: var(--texto);
  stroke-width: 2;
}

.trilho[data-atrasada='true'] .trilho__percorrido,
.trilho[data-atrasada='true'] .trilho__ponta {
  stroke: var(--alerta);
  fill: var(--alerta);
}

.trilho__pontas {
  display: flex;
  justify-content: space-between;
  color: var(--texto-suave);
  font-size: 0.9rem;
}

.trilho__contagem {
  font-family: var(--fonte-titulo);
  font-size: 1.6rem;
  margin: 0.35rem auto 0;
}

.trilho[data-atrasada='true'] .trilho__contagem {
  color: var(--alerta);
}

.trilho--vazio {
  color: var(--texto-suave);
}
```

- [ ] **Step 8: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 4 testes do trilho.

- [ ] **Step 9: Commit**

```bash
git add src/ui src/app/globals.css
git commit -m "feat: formatacao em portugues e trilho do ciclo"
```

---

### Task 11: Mapa do corpo

**Files:**
- Create: `src/ui/MapaCorpo.tsx`
- Test: `src/ui/MapaCorpo.test.tsx`

**Interfaces:**
- Consumes: `EstadoLocal` de `@/dominio/rodizio`; `Zona` de `@/dominio/tipos`
- Produces: `<MapaCorpo estados selecionadoId onSelecionar descansoMinimoDias />` — quando `onSelecionar` é passado, cada zona vira um botão; sem ele, o mapa é só leitura

- [ ] **Step 1: Escrever o teste**

`src/ui/MapaCorpo.test.tsx`:

```tsx
import { describe, it, expect, vi } from 'vitest'
import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MapaCorpo } from './MapaCorpo'
import type { EstadoLocal } from '@/dominio/rodizio'

const estados: EstadoLocal[] = [
  {
    local: { id: 'a', nome: 'Abdômen esquerdo', zona: 'ABDOMEN_ESQ', ordem: 1 },
    ultimaAplicacaoEm: new Date('2026-09-05T09:00:00-03:00'),
    diasDescanso: 1,
    elegivel: false,
  },
  {
    local: { id: 'b', nome: 'Coxa direita', zona: 'COXA_DIR', ordem: 2 },
    ultimaAplicacaoEm: new Date('2026-07-01T09:00:00-03:00'),
    diasDescanso: 67,
    elegivel: true,
  },
  {
    local: { id: 'c', nome: 'Braço esquerdo', zona: 'BRACO_ESQ', ordem: 3 },
    ultimaAplicacaoEm: null,
    diasDescanso: null,
    elegivel: true,
  },
]

describe('MapaCorpo', () => {
  it('descreve cada local com seu descanso', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)

    expect(screen.getByLabelText('Abdômen esquerdo, descansando há 1 dia')).toBeInTheDocument()
    expect(screen.getByLabelText('Coxa direita, descansando há 67 dias')).toBeInTheDocument()
    expect(screen.getByLabelText('Braço esquerdo, nunca usado')).toBeInTheDocument()
  })

  it('marca em alerta quem não completou o descanso mínimo', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)

    expect(screen.getByTestId('zona-a')).toHaveAttribute('data-elegivel', 'false')
    expect(screen.getByTestId('zona-b')).toHaveAttribute('data-elegivel', 'true')
  })

  it('preenche a zona conforme a fração de descanso cumprida', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)

    // 1 de 28 dias
    expect(screen.getByTestId('zona-a')).toHaveAttribute('data-preenchimento', '0.04')
    // além do mínimo, cheio
    expect(screen.getByTestId('zona-b')).toHaveAttribute('data-preenchimento', '1')
    expect(screen.getByTestId('zona-c')).toHaveAttribute('data-preenchimento', '1')
  })

  it('é só leitura sem onSelecionar', () => {
    render(<MapaCorpo estados={estados} descansoMinimoDias={28} />)
    expect(screen.queryAllByRole('button')).toHaveLength(0)
  })

  it('vira seleção quando onSelecionar é passado', async () => {
    const aoSelecionar = vi.fn()
    render(
      <MapaCorpo
        estados={estados}
        descansoMinimoDias={28}
        selecionadoId="b"
        onSelecionar={aoSelecionar}
      />,
    )

    expect(screen.getByTestId('zona-b')).toHaveAttribute('aria-pressed', 'true')
    await userEvent.click(screen.getByLabelText('Coxa direita, descansando há 67 dias'))
    expect(aoSelecionar).toHaveBeenCalledWith('b')
  })
})
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./MapaCorpo".

- [ ] **Step 3: Implementar `MapaCorpo.tsx`**

```tsx
'use client'

import type { EstadoLocal } from '@/dominio/rodizio'
import type { Zona } from '@/dominio/tipos'

/** Posições no desenho, em coordenadas do viewBox 0 0 120 200. */
const POSICAO: Record<Zona, { x: number; y: number }> = {
  BRACO_DIR: { x: 27, y: 66 },
  BRACO_ESQ: { x: 93, y: 66 },
  ABDOMEN_DIR: { x: 49, y: 94 },
  ABDOMEN_ESQ: { x: 71, y: 94 },
  COXA_DIR: { x: 49, y: 142 },
  COXA_ESQ: { x: 71, y: 142 },
}

type Props = {
  estados: EstadoLocal[]
  descansoMinimoDias: number
  selecionadoId?: string
  onSelecionar?: (localId: string) => void
}

export function MapaCorpo({
  estados,
  descansoMinimoDias,
  selecionadoId,
  onSelecionar,
}: Props) {
  return (
    <div className="mapa">
      <svg viewBox="0 0 120 200" className="mapa__desenho" role="group" aria-label="Locais de aplicação">
        <g className="mapa__silhueta" aria-hidden="true">
          <circle cx="60" cy="20" r="12" />
          <rect x="42" y="36" width="36" height="62" rx="14" />
          <rect x="20" y="42" width="14" height="52" rx="7" />
          <rect x="86" y="42" width="14" height="52" rx="7" />
          <rect x="43" y="100" width="16" height="76" rx="8" />
          <rect x="61" y="100" width="16" height="76" rx="8" />
        </g>

        {estados.map((estado) => (
          <Zona
            key={estado.local.id}
            estado={estado}
            descansoMinimoDias={descansoMinimoDias}
            selecionado={selecionadoId === estado.local.id}
            onSelecionar={onSelecionar}
          />
        ))}
      </svg>
    </div>
  )
}

function Zona({
  estado,
  descansoMinimoDias,
  selecionado,
  onSelecionar,
}: {
  estado: EstadoLocal
  descansoMinimoDias: number
  selecionado: boolean
  onSelecionar?: (localId: string) => void
}) {
  const { x, y } = POSICAO[estado.local.zona]
  const preenchimento = calcularPreenchimento(estado.diasDescanso, descansoMinimoDias)

  const comuns = {
    'data-testid': `zona-${estado.local.id}`,
    'data-elegivel': String(estado.elegivel),
    'data-preenchimento': String(preenchimento),
    'aria-label': descrever(estado),
    className: 'mapa__zona',
  }

  const desenho = (
    <>
      <circle cx={x} cy={y} r="9" className="mapa__anel" />
      <circle cx={x} cy={y} r={9 * Math.sqrt(preenchimento)} className="mapa__nivel" />
    </>
  )

  if (!onSelecionar) {
    return (
      <g {...comuns} role="img">
        {desenho}
      </g>
    )
  }

  return (
    <g
      {...comuns}
      role="button"
      tabIndex={0}
      aria-pressed={selecionado}
      data-selecionado={selecionado}
      onClick={() => onSelecionar(estado.local.id)}
      onKeyDown={(evento) => {
        if (evento.key === 'Enter' || evento.key === ' ') {
          evento.preventDefault()
          onSelecionar(estado.local.id)
        }
      }}
    >
      {desenho}
    </g>
  )
}

function calcularPreenchimento(
  diasDescanso: number | null,
  descansoMinimoDias: number,
): number {
  if (diasDescanso === null) return 1
  return Math.round(Math.min(1, diasDescanso / descansoMinimoDias) * 100) / 100
}

function descrever(estado: EstadoLocal): string {
  if (estado.diasDescanso === null) return `${estado.local.nome}, nunca usado`
  const dias = estado.diasDescanso
  return `${estado.local.nome}, descansando há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}
```

Acrescentar ao final de `globals.css`:

```css
.mapa {
  display: flex;
  justify-content: center;
}

.mapa__desenho {
  width: 100%;
  max-width: 15rem;
  height: auto;
}

.mapa__silhueta {
  fill: var(--fundo-elevado);
  stroke: var(--linha);
  stroke-width: 1;
}

.mapa__anel {
  fill: none;
  stroke: var(--linha);
  stroke-width: 1.5;
}

.mapa__nivel {
  fill: var(--pele);
}

.mapa__zona[data-elegivel='true'] .mapa__nivel {
  fill: var(--acento);
}

.mapa__zona[data-elegivel='false'] .mapa__anel {
  stroke: var(--alerta);
}

.mapa__zona[role='button'] {
  cursor: pointer;
}

.mapa__zona[data-selecionado='true'] .mapa__anel {
  stroke: var(--texto);
  stroke-width: 3;
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 5 testes do mapa.

- [ ] **Step 5: Commit**

```bash
git add src/ui/MapaCorpo.tsx src/ui/MapaCorpo.test.tsx src/app/globals.css
git commit -m "feat: mapa do corpo com preenchimento por tempo de descanso"
```

---

### Task 12: Tela Início

**Files:**
- Create: `src/app/(app)/inicio/page.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `exigirUsuario`; `lerConfiguracao`; `listarLocais`; `listarAplicacoes`, `listarAplicacoesDetalhadas`; `estadoCiclo`; `estadoLocais`, `proximoLocal`; `<TrilhoCiclo />`, `<MapaCorpo />`; `formatarData`, `formatarDose`
- Produces: rota `/inicio`

- [ ] **Step 1: Escrever a página**

`src/app/(app)/inicio/page.tsx`:

```tsx
import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { estadoCiclo } from '@/dominio/ciclo'
import { estadoLocais, proximoLocal } from '@/dominio/rodizio'
import { TrilhoCiclo } from '@/ui/TrilhoCiclo'
import { MapaCorpo } from '@/ui/MapaCorpo'
import { formatarData, formatarDose } from '@/ui/formato'

export default async function Inicio() {
  const usuario = await exigirUsuario()
  const [config, locais, aplicacoes] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id),
    listarAplicacoesDetalhadas(usuario.id),
  ])

  const agora = new Date()
  const ciclo = estadoCiclo(aplicacoes, config.frequenciaDias, agora)

  // O rodízio é avaliado na data da próxima dose: um local que hoje tem 25 dias
  // já estará liberado quando a dose chegar.
  const referencia = ciclo.proxima ?? agora
  const estados = estadoLocais(locais, aplicacoes, referencia, config.descansoMinimoDias)
  const sugestao = proximoLocal(estados)
  const detalheSugerido = estados.find((e) => e.local.id === sugestao?.local.id)
  const ultima = aplicacoes[0] ?? null

  return (
    <>
      <h1 className="inicio__saudacao">Olá, {usuario.nome.split(' ')[0]}</h1>

      <TrilhoCiclo
        ultimaEm={ciclo.ultima?.aplicadaEm ?? null}
        proximaEm={ciclo.proxima}
        diasRestantes={ciclo.diasRestantes}
        progresso={ciclo.progresso}
        atrasada={ciclo.atrasada}
      />

      {locais.length === 0 ? (
        <p className="vazio">
          Cadastre seus locais de aplicação em <Link href="/ajustes">Ajustes</Link> para o
          rodízio começar.
        </p>
      ) : (
        <>
          <MapaCorpo estados={estados} descansoMinimoDias={config.descansoMinimoDias} />

          {sugestao && detalheSugerido && (
            <p className="sugestao" data-alerta={sugestao.emAlerta}>
              Próximo local: <strong>{sugestao.local.nome}</strong>
              {detalheSugerido.diasDescanso === null
                ? ', ainda não usado'
                : `, parado há ${detalheSugerido.diasDescanso} dias`}
              {sugestao.emAlerta && '. Nenhum local completou o descanso mínimo.'}
            </p>
          )}
        </>
      )}

      <Link href="/registrar" className="botao-principal">
        Registrar aplicação
      </Link>

      {ultima && (
        <p className="ultima">
          Última: {formatarDose(ultima.doseMg)} no {ultima.localNome} em{' '}
          {formatarData(ultima.aplicadaEm)}.{' '}
          <Link href={`/historico/${ultima.id}`}>Editar</Link>
        </p>
      )}
    </>
  )
}
```

- [ ] **Step 2: Estilizar**

Acrescentar ao final de `globals.css`:

```css
.inicio__saudacao {
  margin-bottom: 1.5rem;
}

.sugestao {
  text-align: center;
  max-width: 32rem;
  margin: 1rem auto 1.5rem;
}

.sugestao[data-alerta='true'] {
  color: var(--alerta);
}

.botao-principal {
  display: block;
  text-align: center;
  text-decoration: none;
  background: var(--acento);
  color: var(--acento-contraste);
  border-radius: var(--raio);
  padding: 0.9rem 1.25rem;
  max-width: 32rem;
  margin: 0 auto;
  font-size: 1.05rem;
}

.ultima,
.vazio {
  text-align: center;
  color: var(--texto-suave);
  max-width: 32rem;
  margin: 1rem auto 0;
}
```

- [ ] **Step 3: Verificar manualmente**

Run: `npm run dev`, abrir `/inicio`.
Expected: sem aplicações, o trilho convida a registrar a primeira e o mapa mostra os cinco locais do seed cheios (nunca usados). A sugestão aponta o primeiro local por ordem. A saudação usa seu primeiro nome.

- [ ] **Step 4: Commit**

```bash
git add -A
git commit -m "feat: tela inicial com trilho, mapa e proximo local"
```

---

### Task 13: Registrar aplicação

**Files:**
- Create: `src/ui/FormularioAplicacao.tsx`, `src/app/(app)/registrar/page.tsx`, `src/app/(app)/registrar/acoes.ts`
- Modify: `src/dominio/datas.ts`, `src/dominio/datas.test.ts`, `src/app/globals.css`
- Test: (as novas funções de `datas.ts`)

**Interfaces:**
- Consumes: `estadoLocais`, `proximoLocal`; `criarAplicacao`; `<MapaCorpo />`
- Produces:
  - `deTextoLocal(texto: string): Date` — converte "2026-09-06T14:30" de Brasília para o instante em UTC
  - `paraTextoLocal(data: Date): string` — o caminho inverso, para preencher `datetime-local`
  - `<FormularioAplicacao />` — reutilizado em registrar, editar e lançar histórico
  - `salvarAplicacao(estado, dados): Promise<EstadoFormulario>`

- [ ] **Step 1: Escrever os testes de conversão de data**

Acrescentar a `src/dominio/datas.test.ts`:

```ts
import { deTextoLocal, paraTextoLocal } from './datas'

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
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — `deTextoLocal is not a function`.

- [ ] **Step 3: Implementar as conversões**

Acrescentar a `src/dominio/datas.ts`:

```ts
import { format } from 'date-fns'
import { fromZonedTime } from 'date-fns-tz'

/** Texto de um campo datetime-local, lido como horário de Brasília. */
export function deTextoLocal(texto: string): Date {
  return fromZonedTime(texto, FUSO)
}

/** Instante convertido no texto que um campo datetime-local espera. */
export function paraTextoLocal(data: Date): string {
  return format(toZonedTime(data, FUSO), "yyyy-MM-dd'T'HH:mm")
}
```

O import de `toZonedTime` já existe no topo do arquivo; acrescentar `fromZonedTime` a ele e importar `format` de `date-fns`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 5 testes novos de data.

- [ ] **Step 5: Implementar o formulário compartilhado**

`src/ui/FormularioAplicacao.tsx`:

```tsx
'use client'

import { useActionState, useState } from 'react'
import type { EstadoLocal } from '@/dominio/rodizio'
import { MapaCorpo } from './MapaCorpo'
import { formatarNumero } from './formato'

export const DOSES_PADRAO = [2.5, 5, 7.5, 10, 12.5, 15]

export type EstadoFormulario = { erro?: string }

export type ValoresIniciais = {
  aplicadaEm: string
  doseMg: number | null
  localId: string | null
  observacao: string
  pesoKg: number | null
}

type Props = {
  estados: EstadoLocal[]
  descansoMinimoDias: number
  iniciais: ValoresIniciais
  acao: (estado: EstadoFormulario, dados: FormData) => Promise<EstadoFormulario>
  rotuloEnvio: string
  camposOcultos?: Record<string, string>
}

export function FormularioAplicacao({
  estados,
  descansoMinimoDias,
  iniciais,
  acao,
  rotuloEnvio,
  camposOcultos = {},
}: Props) {
  const [estado, enviar, enviando] = useActionState(acao, {} as EstadoFormulario)
  const [localId, setLocalId] = useState(iniciais.localId ?? '')
  const [doseMg, setDoseMg] = useState(iniciais.doseMg ?? '')

  const escolhido = estados.find((e) => e.local.id === localId)
  const emAlerta = escolhido !== undefined && !escolhido.elegivel

  return (
    <form action={enviar} className="formulario formulario--aplicacao">
      {Object.entries(camposOcultos).map(([nome, valor]) => (
        <input key={nome} type="hidden" name={nome} value={valor} />
      ))}

      <label htmlFor="aplicadaEm">Data e hora</label>
      <input
        id="aplicadaEm"
        name="aplicadaEm"
        type="datetime-local"
        defaultValue={iniciais.aplicadaEm}
        required
      />

      <fieldset className="doses">
        <legend>Dose</legend>
        {DOSES_PADRAO.map((dose) => (
          <label key={dose}>
            <input
              type="radio"
              name="doseAtalho"
              value={dose}
              checked={Number(doseMg) === dose}
              onChange={() => setDoseMg(dose)}
            />
            {formatarNumero(dose)} mg
          </label>
        ))}
      </fieldset>

      <label htmlFor="doseMg">Dose em mg</label>
      <input
        id="doseMg"
        name="doseMg"
        type="number"
        step="0.5"
        min="0.5"
        value={doseMg}
        onChange={(evento) => setDoseMg(evento.target.value)}
        required
      />

      <fieldset className="locais">
        <legend>Local</legend>
        <MapaCorpo
          estados={estados}
          descansoMinimoDias={descansoMinimoDias}
          selecionadoId={localId}
          onSelecionar={setLocalId}
        />
        <input type="hidden" name="localId" value={localId} />

        <ul className="locais__lista">
          {estados.map((item) => (
            <li key={item.local.id}>
              <label>
                <input
                  type="radio"
                  name="localEscolha"
                  value={item.local.id}
                  checked={localId === item.local.id}
                  onChange={() => setLocalId(item.local.id)}
                />
                {item.local.nome}
                <span className="locais__descanso" data-elegivel={item.elegivel}>
                  {item.diasDescanso === null
                    ? 'nunca usado'
                    : `${item.diasDescanso} dias de descanso`}
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      {emAlerta && (
        <p className="aviso" role="status">
          {escolhido.local.nome} ainda não completou {descansoMinimoDias} dias de descanso.
          Você pode registrar mesmo assim.
        </p>
      )}

      <label htmlFor="pesoKg">Peso de hoje em kg (opcional)</label>
      <input
        id="pesoKg"
        name="pesoKg"
        type="number"
        step="0.1"
        min="20"
        defaultValue={iniciais.pesoKg ?? ''}
      />

      <label htmlFor="observacao">Observação (opcional)</label>
      <textarea id="observacao" name="observacao" rows={2} defaultValue={iniciais.observacao} />

      {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}

      <button type="submit" disabled={enviando || localId === ''}>
        {enviando ? 'Salvando…' : rotuloEnvio}
      </button>
    </form>
  )
}
```

- [ ] **Step 6: Implementar a ação de salvar**

`src/app/(app)/registrar/acoes.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { criarAplicacao } from '@/dados/aplicacoes'
import { deTextoLocal } from '@/dominio/datas'
import type { EstadoFormulario } from '@/ui/FormularioAplicacao'

export const esquemaAplicacao = z.object({
  aplicadaEm: z.string().min(1, 'Informe a data e a hora.'),
  doseMg: z.coerce.number().positive('Informe uma dose maior que zero.'),
  localId: z.string().min(1, 'Escolha um local de aplicação.'),
  observacao: z.string().trim().max(280, 'A observação ficou longa demais.'),
  pesoKg: z
    .union([z.literal(''), z.coerce.number().positive('O peso precisa ser maior que zero.')])
    .transform((valor) => (valor === '' ? null : valor)),
})

export async function salvarAplicacao(
  _anterior: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const usuario = await exigirUsuario()

  const analise = esquemaAplicacao.safeParse({
    aplicadaEm: dados.get('aplicadaEm'),
    doseMg: dados.get('doseMg'),
    localId: dados.get('localId'),
    observacao: dados.get('observacao') ?? '',
    pesoKg: dados.get('pesoKg') ?? '',
  })

  if (!analise.success) {
    return { erro: analise.error.issues[0].message }
  }

  const aplicadaEm = deTextoLocal(analise.data.aplicadaEm)

  if (aplicadaEm.getTime() > Date.now() + 60_000) {
    return { erro: 'Escolha uma data que não seja no futuro.' }
  }

  await criarAplicacao(usuario.id, {
    localId: analise.data.localId,
    aplicadaEm,
    doseMg: analise.data.doseMg,
    observacao: analise.data.observacao || null,
    pesoKg: analise.data.pesoKg,
  })

  revalidatePath('/inicio')
  revalidatePath('/historico')
  revalidatePath('/progresso')
  redirect('/inicio?salvo=1')
}
```

- [ ] **Step 7: Implementar a página**

`src/app/(app)/registrar/page.tsx`:

```tsx
import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { estadoLocais, proximoLocal } from '@/dominio/rodizio'
import { paraTextoLocal } from '@/dominio/datas'
import { FormularioAplicacao } from '@/ui/FormularioAplicacao'
import { salvarAplicacao } from './acoes'

export default async function Registrar() {
  const usuario = await exigirUsuario()
  const [config, locais, aplicacoes, detalhadas] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id),
    listarAplicacoes(usuario.id),
    listarAplicacoesDetalhadas(usuario.id),
  ])

  if (locais.length === 0) {
    return (
      <>
        <h1>Registrar aplicação</h1>
        <p className="vazio">
          Cadastre seus locais em <Link href="/ajustes">Ajustes</Link> antes de registrar.
        </p>
      </>
    )
  }

  const agora = new Date()
  const estados = estadoLocais(locais, aplicacoes, agora, config.descansoMinimoDias)
  const sugestao = proximoLocal(estados)

  return (
    <>
      <h1>Registrar aplicação</h1>
      <FormularioAplicacao
        estados={estados}
        descansoMinimoDias={config.descansoMinimoDias}
        iniciais={{
          aplicadaEm: paraTextoLocal(agora),
          doseMg: detalhadas[0]?.doseMg ?? null,
          localId: sugestao?.local.id ?? null,
          observacao: '',
          pesoKg: null,
        }}
        acao={salvarAplicacao}
        rotuloEnvio="Registrar aplicação"
      />
    </>
  )
}
```

- [ ] **Step 8: Estilizar**

Acrescentar ao final de `globals.css`:

```css
.formulario--aplicacao {
  max-width: 32rem;
}

.doses,
.locais {
  border: 1px solid var(--linha);
  border-radius: var(--raio);
  padding: 0.75rem 1rem 1rem;
}

.doses {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem;
}

.doses label,
.locais__lista label {
  display: flex;
  align-items: center;
  gap: 0.35rem;
}

.locais__lista {
  list-style: none;
  margin: 1rem 0 0;
  padding: 0;
  display: grid;
  gap: 0.5rem;
}

.locais__descanso {
  color: var(--texto-suave);
  font-size: 0.9rem;
  margin-left: auto;
}

.locais__descanso[data-elegivel='false'] {
  color: var(--alerta);
}

.aviso {
  color: var(--alerta);
  border-left: 3px solid var(--alerta);
  padding-left: 0.75rem;
}
```

- [ ] **Step 9: Verificar manualmente**

Run: `npm run dev`, abrir `/registrar`.
Expected: data e hora já preenchidas com agora; o local sugerido vem marcado no mapa e na lista; escolher um local recém-usado mostra o aviso em âmbar e ainda deixa salvar; salvar volta para `/inicio` com o trilho reiniciado e o local escolhido esvaziado no mapa. Uma data no futuro é recusada com "Escolha uma data que não seja no futuro."

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: registro de aplicacao com sugestao de local e aviso de descanso"
```

---

### Task 14: Histórico, edição e exclusão

**Files:**
- Create: `src/app/(app)/historico/page.tsx`, `src/app/(app)/historico/[id]/page.tsx`, `src/app/(app)/historico/[id]/acoes.ts`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `listarAplicacoesDetalhadas`, `atualizarAplicacao`, `excluirAplicacao`; `esquemaAplicacao` de `@/app/(app)/registrar/acoes`; `<FormularioAplicacao />`
- Produces:
  - rota `/historico` — lista
  - rota `/historico/[id]` — edição
  - `atualizarAplicacaoAcao(estado, dados): Promise<EstadoFormulario>`
  - `excluirAplicacaoAcao(dados: FormData): Promise<void>`

- [ ] **Step 1: Implementar a lista**

`src/app/(app)/historico/page.tsx`:

```tsx
import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { formatarData, formatarDose, formatarKg } from '@/ui/formato'

export default async function Historico() {
  const usuario = await exigirUsuario()
  const aplicacoes = await listarAplicacoesDetalhadas(usuario.id)

  return (
    <>
      <div className="cabecalho">
        <h1>Histórico</h1>
        <Link href="/historico/lancar" className="botao-secundario">
          Lançar histórico
        </Link>
      </div>

      {aplicacoes.length === 0 ? (
        <p className="vazio">
          Nenhuma aplicação registrada ainda.{' '}
          <Link href="/registrar">Registre a primeira</Link> ou{' '}
          <Link href="/historico/lancar">lance as anteriores</Link>.
        </p>
      ) : (
        <ul className="historico">
          {aplicacoes.map((aplicacao) => (
            <li key={aplicacao.id} className="historico__item">
              <Link href={`/historico/${aplicacao.id}`}>
                <span className="historico__data">{formatarData(aplicacao.aplicadaEm)}</span>
                <span className="historico__detalhe">
                  {formatarDose(aplicacao.doseMg)} no {aplicacao.localNome}
                  {aplicacao.pesoKg !== null && ` · ${formatarKg(aplicacao.pesoKg)}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
```

- [ ] **Step 2: Implementar as ações de editar e excluir**

`src/app/(app)/historico/[id]/acoes.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { atualizarAplicacao, excluirAplicacao } from '@/dados/aplicacoes'
import { deTextoLocal } from '@/dominio/datas'
import { esquemaAplicacao } from '@/app/(app)/registrar/acoes'
import type { EstadoFormulario } from '@/ui/FormularioAplicacao'

function revalidarTudo() {
  revalidatePath('/inicio')
  revalidatePath('/historico')
  revalidatePath('/progresso')
}

export async function atualizarAplicacaoAcao(
  _anterior: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const usuario = await exigirUsuario()

  const id = z.string().min(1).safeParse(dados.get('id'))
  if (!id.success) return { erro: 'Aplicação não encontrada.' }

  const analise = esquemaAplicacao.safeParse({
    aplicadaEm: dados.get('aplicadaEm'),
    doseMg: dados.get('doseMg'),
    localId: dados.get('localId'),
    observacao: dados.get('observacao') ?? '',
    pesoKg: dados.get('pesoKg') ?? '',
  })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  const aplicadaEm = deTextoLocal(analise.data.aplicadaEm)
  if (aplicadaEm.getTime() > Date.now() + 60_000) {
    return { erro: 'Escolha uma data que não seja no futuro.' }
  }

  try {
    await atualizarAplicacao(usuario.id, id.data, {
      localId: analise.data.localId,
      aplicadaEm,
      doseMg: analise.data.doseMg,
      observacao: analise.data.observacao || null,
      pesoKg: analise.data.pesoKg,
    })
  } catch {
    return { erro: 'Aplicação não encontrada.' }
  }

  revalidarTudo()
  redirect('/historico')
}

export async function excluirAplicacaoAcao(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario()
  const id = z.string().min(1).safeParse(dados.get('id'))
  if (!id.success) redirect('/historico')

  await excluirAplicacao(usuario.id, id.data)
  revalidarTudo()
  redirect('/historico')
}
```

- [ ] **Step 3: Implementar a página de edição**

`src/app/(app)/historico/[id]/page.tsx`:

```tsx
import { notFound } from 'next/navigation'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { estadoLocais } from '@/dominio/rodizio'
import { paraTextoLocal } from '@/dominio/datas'
import { FormularioAplicacao } from '@/ui/FormularioAplicacao'
import { atualizarAplicacaoAcao, excluirAplicacaoAcao } from './acoes'

export default async function EditarAplicacao({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const usuario = await exigirUsuario()

  const [config, locais, aplicacoes, detalhadas] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id, true),
    listarAplicacoes(usuario.id),
    listarAplicacoesDetalhadas(usuario.id),
  ])

  const aplicacao = detalhadas.find((item) => item.id === id)
  if (!aplicacao) notFound()

  // O descanso é avaliado ignorando a própria aplicação sendo editada.
  const outras = aplicacoes.filter((item) => item.id !== id)
  const estados = estadoLocais(
    locais,
    outras,
    aplicacao.aplicadaEm,
    config.descansoMinimoDias,
  )

  return (
    <>
      <h1>Editar aplicação</h1>

      <FormularioAplicacao
        estados={estados}
        descansoMinimoDias={config.descansoMinimoDias}
        iniciais={{
          aplicadaEm: paraTextoLocal(aplicacao.aplicadaEm),
          doseMg: aplicacao.doseMg,
          localId: aplicacao.localId,
          observacao: aplicacao.observacao ?? '',
          pesoKg: aplicacao.pesoKg,
        }}
        acao={atualizarAplicacaoAcao}
        rotuloEnvio="Salvar alterações"
        camposOcultos={{ id: aplicacao.id }}
      />

      <details className="excluir">
        <summary>Excluir esta aplicação</summary>
        <p>
          A aplicação e a pesagem ligada a ela saem do histórico, do rodízio e do gráfico.
          Não dá para desfazer.
        </p>
        <form action={excluirAplicacaoAcao}>
          <input type="hidden" name="id" value={aplicacao.id} />
          <button type="submit" className="botao-perigo">
            Excluir aplicação
          </button>
        </form>
      </details>
    </>
  )
}
```

- [ ] **Step 4: Estilizar**

Acrescentar ao final de `globals.css`:

```css
.cabecalho {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 1rem;
  margin-bottom: 1.25rem;
}

.botao-secundario {
  color: var(--acento);
  text-decoration: none;
  border: 1px solid var(--acento);
  border-radius: var(--raio);
  padding: 0.45rem 0.8rem;
  font-size: 0.95rem;
}

.historico {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 1px;
  background: var(--linha);
  border-block: 1px solid var(--linha);
}

.historico__item a {
  display: flex;
  flex-wrap: wrap;
  gap: 0.25rem 0.75rem;
  padding: 0.85rem 0.5rem;
  background: var(--fundo);
  color: inherit;
  text-decoration: none;
}

.historico__data {
  font-family: var(--fonte-titulo);
  min-width: 9rem;
}

.historico__detalhe {
  color: var(--texto-suave);
}

.excluir {
  margin-top: 2.5rem;
  max-width: 32rem;
}

.excluir summary {
  cursor: pointer;
  color: var(--alerta);
}

.botao-perigo {
  background: var(--alerta);
  color: var(--fundo);
}
```

- [ ] **Step 5: Verificar manualmente**

Run: `npm run dev`
Expected: `/historico` lista as aplicações da mais recente para a mais antiga. Abrir uma permite mudar data, dose, local, peso e observação; salvar volta à lista e a tela inicial recalcula o trilho. A exclusão fica escondida atrás do "Excluir esta aplicação" e, ao confirmar, some da lista e do gráfico.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: historico com edicao e exclusao de aplicacoes"
```

---

### Task 15: Lançar histórico anterior em sequência

**Files:**
- Create: `src/app/(app)/historico/lancar/page.tsx`, `src/app/(app)/historico/lancar/acoes.ts`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `esquemaAplicacao`; `criarAplicacao`; `<FormularioAplicacao />`
- Produces:
  - rota `/historico/lancar`
  - `salvarLancamento(estado, dados): Promise<EstadoFormulario>` — volta para a própria tela com o contador incrementado

Regra desta tela: a data proposta é a **mais antiga já registrada menos a frequência**, andando para trás. A dose vem da entrada anterior. O local **não** vem pré-selecionado — quem lança o passado está copiando de uma anotação, e sugerir um local aqui inventaria dado.

- [ ] **Step 1: Implementar a ação**

`src/app/(app)/historico/lancar/acoes.ts`:

```ts
'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { criarAplicacao } from '@/dados/aplicacoes'
import { deTextoLocal } from '@/dominio/datas'
import { esquemaAplicacao } from '@/app/(app)/registrar/acoes'
import type { EstadoFormulario } from '@/ui/FormularioAplicacao'

export async function salvarLancamento(
  _anterior: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const usuario = await exigirUsuario()

  const analise = esquemaAplicacao.safeParse({
    aplicadaEm: dados.get('aplicadaEm'),
    doseMg: dados.get('doseMg'),
    localId: dados.get('localId'),
    observacao: dados.get('observacao') ?? '',
    pesoKg: dados.get('pesoKg') ?? '',
  })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  const aplicadaEm = deTextoLocal(analise.data.aplicadaEm)
  if (aplicadaEm.getTime() > Date.now() + 60_000) {
    return { erro: 'Escolha uma data que não seja no futuro.' }
  }

  await criarAplicacao(usuario.id, {
    localId: analise.data.localId,
    aplicadaEm,
    doseMg: analise.data.doseMg,
    observacao: analise.data.observacao || null,
    pesoKg: analise.data.pesoKg,
  })

  const lancadas = z.coerce.number().int().min(0).catch(0).parse(dados.get('lancadas'))

  revalidatePath('/inicio')
  revalidatePath('/historico')
  revalidatePath('/progresso')
  redirect(`/historico/lancar?lancadas=${lancadas + 1}`)
}
```

- [ ] **Step 2: Implementar a página**

`src/app/(app)/historico/lancar/page.tsx`:

```tsx
import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { estadoLocais } from '@/dominio/rodizio'
import { paraTextoLocal, somarDias } from '@/dominio/datas'
import { MapaCorpo } from '@/ui/MapaCorpo'
import { FormularioAplicacao } from '@/ui/FormularioAplicacao'
import { salvarLancamento } from './acoes'

export default async function LancarHistorico({
  searchParams,
}: {
  searchParams: Promise<{ lancadas?: string }>
}) {
  const { lancadas } = await searchParams
  const contador = Number(lancadas ?? 0) || 0

  const usuario = await exigirUsuario()
  const [config, locais, aplicacoes, detalhadas] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id),
    listarAplicacoes(usuario.id),
    listarAplicacoesDetalhadas(usuario.id),
  ])

  if (locais.length === 0) {
    return (
      <>
        <h1>Lançar histórico</h1>
        <p className="vazio">
          Cadastre seus locais em <Link href="/ajustes">Ajustes</Link> antes de lançar.
        </p>
      </>
    )
  }

  const maisAntiga = aplicacoes.reduce<Date | null>(
    (menor, item) => (menor === null || item.aplicadaEm < menor ? item.aplicadaEm : menor),
    null,
  )

  const proposta = maisAntiga
    ? somarDias(maisAntiga, -config.frequenciaDias)
    : somarDias(new Date(), -config.frequenciaDias)

  const estados = estadoLocais(locais, aplicacoes, proposta, config.descansoMinimoDias)

  return (
    <>
      <h1>Lançar histórico</h1>
      <p className="lancar__ajuda">
        Copie suas anotações antigas, da mais recente para a mais antiga. A data já vem
        recuada em {config.frequenciaDias} dias a cada lançamento; corrija quando não bater.
      </p>

      {contador > 0 && (
        <p className="lancar__contador" role="status">
          {contador} {contador === 1 ? 'aplicação lançada' : 'aplicações lançadas'} agora.{' '}
          <Link href="/historico">Ver histórico</Link>
        </p>
      )}

      <div className="lancar">
        <FormularioAplicacao
          estados={estados}
          descansoMinimoDias={config.descansoMinimoDias}
          iniciais={{
            aplicadaEm: paraTextoLocal(proposta),
            doseMg: detalhadas[detalhadas.length - 1]?.doseMg ?? null,
            localId: null,
            observacao: '',
            pesoKg: null,
          }}
          acao={salvarLancamento}
          rotuloEnvio="Lançar e continuar"
          camposOcultos={{ lancadas: String(contador) }}
        />

        <aside className="lancar__mapa">
          <h2>Rodízio até aqui</h2>
          <MapaCorpo estados={estados} descansoMinimoDias={config.descansoMinimoDias} />
        </aside>
      </div>
    </>
  )
}
```

- [ ] **Step 3: Estilizar**

Acrescentar ao final de `globals.css`:

```css
.lancar__ajuda,
.lancar__contador {
  color: var(--texto-suave);
}

.lancar {
  display: grid;
  gap: 2rem;
  align-items: start;
}

.lancar__mapa h2 {
  font-size: 1.1rem;
  margin-bottom: 0.75rem;
}

@media (min-width: 60rem) {
  .lancar {
    grid-template-columns: minmax(0, 32rem) minmax(0, 18rem);
  }
}
```

- [ ] **Step 4: Verificar manualmente**

Run: `npm run dev`, abrir `/historico/lancar`.
Expected: sem histórico, a data proposta é uma frequência atrás de hoje. Lançar mantém a tela aberta, incrementa o contador, recua a data em mais uma frequência e mostra o mapa de rodízio se preenchendo. O local nunca vem pré-marcado. Depois de lançar as ~15 antigas, `/inicio` mostra a próxima dose a partir da aplicação mais recente, não da última lançada.

- [ ] **Step 5: Commit**

```bash
git add -A
git commit -m "feat: lancamento em sequencia do historico anterior"
```

---

### Task 16: Tela Progresso

**Files:**
- Create: `src/ui/GraficoPeso.tsx`, `src/app/(app)/progresso/page.tsx`
- Test: `src/ui/GraficoPeso.test.tsx`
- Modify: `src/app/globals.css`

**Interfaces:**
- Consumes: `resumoPeso`; `listarPesagens`; `estadoLocais`; `formatarKg`, `formatarData`, `formatarNumero`
- Produces: `<GraficoPeso pesagens pesoMetaKg />` e a rota `/progresso`

- [ ] **Step 1: Escrever o teste do gráfico**

`src/ui/GraficoPeso.test.tsx`:

```tsx
import { describe, it, expect } from 'vitest'
import { render, screen } from '@testing-library/react'
import { GraficoPeso } from './GraficoPeso'

const pesagens = [
  { medidaEm: new Date('2026-08-23T08:00:00-03:00'), pesoKg: 97.5 },
  { medidaEm: new Date('2026-08-30T08:00:00-03:00'), pesoKg: 96 },
  { medidaEm: new Date('2026-09-06T08:00:00-03:00'), pesoKg: 94.2 },
]

describe('GraficoPeso', () => {
  it('convida a pesar quando não há dados', () => {
    render(<GraficoPeso pesagens={[]} pesoMetaKg={85} />)
    expect(
      screen.getByText('Informe seu peso ao registrar uma aplicação para ver o gráfico.'),
    ).toBeInTheDocument()
  })

  it('desenha um ponto por pesagem', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    expect(screen.getAllByTestId('ponto-peso')).toHaveLength(3)
  })

  it('desenha a linha da meta quando ela está definida', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    expect(screen.getByTestId('linha-meta')).toBeInTheDocument()
  })

  it('omite a linha da meta quando não há meta', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={null} />)
    expect(screen.queryByTestId('linha-meta')).not.toBeInTheDocument()
  })

  it('descreve a série para quem usa leitor de tela', () => {
    render(<GraficoPeso pesagens={pesagens} pesoMetaKg={85} />)
    expect(
      screen.getByLabelText('Peso de 97,5 kg em 23 de agosto a 94,2 kg em 6 de setembro.'),
    ).toBeInTheDocument()
  })

  it('não quebra com uma única pesagem', () => {
    render(<GraficoPeso pesagens={[pesagens[0]]} pesoMetaKg={85} />)
    expect(screen.getAllByTestId('ponto-peso')).toHaveLength(1)
  })
})
```

- [ ] **Step 2: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — "Failed to resolve import ./GraficoPeso".

- [ ] **Step 3: Implementar `GraficoPeso.tsx`**

```tsx
import type { PesagemRegistro } from '@/dominio/tipos'
import { formatarData, formatarKg } from './formato'

const LARGURA = 320
const ALTURA = 140
const MARGEM = 12

type Props = {
  pesagens: PesagemRegistro[]
  pesoMetaKg: number | null
}

export function GraficoPeso({ pesagens, pesoMetaKg }: Props) {
  if (pesagens.length === 0) {
    return (
      <p className="vazio">
        Informe seu peso ao registrar uma aplicação para ver o gráfico.
      </p>
    )
  }

  const ordenadas = [...pesagens].sort(
    (a, b) => a.medidaEm.getTime() - b.medidaEm.getTime(),
  )

  const valores = ordenadas.map((p) => p.pesoKg)
  const candidatos = pesoMetaKg === null ? valores : [...valores, pesoMetaKg]
  const minimo = Math.min(...candidatos)
  const maximo = Math.max(...candidatos)
  const amplitude = maximo - minimo || 1

  const inicio = ordenadas[0].medidaEm.getTime()
  const fim = ordenadas[ordenadas.length - 1].medidaEm.getTime()
  const duracao = fim - inicio || 1

  const x = (data: Date) =>
    MARGEM + ((data.getTime() - inicio) / duracao) * (LARGURA - MARGEM * 2)
  const y = (peso: number) =>
    ALTURA - MARGEM - ((peso - minimo) / amplitude) * (ALTURA - MARGEM * 2)

  const caminho = ordenadas
    .map((p, indice) => `${indice === 0 ? 'M' : 'L'} ${x(p.medidaEm)} ${y(p.pesoKg)}`)
    .join(' ')

  const primeira = ordenadas[0]
  const ultima = ordenadas[ordenadas.length - 1]
  const descricao = `Peso de ${formatarKg(primeira.pesoKg)} em ${formatarData(
    primeira.medidaEm,
  )} a ${formatarKg(ultima.pesoKg)} em ${formatarData(ultima.medidaEm)}.`

  return (
    <svg
      viewBox={`0 0 ${LARGURA} ${ALTURA}`}
      className="grafico"
      role="img"
      aria-label={descricao}
    >
      {pesoMetaKg !== null && (
        <line
          x1={MARGEM}
          x2={LARGURA - MARGEM}
          y1={y(pesoMetaKg)}
          y2={y(pesoMetaKg)}
          className="grafico__meta"
          data-testid="linha-meta"
        />
      )}

      <path d={caminho} className="grafico__linha" />

      {ordenadas.map((p) => (
        <circle
          key={p.medidaEm.toISOString()}
          cx={x(p.medidaEm)}
          cy={y(p.pesoKg)}
          r="3"
          className="grafico__ponto"
          data-testid="ponto-peso"
        />
      ))}
    </svg>
  )
}
```

- [ ] **Step 4: Rodar e ver passar**

Run: `npm test`
Expected: PASS, 6 testes do gráfico.

- [ ] **Step 5: Implementar a página**

`src/app/(app)/progresso/page.tsx`:

```tsx
import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarPesagens } from '@/dados/aplicacoes'
import { resumoPeso } from '@/dominio/peso'
import { estadoLocais } from '@/dominio/rodizio'
import { GraficoPeso } from '@/ui/GraficoPeso'
import { formatarKg, formatarNumero } from '@/ui/formato'

export default async function Progresso() {
  const usuario = await exigirUsuario()
  const [config, locais, aplicacoes, pesagens] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id),
    listarAplicacoes(usuario.id),
    listarPesagens(usuario.id),
  ])

  const resumo = resumoPeso(pesagens, config.pesoInicialKg, config.pesoMetaKg)
  const estados = estadoLocais(locais, aplicacoes, new Date(), config.descansoMinimoDias)

  return (
    <>
      <h1>Progresso</h1>

      <GraficoPeso pesagens={pesagens} pesoMetaKg={config.pesoMetaKg} />

      <dl className="numeros">
        <div>
          <dt>Peso atual</dt>
          <dd>{resumo.pesoAtualKg === null ? '—' : formatarKg(resumo.pesoAtualKg)}</dd>
        </div>
        <div>
          <dt>Na semana</dt>
          <dd>{resumo.perdaSemanaKg === null ? '—' : formatarKg(resumo.perdaSemanaKg)}</dd>
        </div>
        <div>
          <dt>Desde o início</dt>
          <dd>{resumo.perdaTotalKg === null ? '—' : formatarKg(resumo.perdaTotalKg)}</dd>
        </div>
        <div>
          <dt>Da meta</dt>
          <dd>
            {resumo.progressoMeta === null
              ? '—'
              : `${formatarNumero(resumo.progressoMeta, 0)}%`}
          </dd>
        </div>
      </dl>

      {resumo.excedenteMetaKg !== null && (
        <p className="destaque">
          Meta alcançada, com {formatarKg(resumo.excedenteMetaKg)} a mais.
        </p>
      )}

      {config.pesoInicialKg === null && (
        <p className="vazio">
          Defina seu peso inicial e sua meta em <Link href="/ajustes">Ajustes</Link> para
          acompanhar o progresso.
        </p>
      )}

      <h2 className="secao">Rodízio dos locais</h2>
      <ul className="rodizio">
        {estados.map((estado) => (
          <li key={estado.local.id} data-elegivel={estado.elegivel}>
            <span>{estado.local.nome}</span>
            <span>
              {estado.diasDescanso === null
                ? 'nunca usado'
                : `${estado.diasDescanso} dias de descanso`}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
```

- [ ] **Step 6: Estilizar**

Acrescentar ao final de `globals.css`:

```css
.grafico {
  width: 100%;
  max-width: 40rem;
  height: auto;
  margin-bottom: 1.5rem;
}

.grafico__linha {
  fill: none;
  stroke: var(--acento);
  stroke-width: 2;
  stroke-linejoin: round;
}

.grafico__ponto {
  fill: var(--acento);
}

.grafico__meta {
  stroke: var(--texto-suave);
  stroke-width: 1;
  stroke-dasharray: 4 4;
}

.numeros {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1rem;
  margin: 0 0 1.5rem;
  max-width: 40rem;
}

.numeros dt {
  color: var(--texto-suave);
  font-size: 0.9rem;
}

.numeros dd {
  margin: 0;
  font-family: var(--fonte-titulo);
  font-size: 1.5rem;
}

.destaque {
  color: var(--acento);
}

.secao {
  font-size: 1.15rem;
  margin: 2rem 0 0.75rem;
}

.rodizio {
  list-style: none;
  margin: 0;
  padding: 0;
  display: grid;
  gap: 0.4rem;
  max-width: 40rem;
}

.rodizio li {
  display: flex;
  justify-content: space-between;
  gap: 1rem;
  padding: 0.5rem 0;
  border-bottom: 1px solid var(--linha);
  color: var(--texto-suave);
}

.rodizio li[data-elegivel='false'] {
  color: var(--alerta);
}

@media (min-width: 40rem) {
  .numeros {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }
}
```

- [ ] **Step 7: Verificar manualmente**

Run: `npm run dev`, abrir `/progresso`.
Expected: com pesagens lançadas, a linha desce e a linha tracejada da meta atravessa o gráfico. Sem peso inicial definido, "Desde o início" e "Da meta" mostram travessão e o convite para Ajustes aparece.

- [ ] **Step 8: Commit**

```bash
git add -A
git commit -m "feat: tela de progresso com grafico de peso e mapa de rodizio"
```

---

### Task 17: Ajustes

**Files:**
- Create: `src/app/(app)/ajustes/page.tsx`, `src/app/(app)/ajustes/acoes.ts`, `src/app/(app)/ajustes/Preferencias.tsx`, `src/app/(app)/ajustes/Locais.tsx`
- Modify: `src/dados/locais.ts` (nada a mudar; apenas consumido), `src/app/globals.css`

**Interfaces:**
- Consumes: `lerConfiguracao`, `salvarConfiguracao`, `listarLocais`, `criarLocal`, `atualizarLocal`; `<SeletorTema />`
- Produces:
  - rota `/ajustes`
  - `salvarPreferencias(estado, dados): Promise<{ erro?: string; salvo?: boolean }>`
  - `adicionarLocal(dados: FormData): Promise<void>`
  - `salvarLocal(dados: FormData): Promise<void>`
  - `trocarSenhaVoluntaria(estado, dados)` reaproveita a ação de `/trocar-senha`

- [ ] **Step 1: Implementar as ações**

`src/app/(app)/ajustes/acoes.ts`:

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao, salvarConfiguracao } from '@/dados/configuracao'
import { atualizarLocal, criarLocal } from '@/dados/locais'

const ZONAS = [
  'BRACO_ESQ',
  'BRACO_DIR',
  'ABDOMEN_ESQ',
  'ABDOMEN_DIR',
  'COXA_ESQ',
  'COXA_DIR',
] as const

const numeroOpcional = z
  .union([z.literal(''), z.coerce.number().positive('Informe um peso maior que zero.')])
  .transform((valor) => (valor === '' ? null : valor))

const esquemaPreferencias = z.object({
  frequenciaDias: z.coerce
    .number()
    .int()
    .min(1, 'A frequência precisa ser de pelo menos 1 dia.')
    .max(90, 'A frequência não pode passar de 90 dias.'),
  descansoMinimoDias: z.coerce
    .number()
    .int()
    .min(1, 'O descanso mínimo precisa ser de pelo menos 1 dia.')
    .max(365, 'O descanso mínimo não pode passar de 365 dias.'),
  pesoInicialKg: numeroOpcional,
  pesoMetaKg: numeroOpcional,
})

export type EstadoPreferencias = { erro?: string; salvo?: boolean }

export async function salvarPreferencias(
  _anterior: EstadoPreferencias,
  dados: FormData,
): Promise<EstadoPreferencias> {
  const usuario = await exigirUsuario()

  const analise = esquemaPreferencias.safeParse({
    frequenciaDias: dados.get('frequenciaDias'),
    descansoMinimoDias: dados.get('descansoMinimoDias'),
    pesoInicialKg: dados.get('pesoInicialKg') ?? '',
    pesoMetaKg: dados.get('pesoMetaKg') ?? '',
  })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  const { pesoInicialKg, pesoMetaKg } = analise.data
  if (pesoInicialKg !== null && pesoMetaKg !== null && pesoMetaKg >= pesoInicialKg) {
    return { erro: 'A meta precisa ser menor que o peso inicial.' }
  }

  await salvarConfiguracao(usuario.id, analise.data)
  revalidatePath('/inicio')
  revalidatePath('/progresso')
  return { salvo: true }
}

const esquemaLocal = z.object({
  nome: z.string().trim().min(2, 'Dê um nome ao local.').max(60),
  zona: z.enum(ZONAS),
})

export async function adicionarLocal(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario()
  const analise = esquemaLocal.safeParse({ nome: dados.get('nome'), zona: dados.get('zona') })
  if (!analise.success) return

  await criarLocal(usuario.id, analise.data)
  revalidatePath('/ajustes')
  revalidatePath('/inicio')
}

export async function salvarLocal(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario()
  const id = z.string().min(1).safeParse(dados.get('id'))
  const analise = esquemaLocal.safeParse({ nome: dados.get('nome'), zona: dados.get('zona') })
  if (!id.success || !analise.success) return

  await atualizarLocal(usuario.id, id.data, {
    ...analise.data,
    ativo: dados.get('ativo') === 'on',
  })

  revalidatePath('/ajustes')
  revalidatePath('/inicio')
}

export async function lerConfiguracaoAtual() {
  const usuario = await exigirUsuario()
  return lerConfiguracao(usuario.id)
}
```

- [ ] **Step 2: Implementar a lista de locais**

`src/app/(app)/ajustes/Locais.tsx`:

```tsx
import type { LocalRegistro, Zona } from '@/dominio/tipos'
import { adicionarLocal, salvarLocal } from './acoes'

const ROTULO_ZONA: Record<Zona, string> = {
  BRACO_ESQ: 'Braço esquerdo',
  BRACO_DIR: 'Braço direito',
  ABDOMEN_ESQ: 'Abdômen esquerdo',
  ABDOMEN_DIR: 'Abdômen direito',
  COXA_ESQ: 'Coxa esquerda',
  COXA_DIR: 'Coxa direita',
}

function CampoZona({ valor }: { valor?: Zona }) {
  return (
    <select name="zona" defaultValue={valor} aria-label="Região no corpo" required>
      {Object.entries(ROTULO_ZONA).map(([zona, rotulo]) => (
        <option key={zona} value={zona}>
          {rotulo}
        </option>
      ))}
    </select>
  )
}

export function Locais({ locais }: { locais: LocalRegistro[] }) {
  return (
    <section>
      <h2 className="secao">Locais de aplicação</h2>
      <p className="ajuda">
        A região escolhida diz onde o local acende no mapa do corpo. O nome pode ser mais
        específico que ela.
      </p>

      <ul className="locais-ajustes">
        {locais.map((local) => (
          <li key={local.id}>
            <form action={salvarLocal}>
              <input type="hidden" name="id" value={local.id} />
              <input
                name="nome"
                defaultValue={local.nome}
                aria-label={`Nome de ${local.nome}`}
                required
              />
              <CampoZona valor={local.zona} />
              <label className="ativo">
                <input type="checkbox" name="ativo" defaultChecked />
                Em uso
              </label>
              <button type="submit" className="botao-discreto">
                Salvar
              </button>
            </form>
          </li>
        ))}
      </ul>

      <form action={adicionarLocal} className="locais-ajustes__novo">
        <input name="nome" placeholder="Nome do novo local" aria-label="Nome do novo local" required />
        <CampoZona />
        <button type="submit">Adicionar local</button>
      </form>
    </section>
  )
}
```

Observação: locais desmarcados como "Em uso" saem do rodízio e do formulário de registro, mas continuam no histórico — por isso `atualizarLocal` desativa em vez de excluir.

- [ ] **Step 3: Implementar o formulário de preferências e a página**

O formulário precisa de estado do cliente e a página precisa buscar dados no servidor, então são dois arquivos.

`src/app/(app)/ajustes/Preferencias.tsx`:

```tsx
'use client'

import { useActionState } from 'react'
import type { Configuracao } from '@/dados/configuracao'
import { salvarPreferencias, type EstadoPreferencias } from './acoes'

export function Preferencias({ config }: { config: Configuracao }) {
  const [estado, acao, enviando] = useActionState(
    salvarPreferencias,
    {} as EstadoPreferencias,
  )

  return (
    <form action={acao} className="formulario">
      <label htmlFor="frequenciaDias">A cada quantos dias você aplica</label>
      <input
        id="frequenciaDias"
        name="frequenciaDias"
        type="number"
        min="1"
        max="90"
        defaultValue={config.frequenciaDias}
        required
      />

      <label htmlFor="descansoMinimoDias">Descanso mínimo de cada local, em dias</label>
      <input
        id="descansoMinimoDias"
        name="descansoMinimoDias"
        type="number"
        min="1"
        max="365"
        defaultValue={config.descansoMinimoDias}
        required
      />

      <label htmlFor="pesoInicialKg">Peso inicial em kg</label>
      <input
        id="pesoInicialKg"
        name="pesoInicialKg"
        type="number"
        step="0.1"
        defaultValue={config.pesoInicialKg ?? ''}
      />

      <label htmlFor="pesoMetaKg">Meta de peso em kg</label>
      <input
        id="pesoMetaKg"
        name="pesoMetaKg"
        type="number"
        step="0.1"
        defaultValue={config.pesoMetaKg ?? ''}
      />

      {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}
      {estado.salvo && <p role="status">Preferências salvas.</p>}

      <button type="submit" disabled={enviando}>
        {enviando ? 'Salvando…' : 'Salvar preferências'}
      </button>
    </form>
  )
}
```

E `src/app/(app)/ajustes/page.tsx` como componente de servidor, que busca os dados e monta as seções:

```tsx
import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { SeletorTema } from '@/ui/SeletorTema'
import { Preferencias } from './Preferencias'
import { Locais } from './Locais'

export default async function Ajustes() {
  const usuario = await exigirUsuario()
  const [config, locais] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id, true),
  ])

  return (
    <>
      <h1>Ajustes</h1>

      <Preferencias config={config} />
      <Locais locais={locais} />

      <h2 className="secao">Aparência</h2>
      <SeletorTema />

      <h2 className="secao">Conta</h2>
      <p>
        {usuario.nome} · {usuario.email}
      </p>
      <p>
        <Link href="/trocar-senha">Trocar minha senha</Link>
      </p>
      <form action="/sair" method="post">
        <button type="submit" className="botao-discreto">
          Sair
        </button>
      </form>
    </>
  )
}
```

- [ ] **Step 4: Estilizar**

Acrescentar ao final de `globals.css`:

```css
.ajuda {
  color: var(--texto-suave);
}

.locais-ajustes {
  list-style: none;
  margin: 0 0 1.25rem;
  padding: 0;
  display: grid;
  gap: 0.6rem;
}

.locais-ajustes form,
.locais-ajustes__novo {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
  align-items: center;
}

.locais-ajustes input[name='nome'] {
  flex: 1 1 12rem;
}

.ativo {
  display: flex;
  align-items: center;
  gap: 0.3rem;
  color: var(--texto-suave);
}

.botao-discreto {
  background: transparent;
  color: var(--acento);
  border-color: var(--linha);
}
```

- [ ] **Step 5: Verificar manualmente**

Run: `npm run dev`, abrir `/ajustes`.
Expected: mudar a frequência para 14 muda a próxima dose em `/inicio`. Meta maior ou igual ao peso inicial é recusada com "A meta precisa ser menor que o peso inicial." Adicionar um local o faz aparecer no mapa e no formulário de registro. Desmarcar "Em uso" tira o local do rodízio sem sumir do histórico. O seletor de tema troca as cores na hora.

- [ ] **Step 6: Commit**

```bash
git add -A
git commit -m "feat: ajustes de frequencia, pesos, locais, tema e conta"
```

---

### Task 18: Área de administração de contas

**Files:**
- Create: `src/dados/usuarios.ts`, `src/app/admin/layout.tsx`, `src/app/admin/page.tsx`, `src/app/admin/acoes.ts`, `src/app/admin/NovaConta.tsx`
- Modify: `src/dados/escopo.test.ts`
- Test: `src/app/admin/acoes.test.ts`

**Interfaces:**
- Consumes: `exigirAdmin`; `hashSenha`; `prisma`
- Produces:
  - `listarUsuarios(): Promise<UsuarioAdmin[]>` onde `UsuarioAdmin = { id: string; nome: string; email: string; papel: 'ADMIN' | 'USUARIO'; ativo: boolean; precisaTrocarSenha: boolean; criadoEm: Date }`
  - `criarUsuario(dados: { nome: string; email: string; senhaHash: string; papel: 'ADMIN' | 'USUARIO' }): Promise<void>`
  - `definirPapel(id: string, papel: 'ADMIN' | 'USUARIO'): Promise<void>`
  - `definirAtivo(id: string, ativo: boolean): Promise<void>`
  - `redefinirSenha(id: string, senhaHash: string): Promise<void>`
  - rota `/admin` com as ações `criarConta`, `alterarPapel`, `alternarAtivo`, `resetarSenha`

`usuarios.ts` é a única exceção à regra de escopo por usuário: ele administra contas, não dados de saúde. Nenhuma função dele lê aplicações, pesagens, locais ou configuração de ninguém.

- [ ] **Step 1: Abrir a exceção no teste de escopo, explicitamente**

Em `src/dados/escopo.test.ts`, trocar a linha do filtro por:

```ts
// usuarios.ts administra contas, não dados de saúde: é a única exceção à regra
// de escopo por usuário, e quem a protege é o teste de exigirAdmin em src/app/admin.
const EXCECOES = ['prisma.ts', 'usuarios.ts']
const ARQUIVOS = readdirSync(PASTA).filter(
  (nome) => nome.endsWith('.ts') && !nome.endsWith('.test.ts') && !EXCECOES.includes(nome),
)
```

- [ ] **Step 2: Escrever o teste que exige `exigirAdmin` em toda ação de admin**

`src/app/admin/acoes.test.ts`:

```ts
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
```

- [ ] **Step 3: Rodar e ver falhar**

Run: `npm test`
Expected: FAIL — `ENOENT` ao ler `src/app/admin/acoes.ts`.

- [ ] **Step 4: Implementar `usuarios.ts`**

```ts
import { prisma } from './prisma'

export type UsuarioAdmin = {
  id: string
  nome: string
  email: string
  papel: 'ADMIN' | 'USUARIO'
  ativo: boolean
  precisaTrocarSenha: boolean
  criadoEm: Date
}

export async function listarUsuarios(): Promise<UsuarioAdmin[]> {
  const registros = await prisma.usuario.findMany({
    orderBy: { criadoEm: 'asc' },
    select: {
      id: true,
      nome: true,
      email: true,
      papel: true,
      ativo: true,
      precisaTrocarSenha: true,
      criadoEm: true,
    },
  })

  return registros
}

export async function criarUsuario(dados: {
  nome: string
  email: string
  senhaHash: string
  papel: 'ADMIN' | 'USUARIO'
}): Promise<void> {
  await prisma.usuario.create({
    data: {
      ...dados,
      precisaTrocarSenha: true,
      configuracao: { create: {} },
    },
  })
}

export async function definirPapel(
  id: string,
  papel: 'ADMIN' | 'USUARIO',
): Promise<void> {
  await prisma.usuario.update({ where: { id }, data: { papel } })
}

export async function definirAtivo(id: string, ativo: boolean): Promise<void> {
  await prisma.usuario.update({ where: { id }, data: { ativo } })
  if (!ativo) await prisma.sessao.deleteMany({ where: { usuarioId: id } })
}

export async function redefinirSenha(id: string, senhaHash: string): Promise<void> {
  await prisma.usuario.update({
    where: { id },
    data: { senhaHash, precisaTrocarSenha: true },
  })
  await prisma.sessao.deleteMany({ where: { usuarioId: id } })
}
```

- [ ] **Step 5: Implementar as ações**

`src/app/admin/acoes.ts`:

```ts
'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirAdmin } from '@/auth/guarda'
import { hashSenha } from '@/auth/senha'
import {
  criarUsuario,
  definirAtivo,
  definirPapel,
  redefinirSenha,
} from '@/dados/usuarios'

export type EstadoConta = { erro?: string; aviso?: string }

const esquemaConta = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da pessoa.').max(80),
  email: z.string().trim().toLowerCase().email('Digite um e-mail válido.'),
  senha: z.string().min(8, 'A senha temporária precisa de pelo menos 8 caracteres.'),
  papel: z.enum(['ADMIN', 'USUARIO']),
})

export async function criarConta(
  _anterior: EstadoConta,
  dados: FormData,
): Promise<EstadoConta> {
  await exigirAdmin()

  const analise = esquemaConta.safeParse({
    nome: dados.get('nome'),
    email: dados.get('email'),
    senha: dados.get('senha'),
    papel: dados.get('papel'),
  })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  try {
    await criarUsuario({
      nome: analise.data.nome,
      email: analise.data.email,
      senhaHash: await hashSenha(analise.data.senha),
      papel: analise.data.papel,
    })
  } catch {
    return { erro: 'Já existe uma conta com esse e-mail.' }
  }

  revalidatePath('/admin')
  return { aviso: `Conta criada. ${analise.data.nome} troca a senha no primeiro acesso.` }
}

export async function alterarPapel(dados: FormData): Promise<void> {
  const admin = await exigirAdmin()

  const analise = z
    .object({ id: z.string().min(1), papel: z.enum(['ADMIN', 'USUARIO']) })
    .safeParse({ id: dados.get('id'), papel: dados.get('papel') })

  if (!analise.success) return
  // Um admin não se rebaixa sozinho: sem isso, dá para ficar sem nenhum admin.
  if (analise.data.id === admin.id) return

  await definirPapel(analise.data.id, analise.data.papel)
  revalidatePath('/admin')
}

export async function alternarAtivo(dados: FormData): Promise<void> {
  const admin = await exigirAdmin()

  const analise = z
    .object({ id: z.string().min(1), ativo: z.enum(['sim', 'nao']) })
    .safeParse({ id: dados.get('id'), ativo: dados.get('ativo') })

  if (!analise.success) return
  if (analise.data.id === admin.id) return

  await definirAtivo(analise.data.id, analise.data.ativo === 'sim')
  revalidatePath('/admin')
}

export async function resetarSenha(
  _anterior: EstadoConta,
  dados: FormData,
): Promise<EstadoConta> {
  await exigirAdmin()

  const analise = z
    .object({
      id: z.string().min(1),
      senha: z.string().min(8, 'A senha temporária precisa de pelo menos 8 caracteres.'),
    })
    .safeParse({ id: dados.get('id'), senha: dados.get('senha') })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  await redefinirSenha(analise.data.id, await hashSenha(analise.data.senha))
  revalidatePath('/admin')
  return { aviso: 'Senha redefinida. A pessoa troca no próximo acesso.' }
}
```

- [ ] **Step 6: Rodar e ver passar**

Run: `npm test`
Expected: PASS — todas as ações exportadas passam pelo `exigirAdmin`.

- [ ] **Step 7: Implementar as telas**

`src/app/admin/layout.tsx`:

```tsx
import { exigirAdmin } from '@/auth/guarda'
import { Navegacao } from '@/ui/Navegacao'

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const usuario = await exigirAdmin()

  return (
    <div className="casca">
      <Navegacao papel={usuario.papel} />
      <main className="conteudo">{children}</main>
    </div>
  )
}
```

`src/app/admin/NovaConta.tsx`:

```tsx
'use client'

import { useActionState } from 'react'
import { criarConta, type EstadoConta } from './acoes'

export function NovaConta() {
  const [estado, acao, enviando] = useActionState(criarConta, {} as EstadoConta)

  return (
    <form action={acao} className="formulario">
      <label htmlFor="nome">Nome</label>
      <input id="nome" name="nome" required />

      <label htmlFor="email">E-mail</label>
      <input id="email" name="email" type="email" required />

      <label htmlFor="senha">Senha temporária</label>
      <input id="senha" name="senha" minLength={8} required />

      <label htmlFor="papel">Tipo de conta</label>
      <select id="papel" name="papel" defaultValue="USUARIO">
        <option value="USUARIO">Usuário comum</option>
        <option value="ADMIN">Administrador</option>
      </select>

      {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}
      {estado.aviso && <p role="status">{estado.aviso}</p>}

      <button type="submit" disabled={enviando}>
        {enviando ? 'Criando…' : 'Criar conta'}
      </button>
    </form>
  )
}
```

`src/app/admin/page.tsx`:

```tsx
import { exigirAdmin } from '@/auth/guarda'
import { listarUsuarios } from '@/dados/usuarios'
import { formatarData } from '@/ui/formato'
import { alterarPapel, alternarAtivo } from './acoes'
import { NovaConta } from './NovaConta'

export default async function Admin() {
  const admin = await exigirAdmin()
  const usuarios = await listarUsuarios()

  return (
    <>
      <h1>Contas</h1>
      <p className="ajuda">
        Cada pessoa vê apenas as próprias aplicações e pesagens. Administradores gerenciam
        contas, não dados de saúde.
      </p>

      <ul className="contas">
        {usuarios.map((usuario) => (
          <li key={usuario.id} data-inativo={!usuario.ativo}>
            <div className="contas__identidade">
              <strong>{usuario.nome}</strong>
              <span>{usuario.email}</span>
              <span className="contas__meta">
                Desde {formatarData(usuario.criadoEm)}
                {usuario.precisaTrocarSenha && ' · senha temporária pendente'}
                {!usuario.ativo && ' · desativada'}
              </span>
            </div>

            {usuario.id === admin.id ? (
              <span className="contas__meta">Sua conta</span>
            ) : (
              <div className="contas__acoes">
                <form action={alterarPapel}>
                  <input type="hidden" name="id" value={usuario.id} />
                  <input
                    type="hidden"
                    name="papel"
                    value={usuario.papel === 'ADMIN' ? 'USUARIO' : 'ADMIN'}
                  />
                  <button type="submit" className="botao-discreto">
                    {usuario.papel === 'ADMIN' ? 'Tornar usuário comum' : 'Tornar administrador'}
                  </button>
                </form>

                <form action={alternarAtivo}>
                  <input type="hidden" name="id" value={usuario.id} />
                  <input type="hidden" name="ativo" value={usuario.ativo ? 'nao' : 'sim'} />
                  <button type="submit" className="botao-discreto">
                    {usuario.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                </form>
              </div>
            )}
          </li>
        ))}
      </ul>

      <h2 className="secao">Criar conta</h2>
      <NovaConta />
    </>
  )
}
```

- [ ] **Step 8: Estilizar**

Acrescentar ao final de `globals.css`:

```css
.contas {
  list-style: none;
  margin: 0 0 1rem;
  padding: 0;
  display: grid;
  gap: 0.75rem;
}

.contas li {
  display: flex;
  flex-wrap: wrap;
  gap: 0.75rem 1.5rem;
  justify-content: space-between;
  align-items: center;
  padding: 0.85rem 0;
  border-bottom: 1px solid var(--linha);
}

.contas li[data-inativo='true'] {
  opacity: 0.6;
}

.contas__identidade {
  display: grid;
}

.contas__meta {
  color: var(--texto-suave);
  font-size: 0.9rem;
}

.contas__acoes {
  display: flex;
  flex-wrap: wrap;
  gap: 0.5rem;
}
```

- [ ] **Step 9: Verificar a permissão manualmente**

Run: `npm run dev`
Expected: como admin, `/admin` lista as contas e cria uma nova. Sair, entrar com a conta recém-criada e abrir `/admin` na barra de endereços redireciona para `/inicio` — a rota não responde ao usuário comum mesmo digitada à mão. A nova conta cai em `/trocar-senha` no primeiro acesso. Desativar uma conta derruba a sessão dela.

- [ ] **Step 10: Commit**

```bash
git add -A
git commit -m "feat: administracao de contas com papeis e senha temporaria"
```

---

### Task 19: Instalação no celular e publicação

**Files:**
- Create: `public/manifest.json`, `public/sw.js`, `public/icone-192.png`, `public/icone-512.png`, `src/ui/RegistrarSW.tsx`, `LEIAME.md`
- Modify: `src/app/layout.tsx`

**Interfaces:**
- Consumes: nada novo
- Produces: app instalável na tela inicial e publicado na Vercel

- [ ] **Step 1: Criar os ícones**

Gerar dois PNGs quadrados de fundo `#0E6B62` com um traço claro do trilho do ciclo (uma linha horizontal com dois pontos nas pontas), nos tamanhos 192×192 e 512×512, e salvar em `public/`. Qualquer editor serve; o importante é o fundo opaco, exigido para o ícone maskable.

- [ ] **Step 2: Escrever o manifesto**

`public/manifest.json`:

```json
{
  "name": "AplicaWeb",
  "short_name": "AplicaWeb",
  "description": "Acompanhe suas aplicações de Mounjaro, o rodízio dos locais e seu progresso.",
  "start_url": "/inicio",
  "display": "standalone",
  "background_color": "#EEF0EC",
  "theme_color": "#0E6B62",
  "lang": "pt-BR",
  "icons": [
    { "src": "/icone-192.png", "sizes": "192x192", "type": "image/png", "purpose": "any maskable" },
    { "src": "/icone-512.png", "sizes": "512x512", "type": "image/png", "purpose": "any maskable" }
  ]
}
```

- [ ] **Step 3: Escrever o service worker mínimo**

`public/sw.js`:

```js
// Sem cache de dados: o app precisa de rede para mostrar o que é verdade.
// Este worker existe para o navegador reconhecer o app como instalável.
self.addEventListener('install', () => self.skipWaiting())
self.addEventListener('activate', (evento) => evento.waitUntil(self.clients.claim()))
self.addEventListener('fetch', () => {})
```

`src/ui/RegistrarSW.tsx`:

```tsx
'use client'

import { useEffect } from 'react'

export function RegistrarSW() {
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  return null
}
```

- [ ] **Step 4: Ligar tudo no layout raiz**

Em `src/app/layout.tsx`, acrescentar ao `metadata` e ao corpo:

```tsx
export const metadata: Metadata = {
  title: 'AplicaWeb',
  description: 'Acompanhe suas aplicações de Mounjaro, o rodízio dos locais e seu progresso.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'AplicaWeb', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#EEF0EC' },
    { media: '(prefers-color-scheme: dark)', color: '#101E22' },
  ],
}
```

Importar `Viewport` de `next` junto de `Metadata`, importar `RegistrarSW` de `@/ui/RegistrarSW` e renderizar `<RegistrarSW />` logo depois de `{children}` dentro do `<body>`.

- [ ] **Step 5: Rodar a suíte inteira e o build**

```bash
npm test
npm run build
```

Expected: todos os testes passam e o build termina sem erro de tipo. Erro de tipo no build é falha da tarefa, não aviso.

- [ ] **Step 6: Escrever o LEIAME**

`LEIAME.md`:

```markdown
# AplicaWeb

Acompanhamento de aplicações de Mounjaro: registro de doses, rodízio dos locais,
próxima dose e progresso de peso.

## Rodar localmente

1. `npm install`
2. Copiar `.env.local.exemplo` para `.env.local` e preencher `DATABASE_URL`,
   `ADMIN_EMAIL` e `ADMIN_SENHA`.
3. `npx prisma migrate dev`
4. `npm run db:seed` — cria o administrador com senha temporária.
5. `npm run dev`

## Testes

`npm test`

A lógica de negócio fica em `src/dominio/` como funções puras e é onde estão os
testes que importam: ciclo da dose, rodízio dos locais e cálculos de peso.

## Publicar

O deploy é na Vercel. Configurar as variáveis `DATABASE_URL`, `ADMIN_EMAIL` e
`ADMIN_SENHA` no painel do projeto. Rodar o seed uma única vez contra o banco de
produção. Nenhuma credencial vai para o repositório.
```

- [ ] **Step 7: Publicar**

```bash
npx vercel
```

Seguir o assistente, apontar para o projeto, e no painel da Vercel cadastrar `DATABASE_URL` (a mesma string da Neon), `ADMIN_EMAIL` e `ADMIN_SENHA`. Rodar `npx vercel --prod` para a versão final.

- [ ] **Step 8: Verificar no celular**

Abrir a URL de produção no celular, entrar, trocar a senha, e usar "Adicionar à tela de início".
Expected: o app abre sem barra de endereços, com a navegação embaixo, no tema do aparelho. Registrar uma aplicação no celular e conferir que ela aparece no PC, e vice-versa.

- [ ] **Step 9: Commit**

```bash
git add -A
git commit -m "feat: instalacao como app no celular e instrucoes de publicacao"
```

---

## Autorrevisão do plano

**Cobertura do spec.** Cada seção do spec tem tarefa: modelo de dados (5), regras de ciclo, rodízio e peso (2, 3, 4), telas Início (12), Registrar (13), Histórico com edição e exclusão (14), Lançar histórico (15), Progresso (16), Ajustes (17), Troca obrigatória de senha (7), Admin (18), navegação e tema (9), identidade visual (9, 10, 11), segurança (6, 7, 8, 18), erros em português (13, 17, 18), testes (todas), instalação no celular (19).

**Um item do spec que virou decisão explícita aqui:** o spec diz que o descanso é calculado numa data de referência. Em `/inicio` a referência é a data da próxima dose; em `/registrar` é a data sendo registrada; em `/historico/[id]` é a data da aplicação editada, ignorando ela própria. Estão nas tarefas 12, 13 e 14.

**Fora do escopo, confirmado:** notificação push, exportação, importação por arquivo, efeitos colaterais, foto do local, outros medicamentos. Nenhuma tarefa os toca.
