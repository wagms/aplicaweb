import { createHash } from 'node:crypto'
import { hash, verify } from '@node-rs/argon2'

export function hashSenha(senha: string): Promise<string> {
  return hash(senha)
}

export async function verificarSenha(
  hashArmazenado: string,
  senha: string,
): Promise<boolean> {
  try {
    return await verify(hashArmazenado, senha)
  } catch {
    return false
  }
}

/** O token do cookie nunca é gravado em texto: o banco guarda só este hash. */
export function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex')
}
