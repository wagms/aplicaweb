import { prisma } from './prisma'
import type { AplicacaoRegistro, PesagemRegistro } from '@/dominio/tipos'

export type AplicacaoDetalhada = AplicacaoRegistro & {
  localNome: string
  observacao: string | null
  pesoKg: number | null
}

export type DadosAplicacao = {
  localId: string
  aplicadaEm: Date
  doseMg: number
  observacao: string | null
  pesoKg: number | null
}

export async function listarAplicacoes(usuarioId: string): Promise<AplicacaoRegistro[]> {
  const registros = await prisma.aplicacao.findMany({
    where: { usuarioId },
    orderBy: { aplicadaEm: 'desc' },
  })

  return registros.map(({ id, localId, aplicadaEm, doseMg }) => ({
    id,
    localId,
    aplicadaEm,
    doseMg,
  }))
}

export async function listarAplicacoesDetalhadas(
  usuarioId: string,
): Promise<AplicacaoDetalhada[]> {
  const registros = await prisma.aplicacao.findMany({
    where: { usuarioId },
    orderBy: { aplicadaEm: 'desc' },
    include: { local: true, pesagem: true },
  })

  return registros.map((registro) => ({
    id: registro.id,
    localId: registro.localId,
    aplicadaEm: registro.aplicadaEm,
    doseMg: registro.doseMg,
    localNome: registro.local.nome,
    observacao: registro.observacao,
    pesoKg: registro.pesagem?.pesoKg ?? null,
  }))
}

export async function criarAplicacao(
  usuarioId: string,
  dados: DadosAplicacao,
): Promise<void> {
  const local = await prisma.local.findFirst({
    where: { id: dados.localId, usuarioId },
    select: { id: true },
  })

  if (!local) throw new Error('Local não encontrado.')

  await prisma.aplicacao.create({
    data: {
      usuarioId,
      localId: dados.localId,
      aplicadaEm: dados.aplicadaEm,
      doseMg: dados.doseMg,
      observacao: dados.observacao,
      ...(dados.pesoKg === null
        ? {}
        : {
            pesagem: {
              create: { usuarioId, medidaEm: dados.aplicadaEm, pesoKg: dados.pesoKg },
            },
          }),
    },
  })
}

export async function atualizarAplicacao(
  usuarioId: string,
  id: string,
  dados: DadosAplicacao,
): Promise<void> {
  const atual = await prisma.aplicacao.findFirst({
    where: { id, usuarioId },
    include: { pesagem: true },
  })

  if (!atual) throw new Error('Aplicação não encontrada.')

  const local = await prisma.local.findFirst({
    where: { id: dados.localId, usuarioId },
    select: { id: true },
  })

  if (!local) throw new Error('Local não encontrado.')

  await prisma.$transaction(async (tx) => {
    await tx.aplicacao.update({
      where: { id },
      data: {
        localId: dados.localId,
        aplicadaEm: dados.aplicadaEm,
        doseMg: dados.doseMg,
        observacao: dados.observacao,
      },
    })

    if (dados.pesoKg === null && atual.pesagem) {
      await tx.pesagem.delete({ where: { id: atual.pesagem.id } })
    } else if (dados.pesoKg !== null && atual.pesagem) {
      await tx.pesagem.update({
        where: { id: atual.pesagem.id },
        data: { pesoKg: dados.pesoKg, medidaEm: dados.aplicadaEm },
      })
    } else if (dados.pesoKg !== null) {
      await tx.pesagem.create({
        data: { usuarioId, aplicacaoId: id, medidaEm: dados.aplicadaEm, pesoKg: dados.pesoKg },
      })
    }
  })
}

export async function excluirAplicacao(usuarioId: string, id: string): Promise<void> {
  await prisma.aplicacao.deleteMany({ where: { id, usuarioId } })
}

export async function listarPesagens(usuarioId: string): Promise<PesagemRegistro[]> {
  const registros = await prisma.pesagem.findMany({
    where: { usuarioId },
    orderBy: { medidaEm: 'asc' },
  })

  return registros.map(({ medidaEm, pesoKg }) => ({ medidaEm, pesoKg }))
}
