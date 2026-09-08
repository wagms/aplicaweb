'use server'

import { redirect } from 'next/navigation'
import { z } from 'zod'
import { prisma } from '@/dados/prisma'
import { verificarSenha } from '@/auth/senha'
import { criarSessao } from '@/auth/sessao'

const esquema = z.object({
  email: z.preprocess(
    (valor) => (typeof valor === 'string' ? valor.trim().toLowerCase() : valor),
    z.email('Digite um e-mail válido.'),
  ),
  senha: z.string('Digite sua senha.').min(1, 'Digite sua senha.'),
})

export type EstadoLogin = { erro?: string }

// Hash Argon2id fixo de uma senha aleatória, usado como alvo quando o e-mail não existe.
// Sem ele, verificarSenha faria curto-circuito em usuário===null e o tempo de resposta
// entregaria por cronômetro o mesmo fato que a mensagem de erro única existe para esconder.
const HASH_ISCA =
  '$argon2id$v=19$m=19456,t=2,p=1$n5KSKa2UV7lPR6HZXcjBhQ$w8KOQa8zXhSEAtVHbuOlYDohSvo5aVnYTQbTCF+BlRo'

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

  // Falha de infraestrutura não pode virar tela de erro do Next: quem está
  // entrando vê uma tela preta sem pista, e a causa só existe no log da
  // hospedagem. A mensagem fica genérica de propósito — detalhe de conexão não
  // é assunto de quem está na tela de login — e a causa vai para o log.
  let usuario: Awaited<ReturnType<typeof prisma.usuario.findUnique>>
  try {
    usuario = await prisma.usuario.findUnique({
      where: { email: analise.data.email },
    })
  } catch (causa) {
    console.error('[entrar] falha ao consultar o banco de dados', causa)
    return { erro: 'Não foi possível falar com o banco de dados. Tente de novo em instantes.' }
  }

  // A verificação roda sempre, mesmo com e-mail inexistente, contra um hash-isca constante:
  // isso mantém o tempo de resposta igual nos dois casos e evita que a duração da requisição
  // vaze o mesmo fato que a mensagem de erro única esconde.
  const alvo = usuario?.senhaHash ?? HASH_ISCA
  const senhaConfere = (await verificarSenha(alvo, analise.data.senha)) && usuario !== null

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
