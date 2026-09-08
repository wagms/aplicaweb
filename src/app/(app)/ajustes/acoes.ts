'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { salvarConfiguracao } from '@/dados/configuracao'
import { atualizarLocal, criarLocal } from '@/dados/locais'
import type { EstadoPreferencias } from './Preferencias'

const ZONAS = [
  'BRACO_ESQ',
  'BRACO_DIR',
  'ABDOMEN_ESQ',
  'ABDOMEN_DIR',
  'COXA_ESQ',
  'COXA_DIR',
] as const

const numeroOpcional = z
  .union([z.literal(''), z.coerce.number().positive('Informe um peso maior que zero.')])
  .transform((valor) => (valor === '' ? null : valor))

const esquemaPreferencias = z.object({
  frequenciaDias: z.coerce
    .number()
    .int()
    .min(1, 'A frequência precisa ser de pelo menos 1 dia.')
    .max(90, 'A frequência não pode passar de 90 dias.'),
  descansoMinimoDias: z.coerce
    .number()
    .int()
    .min(1, 'O descanso mínimo precisa ser de pelo menos 1 dia.')
    .max(365, 'O descanso mínimo não pode passar de 365 dias.'),
  pesoInicialKg: numeroOpcional,
  pesoMetaKg: numeroOpcional,
})

export async function salvarPreferencias(
  _anterior: EstadoPreferencias,
  dados: FormData,
): Promise<EstadoPreferencias> {
  const usuario = await exigirUsuario()

  const analise = esquemaPreferencias.safeParse({
    frequenciaDias: dados.get('frequenciaDias'),
    descansoMinimoDias: dados.get('descansoMinimoDias'),
    pesoInicialKg: dados.get('pesoInicialKg') ?? '',
    pesoMetaKg: dados.get('pesoMetaKg') ?? '',
  })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  const { pesoInicialKg, pesoMetaKg } = analise.data
  if (pesoInicialKg !== null && pesoMetaKg !== null && pesoMetaKg >= pesoInicialKg) {
    return { erro: 'A meta precisa ser menor que o peso inicial.' }
  }

  await salvarConfiguracao(usuario.id, analise.data)
  revalidatePath('/inicio')
  revalidatePath('/progresso')
  return { salvo: true }
}

const esquemaLocal = z.object({
  nome: z.string().trim().min(2, 'Dê um nome ao local.').max(60),
  zona: z.enum(ZONAS),
})

export async function adicionarLocal(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario()
  const analise = esquemaLocal.safeParse({ nome: dados.get('nome'), zona: dados.get('zona') })
  if (!analise.success) return

  await criarLocal(usuario.id, analise.data)
  revalidatePath('/ajustes')
  revalidatePath('/inicio')
}

export async function salvarLocal(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario()
  const id = z.string().min(1).safeParse(dados.get('id'))
  const analise = esquemaLocal.safeParse({ nome: dados.get('nome'), zona: dados.get('zona') })
  if (!id.success || !analise.success) return

  await atualizarLocal(usuario.id, id.data, {
    ...analise.data,
    ativo: dados.get('ativo') === 'on',
  })

  revalidatePath('/ajustes')
  revalidatePath('/inicio')
}
