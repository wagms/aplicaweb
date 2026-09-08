'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { exigirUsuario } from '@/auth/guarda'
import { criarAplicacao } from '@/dados/aplicacoes'
import { deTextoLocal } from '@/dominio/datas'
import type { EstadoFormulario } from '@/ui/FormularioAplicacao'
import { esquemaAplicacao } from './esquema'

export async function salvarAplicacao(
  _anterior: EstadoFormulario,
  dados: FormData,
): Promise<EstadoFormulario> {
  const usuario = await exigirUsuario()

  const analise = esquemaAplicacao.safeParse({
    aplicadaEm: dados.get('aplicadaEm'),
    doseMg: dados.get('doseMg'),
    localId: dados.get('localId'),
    observacao: dados.get('observacao') ?? '',
    pesoKg: dados.get('pesoKg') ?? '',
  })

  if (!analise.success) {
    return { erro: analise.error.issues[0].message }
  }

  const aplicadaEm = deTextoLocal(analise.data.aplicadaEm)

  if (aplicadaEm.getTime() > Date.now() + 60_000) {
    return { erro: 'Escolha uma data que não seja no futuro.' }
  }

  await criarAplicacao(usuario.id, {
    localId: analise.data.localId,
    aplicadaEm,
    doseMg: analise.data.doseMg,
    observacao: analise.data.observacao || null,
    pesoKg: analise.data.pesoKg,
  })

  revalidatePath('/inicio')
  revalidatePath('/historico')
  revalidatePath('/progresso')
  // Marca a volta de um salvamento: é o que faz o trilho reiniciar na tela
  // inicial, o único movimento do app.
  redirect('/inicio?salvo=1')
}
