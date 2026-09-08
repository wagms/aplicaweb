'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { criarAplicacao } from '@/dados/aplicacoes'
import { deTextoLocal } from '@/dominio/datas'
import { esquemaAplicacao } from '@/app/(app)/registrar/esquema'
import type { EstadoFormulario } from '@/ui/FormularioAplicacao'

export async function salvarLancamento(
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

  if (!analise.success) return { erro: analise.error.issues[0].message }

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

  // O contador vem da URL e do FormData — entrada não confiável. catch(0) garante um número
  // inteiro não negativo mesmo se alguém adulterar o campo oculto ou a query string.
  const lancadas = z.coerce.number().int().min(0).catch(0).parse(dados.get('lancadas'))

  revalidatePath('/inicio')
  revalidatePath('/historico')
  revalidatePath('/progresso')
  redirect(`/historico/lancar?lancadas=${lancadas + 1}`)
}
