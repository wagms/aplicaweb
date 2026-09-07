import { PrismaPg } from '@prisma/adapter-pg'
import { hashSenha } from '../src/auth/senha'
import { PrismaClient, type Zona } from '@gerado/prisma/client'

const adaptador = new PrismaPg({ connectionString: process.env.DATABASE_URL })
const prisma = new PrismaClient({ adapter: adaptador })

const LOCAIS_PADRAO: { nome: string; zona: Zona; ordem: number }[] = [
  { nome: 'Abdômen esquerdo', zona: 'ABDOMEN_ESQ', ordem: 1 },
  { nome: 'Abdômen direito', zona: 'ABDOMEN_DIR', ordem: 2 },
  { nome: 'Coxa esquerda', zona: 'COXA_ESQ', ordem: 3 },
  { nome: 'Coxa direita', zona: 'COXA_DIR', ordem: 4 },
  { nome: 'Braço esquerdo', zona: 'BRACO_ESQ', ordem: 5 },
]

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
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
      senhaHash: await hashSenha(senha),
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
