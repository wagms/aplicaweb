import { redirect } from 'next/navigation'
import { lerSessao, type UsuarioSessao } from './sessao'

export type Destino = { permitido: boolean; redirecionarPara?: string }

const PUBLICAS = ['/entrar']
const TROCA_SENHA = '/trocar-senha'

/** Regra pura de acesso, testável sem cookies nem banco. */
export function destinoPermitido(
  usuario: UsuarioSessao | null,
  rota: string,
): Destino {
  const publica = PUBLICAS.includes(rota)

  if (!usuario) {
    return publica ? { permitido: true } : { permitido: false, redirecionarPara: '/entrar' }
  }

  if (publica) {
    return { permitido: false, redirecionarPara: '/inicio' }
  }

  if (usuario.precisaTrocarSenha) {
    return rota === TROCA_SENHA
      ? { permitido: true }
      : { permitido: false, redirecionarPara: TROCA_SENHA }
  }

  if (rota === TROCA_SENHA) {
    return { permitido: true }
  }

  if (rota.startsWith('/admin') && usuario.papel !== 'ADMIN') {
    return { permitido: false, redirecionarPara: '/inicio' }
  }

  return { permitido: true }
}

/** Lê a sessão, aplica destinoPermitido para a rota e redireciona quando não permitido. */
async function exigirAcesso(rota: string): Promise<UsuarioSessao> {
  const usuario = await lerSessao()
  const destino = destinoPermitido(usuario, rota)

  if (!destino.permitido) {
    redirect(destino.redirecionarPara!)
  }

  return usuario!
}

export async function exigirUsuario(): Promise<UsuarioSessao> {
  return exigirAcesso('/inicio')
}

export async function exigirAdmin(): Promise<UsuarioSessao> {
  return exigirAcesso('/admin')
}
