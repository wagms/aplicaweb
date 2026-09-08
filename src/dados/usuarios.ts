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
