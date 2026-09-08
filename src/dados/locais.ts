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

/**
 * Apaga um local, mas só quando ele nunca foi usado.
 *
 * `Aplicacao.local` é `onDelete: Restrict` de propósito: um local com
 * aplicações carrega histórico de saúde, e apagá-lo levaria o histórico junto.
 * Quando isso acontece, a resposta diz quantas aplicações existem para a tela
 * poder oferecer desativar em vez de apagar.
 */
export async function apagarLocal(
  usuarioId: string,
  id: string,
): Promise<{ apagado: boolean; aplicacoes: number }> {
  const aplicacoes = await prisma.aplicacao.count({ where: { localId: id, usuarioId } })
  if (aplicacoes > 0) return { apagado: false, aplicacoes }

  const { count } = await prisma.local.deleteMany({ where: { id, usuarioId } })
  return { apagado: count > 0, aplicacoes: 0 }
}
