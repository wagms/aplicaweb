import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarPesagens } from '@/dados/aplicacoes'
import { resumoPeso } from '@/dominio/peso'
import { estadoLocais } from '@/dominio/rodizio'
import { GraficoPeso } from '@/ui/GraficoPeso'
import { formatarKg, formatarNumero } from '@/ui/formato'

export default async function Progresso() {
  const usuario = await exigirUsuario()
  const [config, locais, aplicacoes, pesagens] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id),
    listarAplicacoes(usuario.id),
    listarPesagens(usuario.id),
  ])

  const resumo = resumoPeso(pesagens, config.pesoInicialKg, config.pesoMetaKg)
  const estados = estadoLocais(locais, aplicacoes, new Date(), config.descansoMinimoDias)

  return (
    <>
      <h1>Progresso</h1>

      <GraficoPeso pesagens={pesagens} pesoMetaKg={config.pesoMetaKg} />

      <dl className="numeros">
        <div>
          <dt>Peso atual</dt>
          <dd>{resumo.pesoAtualKg === null ? '—' : formatarKg(resumo.pesoAtualKg)}</dd>
        </div>
        <div>
          <dt>Na semana</dt>
          <dd>{resumo.perdaSemanaKg === null ? '—' : formatarKg(resumo.perdaSemanaKg)}</dd>
        </div>
        <div>
          <dt>Desde o início</dt>
          <dd>{resumo.perdaTotalKg === null ? '—' : formatarKg(resumo.perdaTotalKg)}</dd>
        </div>
        <div>
          <dt>Da meta</dt>
          <dd>
            {resumo.progressoMeta === null
              ? '—'
              : `${formatarNumero(resumo.progressoMeta, 0)}%`}
          </dd>
        </div>
      </dl>

      {resumo.excedenteMetaKg !== null && (
        <p className="destaque">
          Meta alcançada, com {formatarKg(resumo.excedenteMetaKg)} a mais.
        </p>
      )}

      {config.pesoInicialKg === null && (
        <p className="vazio">
          Defina seu peso inicial e sua meta em <Link href="/ajustes">Ajustes</Link> para
          acompanhar o progresso.
        </p>
      )}

      <h2 className="secao">Rodízio dos locais</h2>
      {estados.length === 0 && (
        <p className="vazio">
          Nenhum local cadastrado. Cadastre os locais de aplicação em{' '}
          <Link href="/ajustes">Ajustes</Link>.
        </p>
      )}
      <ul className="rodizio">
        {estados.map((estado) => (
          <li key={estado.local.id} data-elegivel={estado.elegivel}>
            <span>{estado.local.nome}</span>
            <span>
              {estado.diasDescanso === null
                ? 'nunca usado'
                : `${estado.diasDescanso} dias de descanso`}
            </span>
          </li>
        ))}
      </ul>
    </>
  )
}
