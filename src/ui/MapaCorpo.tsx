'use client'

import type { CSSProperties } from 'react'
import type { EstadoLocal } from '@/dominio/rodizio'
import type { Zona } from '@/dominio/tipos'

/** Posições no desenho, em coordenadas do viewBox 0 0 120 200. */
const POSICAO: Record<Zona, { x: number; y: number }> = {
  BRACO_DIR: { x: 27, y: 66 },
  BRACO_ESQ: { x: 93, y: 66 },
  ABDOMEN_DIR: { x: 49, y: 94 },
  ABDOMEN_ESQ: { x: 71, y: 94 },
  COXA_DIR: { x: 49, y: 142 },
  COXA_ESQ: { x: 71, y: 142 },
}

type Props = {
  estados: EstadoLocal[]
  descansoMinimoDias: number
  selecionadoId?: string
  onSelecionar?: (localId: string) => void
  /** Só na volta de um salvamento: o local recém-usado esvazia no mapa. */
  esvaziandoId?: string
}

export function MapaCorpo({
  estados,
  descansoMinimoDias,
  selecionadoId,
  onSelecionar,
  esvaziandoId,
}: Props) {
  return (
    <div className="mapa">
      <svg
        viewBox="0 0 120 200"
        className="mapa__desenho"
        role="group"
        aria-label="Locais de aplicação"
      >
        <g className="mapa__silhueta" aria-hidden="true">
          <circle cx="60" cy="20" r="12" />
          <rect x="42" y="36" width="36" height="62" rx="14" />
          <rect x="20" y="42" width="14" height="52" rx="7" />
          <rect x="86" y="42" width="14" height="52" rx="7" />
          <rect x="43" y="100" width="16" height="76" rx="8" />
          <rect x="61" y="100" width="16" height="76" rx="8" />
        </g>

        {estados.map((estado) => (
          <ZonaMapa
            key={estado.local.id}
            estado={estado}
            descansoMinimoDias={descansoMinimoDias}
            selecionado={selecionadoId === estado.local.id}
            onSelecionar={onSelecionar}
            esvaziando={esvaziandoId === estado.local.id}
          />
        ))}
      </svg>
    </div>
  )
}

function ZonaMapa({
  estado,
  descansoMinimoDias,
  selecionado,
  onSelecionar,
  esvaziando,
}: {
  estado: EstadoLocal
  descansoMinimoDias: number
  selecionado: boolean
  onSelecionar?: (localId: string) => void
  esvaziando: boolean
}) {
  const { x, y } = POSICAO[estado.local.zona]
  const preenchimento = calcularPreenchimento(estado.diasDescanso, descansoMinimoDias)

  const comuns = {
    'data-testid': `zona-${estado.local.id}`,
    'data-elegivel': String(estado.elegivel),
    'data-preenchimento': String(preenchimento),
    'data-esvaziando': String(esvaziando),
    'aria-label': descrever(estado),
    className: 'mapa__zona',
  }

  const desenho = (
    <>
      <circle cx={x} cy={y} r="9" className="mapa__anel" />
      <circle cx={x} cy={y} r={9 * Math.sqrt(preenchimento)} className="mapa__nivel" />

      {/* Uma bolha cheia por cima, que encolhe até o nível novo do local. O raio
          real já é o final, então o desenho não dá salto quando ela termina. */}
      {esvaziando && (
        <circle
          cx={x}
          cy={y}
          r="9"
          className="mapa__esvaziando"
          data-testid={`esvaziando-${estado.local.id}`}
          style={{ '--nivel-final': String(Math.sqrt(preenchimento)) } as CSSProperties}
        />
      )}
    </>
  )

  if (!onSelecionar) {
    return (
      <g {...comuns} role="img">
        {desenho}
      </g>
    )
  }

  return (
    <g
      {...comuns}
      role="button"
      tabIndex={0}
      aria-pressed={selecionado}
      data-selecionado={selecionado}
      onClick={() => onSelecionar(estado.local.id)}
      onKeyDown={(evento) => {
        if (evento.key === 'Enter' || evento.key === ' ') {
          evento.preventDefault()
          onSelecionar(estado.local.id)
        }
      }}
    >
      {desenho}
    </g>
  )
}

function calcularPreenchimento(diasDescanso: number | null, descansoMinimoDias: number): number {
  if (diasDescanso === null) return 1
  // Math.max com piso zero é defesa em profundidade: mesmo que o domínio volte a produzir um
  // diasDescanso negativo por algum caminho futuro, a raiz abaixo nunca recebe número negativo.
  return Math.round(Math.max(0, Math.min(1, diasDescanso / descansoMinimoDias)) * 100) / 100
}

function descrever(estado: EstadoLocal): string {
  if (estado.diasDescanso === null) return `${estado.local.nome}, nunca usado`
  const dias = estado.diasDescanso
  return `${estado.local.nome}, descansando há ${dias} ${dias === 1 ? 'dia' : 'dias'}`
}
