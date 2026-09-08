import { notFound } from 'next/navigation'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { estadoLocais } from '@/dominio/rodizio'
import { paraTextoLocal } from '@/dominio/datas'
import { FormularioAplicacao } from '@/ui/FormularioAplicacao'
import { atualizarAplicacaoAcao, excluirAplicacaoAcao } from './acoes'

export default async function EditarAplicacao({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params
  const usuario = await exigirUsuario()

  const [config, locais, aplicacoes, detalhadas] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id, true),
    listarAplicacoes(usuario.id),
    listarAplicacoesDetalhadas(usuario.id),
  ])

  const aplicacao = detalhadas.find((item) => item.id === id)
  if (!aplicacao) notFound()

  // O descanso é avaliado ignorando a própria aplicação sendo editada.
  const outras = aplicacoes.filter((item) => item.id !== id)
  const estados = estadoLocais(locais, outras, aplicacao.aplicadaEm, config.descansoMinimoDias)

  return (
    <>
      <h1>Editar aplicação</h1>

      <FormularioAplicacao
        estados={estados}
        descansoMinimoDias={config.descansoMinimoDias}
        iniciais={{
          aplicadaEm: paraTextoLocal(aplicacao.aplicadaEm),
          doseMg: aplicacao.doseMg,
          localId: aplicacao.localId,
          observacao: aplicacao.observacao ?? '',
          pesoKg: aplicacao.pesoKg,
        }}
        acao={atualizarAplicacaoAcao}
        rotuloEnvio="Salvar alterações"
        camposOcultos={{ id: aplicacao.id }}
      />

      <details className="excluir">
        <summary>Excluir esta aplicação</summary>
        <p>
          A aplicação e a pesagem ligada a ela saem do histórico, do rodízio e do gráfico. Não dá
          para desfazer.
        </p>
        <form action={excluirAplicacaoAcao}>
          <input type="hidden" name="id" value={aplicacao.id} />
          <button type="submit" className="botao-perigo">
            Excluir aplicação
          </button>
        </form>
      </details>
    </>
  )
}
