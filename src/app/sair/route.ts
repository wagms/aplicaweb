import { NextResponse } from 'next/server'
import { encerrarSessao } from '@/auth/sessao'

export async function POST(requisicao: Request) {
  await encerrarSessao()
  return NextResponse.redirect(new URL('/entrar', requisicao.url), { status: 303 })
}
