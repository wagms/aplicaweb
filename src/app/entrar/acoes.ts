'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/dados/prisma'
import { verificarSenha } from '@/auth/senha'
import { criarSessao } from '@/auth/sessao'

const esquema = z.object({
  email: z.string().trim().toLowerCase().email('Digite um e-mail válido.'),
  senha: z.string().min(1, 'Digite sua senha.'),
})

export type EstadoLogin = { erro?: string }

export async function entrar(
  _anterior: EstadoLogin,
  dados: FormData,
): Promise<EstadoLogin> {
  const analise = esquema.safeParse({
    email: dados.get('email'),
    senha: dados.get('senha'),
  })

  if (!analise.success) {
    return { erro: analise.error.issues[0].message }
  }

  const usuario = await prisma.usuario.findUnique({
    where: { email: analise.data.email },
  })

  const senhaConfere =
    usuario !== null && (await verificarSenha(usuario.senhaHash, analise.data.senha))

  // Mesma mensagem para e-mail inexistente e senha errada: não revela quem tem conta.
  if (!usuario || !senhaConfere) {
    return { erro: 'E-mail ou senha não conferem.' }
  }

  if (!usuario.ativo) {
    return { erro: 'Esta conta está desativada. Fale com o administrador.' }
  }

  await criarSessao(usuario.id)
  redirect(usuario.precisaTrocarSenha ? '/trocar-senha' : '/inicio')
}
