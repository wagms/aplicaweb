import { FUSO } from '@/dominio/datas'
import { diasEntre } from '@/dominio/datas'
import { janelaSemana } from '@/dominio/semana'

const INICIAL = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'narrow' })
const DIA = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: 'numeric' })
const DIA_MES = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: 'numeric', month: 'long' })

type Props = {
  hoje: Date
  proximaEm: Date | null
  ultimaEm: Date | null
}

/**
 * A régua de sete dias. A dose é semanal, então esta é a espinha da tela
 * inicial: antes de qualquer número, ela diz onde a pessoa está no ciclo.
 *
 * O estado de cada dia vive na borda superior — peso e cor — e não num
 * preenchimento, para que a régua não compita com a contagem logo abaixo.
 */
export function ReguaSemana({ hoje, proximaEm, ultimaEm }: Props) {
  const dias = janelaSemana(hoje, proximaEm)

  return (
    <ol className="semana" aria-label="Régua da semana">
      {dias.map((dia) => {
        const eHoje = diasEntre(dia, hoje) === 0
        const eProxima = proximaEm !== null && diasEntre(dia, proximaEm) === 0
        const eUltima = ultimaEm !== null && diasEntre(dia, ultimaEm) === 0

        return (
          <li
            key={dia.toISOString()}
            className="semana__dia"
            data-hoje={eHoje}
            data-dose={eProxima || eUltima}
            aria-label={rotular(dia, eHoje, eProxima, eUltima)}
          >
            {INICIAL.format(dia)}
            <b>{DIA.format(dia)}</b>
          </li>
        )
      })}
    </ol>
  )
}

/** O rótulo diz em texto o mesmo que a cor diz, para quem não distingue cor. */
function rotular(dia: Date, eHoje: boolean, eProxima: boolean, eUltima: boolean): string {
  const partes = [DIA_MES.format(dia)]
  if (eHoje) partes.push('hoje')
  if (eProxima) partes.push('próxima dose')
  else if (eUltima) partes.push('dose anterior')
  return partes.join(', ')
}
