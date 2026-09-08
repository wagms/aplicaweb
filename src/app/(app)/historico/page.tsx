import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { listarAplicacoesDetalhadas } from '@/dados/aplicacoes'
import { formatarData, formatarDose, formatarKg } from '@/ui/formato'

export default async function Historico() {
  const usuario = await exigirUsuario()
  const aplicacoes = await listarAplicacoesDetalhadas(usuario.id)

  return (
    <>
      <div className="cabecalho">
        <h1>Histórico</h1>
        <Link href="/historico/lancar" className="botao-secundario">
          Lançar histórico
        </Link>
      </div>

      {aplicacoes.length === 0 ? (
        <p className="vazio">
          Nenhuma aplicação registrada ainda.{' '}
          <Link href="/registrar">Registre a primeira</Link> ou{' '}
          <Link href="/historico/lancar">lance as anteriores</Link>.
        </p>
      ) : (
        <ul className="historico">
          {aplicacoes.map((aplicacao) => (
            <li key={aplicacao.id} className="historico__item">
              <Link href={`/historico/${aplicacao.id}`}>
                <span className="historico__data">{formatarData(aplicacao.aplicadaEm)}</span>
                <span className="historico__detalhe">
                  {formatarDose(aplicacao.doseMg)} no {aplicacao.localNome}
                  {aplicacao.pesoKg !== null && ` · ${formatarKg(aplicacao.pesoKg)}`}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </>
  )
}
