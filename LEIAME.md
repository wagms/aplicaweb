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
