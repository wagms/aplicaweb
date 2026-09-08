# AplicaWeb

App web pessoal para acompanhar aplicações de Mounjaro: registro de doses, rodízio dos locais de aplicação, cálculo da próxima dose e do próximo local, e progresso de peso rumo a uma meta. Usado no celular (instalável como PWA) e no PC. Contas são criadas apenas pelo administrador — não existe cadastro público.

**Documentos que mandam neste projeto:**

- Spec (a autoridade): `docs/superpowers/specs/2026-09-06-aplicaweb-mounjaro-design.md`
- Plano de implementação, 19 tarefas: `docs/superpowers/plans/2026-09-07-aplicaweb.md`

Em qualquer conflito, o spec vence o plano, e o plano vence o código já escrito.

## Onde o trabalho está (08/09/2026)

**As 19 tarefas do plano estão concluídas e revisadas**, mais uma tarefa 18.5 que o plano não previa: o momento animado, que o spec exige e nenhuma das 19 entregava. O trabalho vive em `master`; a branch `implementacao` foi fundida e apagada.

- **131 testes verdes**, saída limpa, `npm run build` sem erro.
- Repositório: **github.com/wagms/aplicaweb**, privado.
- Em produção na Vercel: **https://aplicaweb-kappa.vercel.app**

A revisão ampla final foi feita por três revisores em paralelo — segurança e dados, domínio e testes, telas e spec. O domínio passou sem nenhum achado Critical ou Important. Tudo que os outros dois acharam foi corrigido ou está registrado como adiado no ledger.

## O que ainda está aberto

1. **A Vercel precisa da variável `DATABASE_URL`** no painel do projeto, marcada para Production, seguida de Redeploy — variável só entra em vigor em deploy novo. Sem ela o login responde "Não foi possível falar com o banco de dados": a página estática renderiza, mas nenhuma consulta funciona. `ADMIN_EMAIL` e `ADMIN_SENHA` **não** precisam ir para a Vercel — só `prisma/seed.ts` as lê, e o seed roda na máquina do Wagner.
2. Achados Minor adiados, todos no ledger com o motivo de cada adiamento.

## Configuração local

`.env.local` na raiz, não versionado (coberto pelo `.gitignore`), com `DATABASE_URL`, `ADMIN_EMAIL` e `ADMIN_SENHA`. O modelo está em `.env.local.exemplo`. A senha do administrador é temporária de propósito: o seed marca `precisaTrocarSenha` e o primeiro login leva direto para a troca. No banco fica só o hash Argon2.

## O ledger

O plano foi executado com a skill **superpowers:subagent-driven-development**. O registro completo — progresso, rulings tomados e achados adiados — está em:

```
.superpowers/sdd/2026-09-07-aplicaweb/progress.md
```

Ele não é versionado (`.superpowers/` está no `.gitignore`), mas é o mapa de recuperação: as linhas `Ruling:` registram decisões já tomadas, que não devem ser reabertas sem motivo novo.

## Decisões que o código não conta sozinho

Rulings que valem e não estão no plano original:

1. **Nada de tipo ou constante exportado de arquivo `'use server'`.** Um módulo de server action só exporta funções assíncronas. Por isso o schema Zod mora em `src/app/(app)/registrar/esquema.ts`, `EstadoPreferencias` em `Preferencias.tsx` e `EstadoConta` em `src/app/admin/estado.ts`.
2. **`listarLocais` devolve `LocalComEstado = LocalRegistro & { ativo: boolean }`.** Sem isso a tela de Ajustes não tem como marcar corretamente o checkbox "Em uso" — o código original do plano mostraria todo local como ativo.
3. **`lerConfiguracaoAtual` não existe.** O plano a exportava e nenhuma tela a chamava.
4. **O teste de escopo por usuário lê o argumento da própria chamada**, não uma janela de caracteres — a janela antiga aceitava a palavra `usuarioId` vinda de um comentário vizinho. Ele cobre também as escritas via `tx` dentro de `$transaction`, exigindo leitura anterior filtrada por `usuarioId` na mesma função.
5. **O teste de guarda do admin exige `await exigirAdmin()` como a PRIMEIRA espera do corpo**, em vez de comparar com uma lista fixa de nomes de escrita — uma ação nova que escrevesse por outro caminho escapava da lista em silêncio.
6. **`trocarSenha` exige a senha atual sempre**, inclusive na troca obrigatória, e grava a senha nova junto com a queda de todas as sessões do usuário **na mesma transação**. Separadas, uma falha no meio deixaria a senha trocada com as sessões antigas vivas.
7. **O âmbar do tema claro é `#A2571A`, não `#B5651D`.** O anterior dava 3,78:1 sobre o fundo claro, abaixo dos 4,5:1 que o WCAG AA exige para texto — e o tom é usado como texto. O spec foi atualizado.
8. **A navegação tem cinco itens, não os quatro do spec original.** Sem `Histórico` na barra a tela não tem como ser alcançada. O spec foi atualizado.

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

Direção **"Semana"** (spec, seção 6): a dose é semanal, então a régua de sete dias é a espinha da tela inicial. Chão quente, sinal frio; o tema escuro é o principal.

- **Um único momento animado** no app inteiro: ao salvar uma aplicação, o trilho do ciclo reinicia. Só roda na volta de `/registrar`, disparado pelo `?salvo=1` na URL. Fora disso, sem animação de entrada em cartões e sem transição em hover.
- **O mapa do corpo foi removido** em 08/09/2026, a pedido do Wagner. Não recriar: a lista de locais com o descanso de cada um já diz o que ele dizia.
- **Âmbar** (`#98510F` claro / `#E39A4E` escuro) é exclusivo de "local ainda não descansou o mínimo" — nenhum outro uso. Ele foi recalibrado junto com a paleta; sobre o fundo claro novo o valor antigo caía abaixo do AA.
- **Tipografia:** Familjen Grotesk em números e títulos, Public Sans em texto — o sistema é todo sem serifa. Não reintroduzir serifada. Nunca caixa alta espaçada como rótulo.
- **Uma largura de coluna só** (`--largura-coluna`): cartão, formulário e parágrafo param na mesma borda.
- **Nenhum controle nativo aparente:** doses são um seletor segmentado, "Em uso" é um interruptor, `select` tem seta própria, `:-webkit-autofill` é estilizado.

## Comandos

```bash
npm run dev          # servidor de desenvolvimento
npm test             # suíte completa (Vitest)
npm run build        # build de produção — erro de tipo aqui é falha, não aviso
npm run db:migrate   # migração do Prisma
npm run db:seed      # cria o administrador
```

## Estrutura

```
src/
  dominio/   funções puras: datas, ciclo, rodizio, peso, tipos
  dados/     consultas Prisma, sempre por usuarioId
  auth/      senha Argon2, sessão em cookie, guardas de papel
  app/       rotas e telas
  ui/        régua da semana, trilho do ciclo, gráfico, formatação
prisma/      schema.prisma, seed.ts
public/      manifest.json, sw.js, ícones do PWA
```
