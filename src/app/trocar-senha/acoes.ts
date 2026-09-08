'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/dados/prisma'
import { lerSessao, criarSessao } from '@/auth/sessao'
import { hashSenha, verificarSenha } from '@/auth/senha'

const esquema = z
  .object({
    senhaAtual: z.string('Digite sua senha atual.').min(1, 'Digite sua senha atual.'),
    senha: z.string('Digite a nova senha.').min(8, 'A senha precisa de pelo menos 8 caracteres.'),
    confirmacao: z.string('Repita a nova senha.'),
  })
  .refine((dados) => dados.senha === dados.confirmacao, {
    message: 'As duas senhas não são iguais.',
    path: ['confirmacao'],
  })

export type EstadoTroca = { erro?: string }

export async function trocarSenha(
  _anterior: EstadoTroca,
  dados: FormData,
): Promise<EstadoTroca> {
  // Não usa exigirUsuario aqui: quem tem precisaTrocarSenha seria redirecionado
  // de volta para esta mesma tela, criando um laço infinito.
  const sessao = await lerSessao()
  if (!sessao) redirect('/entrar')

  const analise = esquema.safeParse({
    senha: dados.get('senha'),
    confirmacao: dados.get('confirmacao'),
    senhaAtual: dados.get('senhaAtual'),
  })

  if (!analise.success) {
    return { erro: analise.error.issues[0].message }
  }

  const usuario = await prisma.usuario.findUniqueOrThrow({ where: { id: sessao.id } })

  // A senha atual é exigida sempre, inclusive na troca obrigatória: quem acabou
  // de entrar digitou a temporária há segundos, e um caminho único é um ramo a
  // menos. Sem isso, um cookie roubado troca a senha e toma a conta.
  if (!(await verificarSenha(usuario.senhaHash, analise.data.senhaAtual))) {
    return { erro: 'Senha atual incorreta.' }
  }

  if (analise.data.senha === analise.data.senhaAtual) {
    return { erro: 'Escolha uma senha diferente da atual.' }
  }

  const senhaHash = await hashSenha(analise.data.senha)

  // Rotação: toda sessão do usuário cai junto com a gravação da senha nova, na
  // MESMA transação. Separadas, uma falha no meio deixaria a senha trocada com
  // as sessões antigas vivas — que é exatamente o cenário que a rotação existe
  // para fechar.
  await prisma.$transaction([
    prisma.usuario.update({
      where: { id: sessao.id },
      data: { senhaHash, precisaTrocarSenha: false },
    }),
    prisma.sessao.deleteMany({ where: { usuarioId: sessao.id } }),
  ])

  try {
    await criarSessao(sessao.id)
  } catch {
    // A senha já está trocada e o cookie deste navegador já não vale. Mandar
    // para o login é o estado recuperável: basta entrar com a senha nova.
    redirect('/entrar')
  }

  redirect('/inicio')
}
