import { prisma } from './prisma'

export type Configuracao = {
  frequenciaDias: number
  descansoMinimoDias: number
  pesoInicialKg: number | null
  pesoMetaKg: number | null
}

export async function lerConfiguracao(usuarioId: string): Promise<Configuracao> {
  const registro = await prisma.configuracao.upsert({
    where: { usuarioId },
    create: { usuarioId },
    update: {},
  })

  return {
    frequenciaDias: registro.frequenciaDias,
    descansoMinimoDias: registro.descansoMinimoDias,
    pesoInicialKg: registro.pesoInicialKg,
    pesoMetaKg: registro.pesoMetaKg,
  }
}

export async function salvarConfiguracao(
  usuarioId: string,
  dados: Configuracao,
): Promise<void> {
  await prisma.configuracao.upsert({
    where: { usuarioId },
    create: { usuarioId, ...dados },
    update: dados,
  })
}
