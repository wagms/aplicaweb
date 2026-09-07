import { prisma } from './prisma'
import type { LocalRegistro, Zona } from '@/dominio/tipos'

export type LocalComEstado = LocalRegistro & { ativo: boolean }

export async function listarLocais(
  usuarioId: string,
  incluirInativos = false,
): Promise<LocalComEstado[]> {
  const registros = await prisma.local.findMany({
    where: { usuarioId, ...(incluirInativos ? {} : { ativo: true }) },
    orderBy: { ordem: 'asc' },
  })

  return registros.map(({ id, nome, zona, ordem, ativo }) => ({ id, nome, zona, ordem, ativo }))
}

export async function criarLocal(
  usuarioId: string,
  dados: { nome: string; zona: Zona },
): Promise<void> {
  const ultimo = await prisma.local.findFirst({
    where: { usuarioId },
    orderBy: { ordem: 'desc' },
    select: { ordem: true },
  })

  await prisma.local.create({
    data: { usuarioId, nome: dados.nome, zona: dados.zona, ordem: (ultimo?.ordem ?? 0) + 1 },
  })
}

export async function atualizarLocal(
  usuarioId: string,
  localId: string,
  dados: { nome: string; zona: Zona; ativo: boolean },
): Promise<void> {
  // updateMany com usuarioId no where: id de outro dono simplesmente não casa.
  await prisma.local.updateMany({
    where: { id: localId, usuarioId },
    data: dados,
  })
}
