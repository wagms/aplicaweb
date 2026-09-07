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

  // Garantia local: destinoPermitido só devolve permitido:true para visitante sem
  // sessão em rota pública, e nem '/inicio' nem '/admin' são públicas — mas a
  // checagem explícita não depende de decorar esse invariante à distância.
  if (!usuario) {
    redirect('/entrar')
  }

  return usuario
}

/** '/inicio' representa a classe "tela comum protegida" perante destinoPermitido. */
export async function exigirUsuario(): Promise<UsuarioSessao> {
  return exigirAcesso('/inicio')
}

/** '/admin' representa a classe "área restrita a administrador" perante destinoPermitido. */
export async function exigirAdmin(): Promise<UsuarioSessao> {
  return exigirAcesso('/admin')
}
