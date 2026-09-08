import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { listarAplicacoes, listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { estadoLocais, proximoLocal } from '@/dominio/rodizio'
import { paraTextoLocal } from '@/dominio/datas'
import { FormularioAplicacao } from '@/ui/FormularioAplicacao'
import { salvarAplicacao } from './acoes'

export default async function Registrar() {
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
        <h1>Registrar aplicação</h1>
        <p className="vazio">
          Cadastre seus locais em <Link href="/ajustes">Ajustes</Link> antes de registrar.
        </p>
      </>
    )
  }

  const agora = new Date()
  const estados = estadoLocais(locais, aplicacoes, agora, config.descansoMinimoDias)
  const sugestao = proximoLocal(estados)

  return (
    <>
      <h1>Registrar aplicação</h1>
      <FormularioAplicacao
        estados={estados}
        descansoMinimoDias={config.descansoMinimoDias}
        iniciais={{
          aplicadaEm: paraTextoLocal(agora),
          doseMg: detalhadas[0]?.doseMg ?? null,
          localId: sugestao?.local.id ?? null,
          observacao: '',
          pesoKg: null,
        }}
        acao={salvarAplicacao}
        rotuloEnvio="Registrar aplicação"
      />
    </>
  )
}
