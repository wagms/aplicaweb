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

type SessaoParaValidar = {
  expiraEm: Date
  usuario: { ativo: boolean }
} | null

/** Uma sessão só vale se existir, não estiver expirada e o usuário ainda estiver ativo. */
export function sessaoValida(sessao: SessaoParaValidar, agora: Date): boolean {
  if (!sessao) return false
  if (sessao.expiraEm < agora) return false
  if (!sessao.usuario.ativo) return false
  return true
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

  // `select` explícito em vez de `include`: assim o hash da senha não é
  // carregado para a memória a cada leitura de sessão, que é toda requisição.
  const sessao = await prisma.sessao.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiraEm: true,
      usuario: {
        select: {
          id: true,
          nome: true,
          email: true,
          papel: true,
          precisaTrocarSenha: true,
          ativo: true,
        },
      },
    },
  })

  if (!sessao || !sessaoValida(sessao, new Date())) return null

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
