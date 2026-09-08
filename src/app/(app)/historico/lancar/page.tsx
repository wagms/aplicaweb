import Link from 'next/link'
import { z } from 'zod'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { estadoLocais } from '@/dominio/rodizio'
import { paraTextoLocal, somarDias } from '@/dominio/datas'
import { FormularioAplicacao } from '@/ui/FormularioAplicacao'
import { salvarLancamento } from './acoes'

export default async function LancarHistorico({
  searchParams,
}: {
  searchParams: Promise<{ lancadas?: string }>
}) {
  const { lancadas } = await searchParams
  // Mesmo endurecimento que acoes.ts aplica ao campo oculto: a query string é entrada não
  // confiável, e `Number(...) || 0` deixava passar negativo (-5 é truthy) e Infinity (1e300).
  const contador = z.coerce.number().int().min(0).catch(0).parse(lancadas ?? 0)

  const usuario = await exigirUsuario()
  const [config, locais, aplicacoes, detalhadas] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id),
    listarAplicacoes(usuario.id),
    listarAplicacoesDetalhadas(usuario.id),
  ])

  if (locais.length === 0) {
    return (
      <>
        <h1>Lançar histórico</h1>
        <p className="vazio">
          Cadastre seus locais em <Link href="/ajustes">Ajustes</Link> antes de lançar.
        </p>
      </>
    )
  }

  const maisAntiga = aplicacoes.reduce<Date | null>(
    (menor, item) => (menor === null || item.aplicadaEm < menor ? item.aplicadaEm : menor),
    null,
  )

  const proposta = maisAntiga
    ? somarDias(maisAntiga, -config.frequenciaDias)
    : somarDias(new Date(), -config.frequenciaDias)

  // O formulário mostra o descanso de cada local NA DATA QUE ESTÁ SENDO LANÇADA: é essa
  // a pergunta que importa para decidir se o local proposto já tinha descansado o suficiente
  // naquele ponto do passado.
  const estados = estadoLocais(locais, aplicacoes, proposta, config.descansoMinimoDias)

  // O mapa ao lado mostra o rodízio ACUMULADO até hoje — é o que se preenche conforme o
  // passado vai sendo lançado. Usar `proposta` aqui (mais antiga que tudo já lançado) faria
  // todo local aparecer como "nunca usado" e o mapa nunca se atualizaria.
  const estadosAcumulados = estadoLocais(locais, aplicacoes, new Date(), config.descansoMinimoDias)

  return (
    <>
      <h1>Lançar histórico</h1>
      <p className="lancar__ajuda">
        Copie suas anotações antigas, da mais recente para a mais antiga. A data já vem
        recuada em {config.frequenciaDias} dias a cada lançamento; corrija quando não bater.
      </p>

      {contador > 0 && (
        <p className="lancar__contador" role="status">
          {contador} {contador === 1 ? 'aplicação lançada' : 'aplicações lançadas'} agora.{' '}
          <Link href="/historico">Ver histórico</Link>
        </p>
      )}

      <div className="lancar">
        <FormularioAplicacao
          estados={estados}
          descansoMinimoDias={config.descansoMinimoDias}
          iniciais={{
            aplicadaEm: paraTextoLocal(proposta),
            doseMg: detalhadas[detalhadas.length - 1]?.doseMg ?? null,
            localId: null,
            observacao: '',
            pesoKg: null,
          }}
          acao={salvarLancamento}
          rotuloEnvio="Lançar e continuar"
          camposOcultos={{ lancadas: String(contador) }}
        />

        <aside className="lancar__rodizio">
          <h2>Rodízio até aqui</h2>
          <ul className="rodizio">
            {estadosAcumulados.map((estado) => (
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
        </aside>
      </div>
    </>
  )
}
