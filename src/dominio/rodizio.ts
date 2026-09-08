import { diasEntre } from './datas'
import type { AplicacaoRegistro, LocalRegistro } from './tipos'

export type EstadoLocal = {
  local: LocalRegistro
  ultimaAplicacaoEm: Date | null
  /**
   * Dias de descanso na data de referência. `null` quando o local nunca foi usado até ali —
   * o mesmo vale para um local cuja única aplicação é posterior à referência: ela é ignorada,
   * e o local conta como ainda não usado naquele ponto do tempo.
   */
  diasDescanso: number | null
  elegivel: boolean
}

export type Sugestao = {
  local: LocalRegistro
  emAlerta: boolean
}

export function estadoLocais(
  locais: LocalRegistro[],
  aplicacoes: AplicacaoRegistro[],
  dataReferencia: Date,
  descansoMinimoDias: number,
): EstadoLocal[] {
  return locais.map((local) => {
    // Só aplicações até a data de referência contam: uma aplicação futura em relação a ela
    // não é "descanso" nenhum, é ruído — do contrário diasEntre devolveria um número negativo.
    const doLocalAteAqui = aplicacoes.filter(
      (a) => a.localId === local.id && a.aplicadaEm <= dataReferencia,
    )

    if (doLocalAteAqui.length === 0) {
      return { local, ultimaAplicacaoEm: null, diasDescanso: null, elegivel: true }
    }

    const ultimaAplicacaoEm = doLocalAteAqui.reduce((maior, atual) =>
      atual.aplicadaEm > maior.aplicadaEm ? atual : maior,
    ).aplicadaEm

    const diasDescanso = diasEntre(ultimaAplicacaoEm, dataReferencia)

    return {
      local,
      ultimaAplicacaoEm,
      diasDescanso,
      elegivel: diasDescanso >= descansoMinimoDias,
    }
  })
}

export function proximoLocal(estados: EstadoLocal[]): Sugestao | null {
  if (estados.length === 0) return null

  const nuncaUsados = estados.filter((e) => e.diasDescanso === null)
  if (nuncaUsados.length > 0) {
    const escolhido = [...nuncaUsados].sort((a, b) => a.local.ordem - b.local.ordem)[0]
    return { local: escolhido.local, emAlerta: false }
  }

  const porDescanso = (a: EstadoLocal, b: EstadoLocal) =>
    b.diasDescanso! - a.diasDescanso! || a.local.ordem - b.local.ordem

  const elegiveis = estados.filter((e) => e.elegivel)
  if (elegiveis.length > 0) {
    return { local: [...elegiveis].sort(porDescanso)[0].local, emAlerta: false }
  }

  return { local: [...estados].sort(porDescanso)[0].local, emAlerta: true }
}
