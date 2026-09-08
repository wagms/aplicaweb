'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { exigirAdmin } from '@/auth/guarda'
import { hashSenha } from '@/auth/senha'
import {
  criarUsuario,
  definirAtivo,
  definirPapel,
  redefinirSenha,
} from '@/dados/usuarios'
import type { EstadoConta } from './estado'

const esquemaConta = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da pessoa.').max(80),
  email: z.string().trim().toLowerCase().email('Digite um e-mail válido.'),
  senha: z.string().min(8, 'A senha temporária precisa de pelo menos 8 caracteres.'),
  papel: z.enum(['ADMIN', 'USUARIO']),
})

export async function criarConta(
  _anterior: EstadoConta,
  dados: FormData,
): Promise<EstadoConta> {
  await exigirAdmin()

  const analise = esquemaConta.safeParse({
    nome: dados.get('nome'),
    email: dados.get('email'),
    senha: dados.get('senha'),
    papel: dados.get('papel'),
  })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  try {
    await criarUsuario({
      nome: analise.data.nome,
      email: analise.data.email,
      senhaHash: await hashSenha(analise.data.senha),
      papel: analise.data.papel,
    })
  } catch {
    return { erro: 'Já existe uma conta com esse e-mail.' }
  }

  revalidatePath('/admin')
  return { aviso: `Conta criada. ${analise.data.nome} troca a senha no primeiro acesso.` }
}

export async function alterarPapel(dados: FormData): Promise<void> {
  const admin = await exigirAdmin()

  const analise = z
    .object({ id: z.string().min(1), papel: z.enum(['ADMIN', 'USUARIO']) })
    .safeParse({ id: dados.get('id'), papel: dados.get('papel') })

  if (!analise.success) return
  // Um admin não se rebaixa sozinho: sem isso, dá para ficar sem nenhum admin.
  if (analise.data.id === admin.id) return

  await definirPapel(analise.data.id, analise.data.papel)
  revalidatePath('/admin')
}

export async function alternarAtivo(dados: FormData): Promise<void> {
  const admin = await exigirAdmin()

  const analise = z
    .object({ id: z.string().min(1), ativo: z.enum(['sim', 'nao']) })
    .safeParse({ id: dados.get('id'), ativo: dados.get('ativo') })

  if (!analise.success) return
  if (analise.data.id === admin.id) return

  await definirAtivo(analise.data.id, analise.data.ativo === 'sim')
  revalidatePath('/admin')
}

export async function resetarSenha(
  _anterior: EstadoConta,
  dados: FormData,
): Promise<EstadoConta> {
  await exigirAdmin()

  const analise = z
    .object({
      id: z.string().min(1),
      senha: z.string().min(8, 'A senha temporária precisa de pelo menos 8 caracteres.'),
    })
    .safeParse({ id: dados.get('id'), senha: dados.get('senha') })

  if (!analise.success) return { erro: analise.error.issues[0].message }

  await redefinirSenha(analise.data.id, await hashSenha(analise.data.senha))
  revalidatePath('/admin')
  return { aviso: 'Senha redefinida. A pessoa troca no próximo acesso.' }
}
