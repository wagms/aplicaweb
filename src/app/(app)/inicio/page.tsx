import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoesDetalhadas, listarPesagens } from '@/dados/aplicacoes'
import { estadoCiclo } from '@/dominio/ciclo'
import { resumoPeso } from '@/dominio/peso'
import { estadoLocais, proximoLocal } from '@/dominio/rodizio'
import { BarraMeta } from '@/ui/BarraMeta'
import { ReguaSemana } from '@/ui/ReguaSemana'
import { TrilhoCiclo } from '@/ui/TrilhoCiclo'
import { formatarData, formatarDose } from '@/ui/formato'

export default async function Inicio({
  searchParams,
}: {
  searchParams: Promise<{ salvo?: string | string[] }>
}) {
  const usuario = await exigirUsuario()
  const { salvo } = await searchParams
  // Chegou de um salvamento: é o único momento do app em que algo se move.
  const recemSalvo = typeof salvo === 'string' ? salvo : undefined
  const [config, locais, aplicacoes, pesagens] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id),
    listarAplicacoesDetalhadas(usuario.id),
    listarPesagens(usuario.id),
  ])

  const resumo = resumoPeso(pesagens, config.pesoInicialKg, config.pesoMetaKg)

  const agora = new Date()
  const ciclo = estadoCiclo(aplicacoes, config.frequenciaDias, agora)

  // O rodízio é avaliado na data da próxima dose: um local que hoje tem 25 dias
  // já estará liberado quando a dose chegar.
  const referencia = ciclo.proxima ?? agora
  const estados = estadoLocais(locais, aplicacoes, referencia, config.descansoMinimoDias)
  const sugestao = proximoLocal(estados)
  const detalheSugerido = estados.find((e) => e.local.id === sugestao?.local.id)
  const ultima = aplicacoes[0] ?? null

  return (
    <>
      <h1 className="inicio__saudacao">Olá, {usuario.nome.split(' ')[0]}</h1>

      {/* Duas colunas so a partir de 60rem: o ciclo a esquerda, o que fazer
          agora e o peso a direita. No celular vira uma coluna, nesta ordem. */}
      <div className="duas-colunas">
        <div>
          <ReguaSemana
            hoje={agora}
            proximaEm={ciclo.proxima}
            ultimaEm={ciclo.ultima?.aplicadaEm ?? null}
          />

          <TrilhoCiclo
            ultimaEm={ciclo.ultima?.aplicadaEm ?? null}
            proximaEm={ciclo.proxima}
            diasRestantes={ciclo.diasRestantes}
            progresso={ciclo.progresso}
            atrasada={ciclo.atrasada}
            reiniciando={recemSalvo !== undefined}
          />

          {locais.length === 0 ? (
            <p className="vazio">
              Cadastre seus locais de aplicação em <Link href="/ajustes">Ajustes</Link> para o
              rodízio começar.
            </p>
          ) : (
            sugestao &&
            detalheSugerido && (
              <div className="sugestao" data-alerta={sugestao.emAlerta}>
                <span className="rotulo">Próximo local</span>
                <strong>{sugestao.local.nome}</strong>
                <span className="sugestao__detalhe">
                  {detalheSugerido.diasDescanso === null
                    ? 'ainda não usado'
                    : `parado há ${detalheSugerido.diasDescanso} dias`}
                  {sugestao.emAlerta && ' · nenhum local completou o descanso mínimo'}
                </span>
              </div>
            )
          )}

          <Link href="/registrar" className="botao-principal">
            Registrar aplicação
          </Link>
        </div>

        <div>
          <h2>Peso</h2>
          <BarraMeta
            resumo={resumo}
            pesoInicialKg={config.pesoInicialKg}
            pesoMetaKg={config.pesoMetaKg}
          />
        </div>
      </div>

      {ultima && (
        <p className="ultima">
          Última: {formatarDose(ultima.doseMg)} no {ultima.localNome} em{' '}
          {formatarData(ultima.aplicadaEm)}.{' '}
          <Link href={`/historico/${ultima.id}`}>Editar</Link>
        </p>
      )}
    </>
  )
}
