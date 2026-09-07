import { diasEntre } from './datas'
import type { PesagemRegistro } from './tipos'

export type ResumoPeso = {
  pesoAtualKg: number | null
  /** Positivo quando perdeu peso, negativo quando ganhou. */
  perdaTotalKg: number | null
  perdaSemanaKg: number | null
  /** De 0 a 100. `null` quando peso inicial ou meta não permitem o cálculo. */
  progressoMeta: number | null
  /** Quilos abaixo da meta, quando ela já foi ultrapassada. */
  excedenteMetaKg: number | null
}

const RESUMO_VAZIO: ResumoPeso = {
  pesoAtualKg: null,
  perdaTotalKg: null,
  perdaSemanaKg: null,
  progressoMeta: null,
  excedenteMetaKg: null,
}

export function resumoPeso(
  pesagens: PesagemRegistro[],
  pesoInicialKg: number | null,
  pesoMetaKg: number | null,
): ResumoPeso {
  if (pesagens.length === 0) return RESUMO_VAZIO

  const ordenadas = [...pesagens].sort(
    (a, b) => a.medidaEm.getTime() - b.medidaEm.getTime(),
  )
  const atual = ordenadas[ordenadas.length - 1]
  const anteriores = ordenadas.slice(0, -1)

  const perdaSemanaKg =
    anteriores.length === 0
      ? null
      : arredondar(referenciaSemanal(anteriores, atual).pesoKg - atual.pesoKg)

  const perdaTotalKg =
    pesoInicialKg === null ? null : arredondar(pesoInicialKg - atual.pesoKg)

  const metaValida =
    pesoInicialKg !== null && pesoMetaKg !== null && pesoMetaKg < pesoInicialKg

  const progressoMeta = metaValida
    ? Math.min(
        100,
        Math.max(0, ((pesoInicialKg! - atual.pesoKg) / (pesoInicialKg! - pesoMetaKg!)) * 100),
      )
    : null

  const excedenteMetaKg =
    metaValida && atual.pesoKg < pesoMetaKg! ? arredondar(pesoMetaKg! - atual.pesoKg) : null

  return {
    pesoAtualKg: atual.pesoKg,
    perdaTotalKg,
    perdaSemanaKg,
    progressoMeta,
    excedenteMetaKg,
  }
}

/** A pesagem anterior cuja distância até 7 dias antes da atual é a menor. */
function referenciaSemanal(
  anteriores: PesagemRegistro[],
  atual: PesagemRegistro,
): PesagemRegistro {
  return anteriores.reduce((melhor, candidata) =>
    Math.abs(diasEntre(candidata.medidaEm, atual.medidaEm) - 7) <
    Math.abs(diasEntre(melhor.medidaEm, atual.medidaEm) - 7)
      ? candidata
      : melhor,
  )
}

function arredondar(valor: number): number {
  return Math.round(valor * 100) / 100
}
