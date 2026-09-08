import type { CSSProperties } from 'react'
import Link from 'next/link'
import type { ResumoPeso } from '@/dominio/peso'
import { formatarKg, formatarNumero } from './formato'

type Props = {
  resumo: ResumoPeso
  pesoInicialKg: number | null
  pesoMetaKg: number | null
}

/**
 * Onde o peso está entre o ponto de partida e a meta.
 *
 * A proporção vem pronta do domínio (`progressoMeta`, de 0 a 100); aqui não se
 * recalcula nada, só se desenha. A barra é a figura, e os três números são a
 * legenda dela — inicial e meta nas pontas, atual em destaque no meio.
 */
export function BarraMeta({ resumo, pesoInicialKg, pesoMetaKg }: Props) {
  if (resumo.progressoMeta === null || pesoInicialKg === null || pesoMetaKg === null) {
    return (
      <div className="meta meta--vazia">
        <p className="ajuda">
          Defina seu peso inicial e sua meta em <Link href="/ajustes">Ajustes</Link> para
          acompanhar o progresso aqui.
        </p>
      </div>
    )
  }

  const faltamKg =
    resumo.pesoAtualKg === null ? null : Math.max(0, resumo.pesoAtualKg - pesoMetaKg)

  return (
    <section className="meta">
      <div className="meta__valores">
        <div>
          <span className="rotulo">Inicial</span>
          <span className="meta__ponta">{formatarKg(pesoInicialKg)}</span>
        </div>
        <div className="meta__atual">
          <span className="rotulo">Atual</span>
          <strong>{resumo.pesoAtualKg === null ? '—' : formatarKg(resumo.pesoAtualKg)}</strong>
        </div>
        <div>
          <span className="rotulo">Meta</span>
          <span className="meta__ponta">{formatarKg(pesoMetaKg)}</span>
        </div>
      </div>

      <div
        className="meta__barra"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(resumo.progressoMeta)}
        aria-label="Progresso rumo à meta de peso"
        style={{ '--progresso': String(resumo.progressoMeta) } as CSSProperties}
      >
        <span className="meta__preenchido" />
      </div>

      <p className="meta__legenda">
        {resumo.excedenteMetaKg !== null
          ? `Meta alcançada, com ${formatarKg(resumo.excedenteMetaKg)} a mais.`
          : `${formatarNumero(resumo.progressoMeta, 0)}% do caminho${
              faltamKg === null ? '' : ` · faltam ${formatarKg(faltamKg)}`
            }`}
      </p>
    </section>
  )
}
