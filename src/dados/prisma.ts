import { PrismaPg } from '@prisma/adapter-pg'
import { PrismaClient } from '@gerado/prisma/client'

const globalParaPrisma = globalThis as unknown as { prisma?: PrismaClient }

const adaptador = new PrismaPg({ connectionString: process.env.DATABASE_URL })

export const prisma = globalParaPrisma.prisma ?? new PrismaClient({ adapter: adaptador })

if (process.env.NODE_ENV !== 'production') globalParaPrisma.prisma = prisma
