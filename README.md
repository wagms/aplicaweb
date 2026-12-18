# AplicaWeb

Aplicação web para acompanhar o tratamento com Mounjaro: registra cada dose, sugere o próximo local de aplicação respeitando o descanso de cada região, calcula a data da próxima dose e mostra o progresso de peso até a meta.

Foi pensada para o celular (instalável como PWA) e funciona também no desktop. Em produção na Vercel.

**Stack:** Next.js 16 (App Router) · React 19 · TypeScript · PostgreSQL · Prisma 7 · Zod · Vitest · Testing Library

---

## O que ela faz

- **Régua da semana:** a tela inicial gira em torno de uma régua de sete dias que mostra onde o ciclo da dose está.
- **Rodízio de locais:** cada local tem um descanso mínimo configurável (padrão de 28 dias). O app indica quais já descansaram o suficiente e sugere o próximo.
- **Registro de aplicações:** data, dose, local e observação, com peso opcional. Dá para lançar histórico retroativo e editar registros.
- **Progresso de peso:** gráfico e barra de meta, com peso inicial e peso alvo definidos em Ajustes.
- **Contas controladas:** não há cadastro público. O administrador cria as contas e define uma senha temporária que precisa ser trocada no primeiro acesso.
- **Tema claro e escuro**, com contraste ajustado para atender ao WCAG AA.

## Decisões técnicas

Os pontos abaixo são os que mais pesaram no desenho do projeto.

**Regras de negócio isoladas e testadas.** Ciclo da dose, rodízio, semana e cálculos de peso ficam em `src/dominio/` como funções puras, sem acesso a banco ou a framework. É a parte mais coberta por testes, e é onde um erro custaria mais.

**Datas tratadas com rigor.** Os timestamps são gravados em UTC e toda regra de calendário roda no fuso `America/Sao_Paulo`. Toda diferença em dias passa por uma única função que conta dias-calendário. Subtrair milissegundos erra perto da meia-noite e na mudança de horário.

**Segurança no servidor, não na interface.**
- Senhas com **Argon2**. Só o hash vai para o banco.
- Sessões com token aleatório guardado como hash, com expiração.
- Toda consulta filtra pelo usuário da sessão. Nenhuma rota aceita um id de usuário vindo do cliente.
- As rotas de administração checam o papel no servidor. Esconder o botão não basta.
- A troca de senha exige a senha atual e encerra todas as outras sessões na **mesma transação**, para que uma falha no meio não deixe sessões antigas vivas.

**Testes que protegem as regras de segurança.** Além dos testes de domínio, há testes que falham se uma consulta ao banco esquecer o filtro por usuário, ou se uma ação de administrador não verificar o papel antes de qualquer outra coisa.

**Interface com critério.** Um único momento animado, ao salvar uma aplicação. Sem controles nativos aparentes, com seletor segmentado para a dose e interruptor para "Em uso". O texto é todo em português.

## Qualidade

- **144 testes automatizados** em 19 arquivos (domínio, autenticação, acesso a dados e componentes de interface).
- TypeScript estrito, ESLint e build de produção sem erros.
- Desenvolvimento orientado a testes nas regras de negócio, com especificação e plano de implementação versionados em `docs/`.

## Estrutura

```
src/
  app/        rotas e telas (início, registrar, histórico, progresso, ajustes, admin)
  dominio/    regras de negócio puras: ciclo, rodízio, semana, peso, datas
  auth/       senha (Argon2), sessão e guardas de acesso
  dados/      acesso ao banco via Prisma, sempre escopado por usuário
  ui/         componentes de interface
prisma/       schema e migrações
docs/         especificação e plano de implementação
```

## Rodando localmente

Requisitos: Node 22+ e um banco PostgreSQL.

```bash
npm install
cp .env.local.exemplo .env.local   # preencher DATABASE_URL, ADMIN_EMAIL e ADMIN_SENHA
npm run db:migrate
npm run db:seed                    # cria o administrador com senha temporária
npm run dev
```

Testes: `npm test`

## Publicação

Deploy na Vercel. Só a `DATABASE_URL` precisa estar nas variáveis de ambiente do projeto. O seed roda uma única vez, da máquina de quem administra, contra o banco de produção. Nenhuma credencial é versionada.

---

Mais detalhes de uso e de operação em [LEIAME.md](LEIAME.md).

## Licença

Distribuído sob a licença [MIT](LICENSE).
