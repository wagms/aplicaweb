import { config } from 'dotenv'
import { defineConfig } from 'prisma/config'

config({ path: '.env.local', quiet: true })

// A CLI do Prisma conecta pelo pooler de sessão (DIRECT_URL, porta 5432):
// migração precisa de advisory lock, que não sobrevive ao pooler de transação.
// A aplicação não lê este arquivo — ela monta a própria conexão pelo pooler de
// transação (DATABASE_URL, 6543) em src/dados/prisma.ts, via @prisma/adapter-pg.
export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'tsx --env-file=.env.local prisma/seed.ts',
  },
  datasource: {
    url: process.env.DIRECT_URL,
  },
})
