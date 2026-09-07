import { diasEntre, somarDias } from './datas'
import type { AplicacaoRegistro } from './tipos'

export type EstadoCiclo = {
  ultima: AplicacaoRegistro | null
  proxima: Date | null
  diasRestantes: number | null
  /** Posição do marcador de hoje no trilho, de 0 (última dose) a 1 (próxima). */
  progresso: number
  atrasada: boolean
}

export function ultimaAplicacao(
  aplicacoes: AplicacaoRegistro[],
): AplicacaoRegistro | null {
  if (aplicacoes.length === 0) return null
  return aplicacoes.reduce((maior, atual) =>
    atual.aplicadaEm > maior.aplicadaEm ? atual : maior,
  )
}

export function proximaDose(
  aplicacoes: AplicacaoRegistro[],
  frequenciaDias: number,
): Date | null {
  const ultima = ultimaAplicacao(aplicacoes)
  if (!ultima) return null
  return somarDias(ultima.aplicadaEm, frequenciaDias)
}

export function estadoCiclo(
  aplicacoes: AplicacaoRegistro[],
  frequenciaDias: number,
  agora: Date,
): EstadoCiclo {
  const ultima = ultimaAplicacao(aplicacoes)
  if (!ultima) {
    return { ultima: null, proxima: null, diasRestantes: null, progresso: 0, atrasada: false }
  }

  const proxima = somarDias(ultima.aplicadaEm, frequenciaDias)
  const diasRestantes = diasEntre(agora, proxima)
  const decorridos = diasEntre(ultima.aplicadaEm, agora)
  const progresso = Math.min(1, Math.max(0, decorridos / frequenciaDias))

  return { ultima, proxima, diasRestantes, progresso, atrasada: diasRestantes < 0 }
}
