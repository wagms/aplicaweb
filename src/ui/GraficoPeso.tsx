import type { PesagemRegistro } from '@/dominio/tipos'
import { formatarData, formatarKg } from './formato'

const LARGURA = 320
const ALTURA = 140
const MARGEM = 12

type Props = {
  pesagens: PesagemRegistro[]
  pesoMetaKg: number | null
}

export function GraficoPeso({ pesagens, pesoMetaKg }: Props) {
  if (pesagens.length === 0) {
    return (
      <p className="vazio">
        Informe seu peso ao registrar uma aplicação para ver o gráfico.
      </p>
    )
  }

  const ordenadas = [...pesagens].sort(
    (a, b) => a.medidaEm.getTime() - b.medidaEm.getTime(),
  )

  const valores = ordenadas.map((p) => p.pesoKg)
  const candidatos = pesoMetaKg === null ? valores : [...valores, pesoMetaKg]
  const minimo = Math.min(...candidatos)
  const maximo = Math.max(...candidatos)
  const amplitude = maximo - minimo || 1

  const inicio = ordenadas[0].medidaEm.getTime()
  const fim = ordenadas[ordenadas.length - 1].medidaEm.getTime()
  const duracao = fim - inicio || 1

  const x = (data: Date) =>
    MARGEM + ((data.getTime() - inicio) / duracao) * (LARGURA - MARGEM * 2)
  const y = (peso: number) =>
    ALTURA - MARGEM - ((peso - minimo) / amplitude) * (ALTURA - MARGEM * 2)

  const caminho = ordenadas
    .map((p, indice) => `${indice === 0 ? 'M' : 'L'} ${x(p.medidaEm)} ${y(p.pesoKg)}`)
    .join(' ')

  const primeira = ordenadas[0]
  const ultima = ordenadas[ordenadas.length - 1]
  const descricao = `Peso de ${formatarKg(primeira.pesoKg)} em ${formatarData(
    primeira.medidaEm,
  )} a ${formatarKg(ultima.pesoKg)} em ${formatarData(ultima.medidaEm)}.`

  return (
    <svg
      viewBox={`0 0 ${LARGURA} ${ALTURA}`}
      className="grafico"
      role="img"
      aria-label={descricao}
    >
      {pesoMetaKg !== null && (
        <line
          x1={MARGEM}
          x2={LARGURA - MARGEM}
          y1={y(pesoMetaKg)}
          y2={y(pesoMetaKg)}
          className="grafico__meta"
          data-testid="linha-meta"
        />
      )}

      <path d={caminho} className="grafico__linha" />

      {ordenadas.map((p) => (
        <circle
          key={p.medidaEm.toISOString()}
          cx={x(p.medidaEm)}
          cy={y(p.pesoKg)}
          r="3"
          className="grafico__ponto"
          data-testid="ponto-peso"
        />
      ))}
    </svg>
  )
}
