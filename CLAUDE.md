# AplicaWeb

App web pessoal para acompanhar aplicações de Mounjaro: registro de doses, rodízio dos locais de aplicação, cálculo da próxima dose e do próximo local, e progresso de peso rumo a uma meta. Usado no celular (instalável como PWA) e no PC. Contas são criadas apenas pelo administrador — não existe cadastro público.

**Documentos que mandam neste projeto:**

- Spec (a autoridade): `docs/superpowers/specs/2026-09-06-aplicaweb-mounjaro-design.md`
- Plano de implementação, 19 tarefas: `docs/superpowers/plans/2026-09-07-aplicaweb.md`

Em qualquer conflito, o spec vence o plano, e o plano vence o código já escrito.

## Onde o trabalho está (07/09/2026)

Branch de trabalho: **`implementacao`** (a partir de `e6cd5ed` em `master`). `master` só tem os documentos.

**Tasks 1 a 4 concluídas e revisadas.** 40 testes verdes, saída limpa, sem avisos.

| Task | O que entregou | Commit |
|---|---|---|
| 1 | Esqueleto Next.js 15 + TypeScript + Vitest, `.gitignore` protegendo segredos | `717e713`, `f1a65ec` |
| 2 | `src/dominio/datas.ts` e `src/dominio/ciclo.ts` — datas no fuso de Brasília, próxima dose, estado do trilho | `1c6d401` |
| 3 | `src/dominio/rodizio.ts` — descanso por local, elegibilidade, próximo local | `26ec7ae` |
| 4 | `src/dominio/peso.ts` — perda na semana, perda total, progresso da meta | `bd9b4f7` |

Todo o domínio puro está pronto: funções sem banco e sem React, que é onde mora tudo que pode dar errado de verdade.

## O próximo passo, exato

**Task 5 — banco de dados, esquema e seed do administrador.** Está bloqueada esperando uma credencial que só o Wagner pode criar.

Para desbloquear:

1. Wagner cria um projeto Postgres gratuito na **Neon** (ou outro provedor; se não for Postgres, muda o `provider` no `schema.prisma`).
2. Ele fornece a connection string.
3. Criar `.env.local` na raiz — **não versionado**, já coberto pelo `.gitignore`:

```
DATABASE_URL="<string de conexão>"
ADMIN_EMAIL="wagnergomesjunior45@gmail.com"
ADMIN_SENHA="admin123"
```

`ADMIN_SENHA` é temporária de propósito: o seed marca `precisaTrocarSenha`, e o primeiro login leva direto para a troca. No banco fica só o hash Argon2.

Depois disso, seguir o plano da Task 5 em diante, na ordem. Nenhuma tarefa da 5 à 19 pode rodar antes da 5 — todas dependem do banco, direta ou indiretamente.

## Como retomar a execução

O plano está sendo executado com a skill **superpowers:subagent-driven-development**: um subagente implementador por tarefa, uma revisão de tarefa depois de cada uma, e uma revisão ampla no fim.

O ledger com todo o progresso, os rulings tomados e os achados adiados está em:

```
.superpowers/sdd/2026-09-07-aplicaweb/progress.md
```

**Leia o ledger antes de qualquer coisa.** Ele é o mapa de recuperação: linhas `Task <N>: complete` marcam tarefas prontas que não devem ser redespachadas, e as linhas `Ruling:` registram decisões já tomadas que não devem ser reabertas sem motivo.

## Decisões que o código não conta sozinho

Cinco rulings do preflight já valem e não estão no plano original:

1. **O trabalho corre na branch `implementacao`, não num worktree.** O repositório é novo e um worktree dentro do OneDrive dobraria a sincronização de `node_modules`.
2. **`esquemaAplicacao` não pode morar em arquivo `'use server'`.** Um módulo de server action só exporta funções assíncronas; o schema Zod vive em `src/app/(app)/registrar/esquema.ts`, importado pelos três arquivos de ação que o usam.
3. **`listarLocais` devolve `LocalComEstado = LocalRegistro & { ativo: boolean }`.** Sem isso a tela de Ajustes não tem como marcar corretamente o checkbox "Em uso" — o código original do plano mostraria todo local como ativo.
4. **`lerConfiguracaoAtual` não será escrita.** O plano a exporta na Task 17 e nenhuma tela a chama.
5. **O teste de escopo por usuário checa proximidade, não formatação.** Toda ocorrência de `prisma.<modelo>.<método>(` precisa ter `usuarioId` nos 400 caracteres seguintes — o regex original do plano dependia da indentação do Prettier.

Além disso, a Task 1 renomeou `vitest.config.ts` para **`vitest.config.mts`** (com `import.meta.dirname` no lugar de `__dirname`) para eliminar um aviso do config loader. Não recriar o arquivo `.ts`.

## Convenções obrigatórias

Valem para todo código novo, em qualquer tarefa:

- **Português em tudo:** identificadores, comentários, descrições de teste, texto de interface, mensagens de erro, nomes de rota. Sem mistura com inglês.
- **Fuso:** `America/Sao_Paulo`. Timestamps gravados em UTC. Toda diferença em dias passa por `diasEntre` de `src/dominio/datas.ts`, que conta dias-calendário no fuso — **nunca** subtrair milissegundos.
- **Sinal dos pesos:** positivo significa peso perdido, negativo significa ganho. O mesmo sinal no domínio e na tela.
- **Data de referência:** o rodízio nunca avalia "hoje" implicitamente. `estadoLocais` recebe a data em que a elegibilidade é medida — a da próxima dose na tela inicial, a que está sendo registrada no formulário, a da própria aplicação quando se edita.
- **Escopo por usuário:** toda consulta filtra por `usuarioId` da sessão. Nenhuma rota aceita id de usuário vindo do cliente. Rotas de admin verificam o papel no servidor, não só escondem o botão.
- **Segredos:** nenhuma credencial em arquivo versionado, nunca.
- **TDD:** todo passo de implementação nasce de um teste que falha primeiro, com evidência RED e GREEN no relatório da tarefa.
- **Saída de teste limpa:** aviso em saída de teste é defeito, não ruído aceitável.

### Visual

Um único momento animado no app inteiro (salvar aplicação). Sem animação de entrada em cartões nem transição em hover. Âmbar (`#B5651D` claro / `#E39A4E` escuro) é exclusivo de "local ainda não descansou o mínimo" — nenhum outro uso. Tipografia: Bricolage Grotesque em números e títulos, Archivo em texto. Nunca caixa alta espaçada como rótulo.

## Comandos

```bash
npm run dev          # servidor de desenvolvimento
npm test             # suíte completa (Vitest)
npm run build        # build de produção — erro de tipo aqui é falha, não aviso
npm run db:migrate   # migração do Prisma (a partir da Task 5)
npm run db:seed      # cria o administrador (a partir da Task 5)
```

## Estrutura

```
src/
  dominio/   funções puras: datas, ciclo, rodizio, peso, tipos   [PRONTO]
  dados/     consultas Prisma, sempre por usuarioId              [Task 8]
  auth/      senha Argon2, sessão em cookie, guardas de papel    [Tasks 6-7]
  app/       rotas e telas                                       [Tasks 9-18]
  ui/        trilho do ciclo, mapa do corpo, gráfico, formatação [Tasks 9-11,13,16]
prisma/      schema.prisma, seed.ts                              [Task 5]
```
