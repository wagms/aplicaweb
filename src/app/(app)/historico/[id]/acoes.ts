'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { atualizarAplicacao, excluirAplicacao } from '@/dados/aplicacoes'
import { deTextoLocal } from '@/dominio/datas'
import { esquemaAplicacao } from '@/app/(app)/registrar/esquema'
import type { EstadoFormulario } from '@/ui/FormularioAplicacao'

function revalidarTudo() {
  revalidatePath('/inicio')
  revalidatePath('/historico')
  revalidatePath('/progresso')
}

export async function atualizarAplicacaoAcao(
  _anterior: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const usuario = await exigirUsuario()

  const id = z.string().min(1).safeParse(dados.get('id'))
  if (!id.success) return { erro: 'Aplicação não encontrada.' }

  const analise = esquemaAplicacao.safeParse({
    aplicadaEm: dados.get('aplicadaEm'),
    doseMg: dados.get('doseMg'),
    localId: dados.get('localId'),
    observacao: dados.get('observacao') ?? '',
    pesoKg: dados.get('pesoKg') ?? '',
  })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  const aplicadaEm = deTextoLocal(analise.data.aplicadaEm)
  if (aplicadaEm.getTime() > Date.now() + 60_000) {
    return { erro: 'Escolha uma data que não seja no futuro.' }
  }

  try {
    await atualizarAplicacao(usuario.id, id.data, {
      localId: analise.data.localId,
      aplicadaEm,
      doseMg: analise.data.doseMg,
      observacao: analise.data.observacao || null,
      pesoKg: analise.data.pesoKg,
    })
  } catch {
    return { erro: 'Aplicação não encontrada.' }
  }

  revalidarTudo()
  redirect('/historico')
}

export async function excluirAplicacaoAcao(dados: FormData): Promise<void> {
  const usuario = await exigirUsuario()
  const id = z.string().min(1).safeParse(dados.get('id'))
  if (!id.success) redirect('/historico')

  await excluirAplicacao(usuario.id, id.data)
  revalidarTudo()
  redirect('/historico')
}
