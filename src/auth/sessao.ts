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
