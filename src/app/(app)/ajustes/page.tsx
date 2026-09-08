import Link from 'next/link'
import { exigirUsuario } from '@/auth/guarda'
import { lerConfiguracao } from '@/dados/configuracao'
import { listarLocais } from '@/dados/locais'
import { SeletorTema } from '@/ui/SeletorTema'
import { Preferencias } from './Preferencias'
import { Locais } from './Locais'

export default async function Ajustes() {
  const usuario = await exigirUsuario()
  const [config, locais] = await Promise.all([
    lerConfiguracao(usuario.id),
    listarLocais(usuario.id, true),
  ])

  return (
    <>
      <h1>Ajustes</h1>

      {/* Conta e aparência vêm primeiro: no celular esta é a única porta para
          sair e para trocar o tema, e no fim da tela ninguém as encontrava. */}
      <section className="conta">
        <div className="conta__identidade">
          <strong>{usuario.nome}</strong>
          <span className="conta__meta">{usuario.email}</span>
        </div>
        <div className="conta__acoes">
          <Link href="/trocar-senha" className="botao-discreto">
            Trocar minha senha
          </Link>
          <form action="/sair" method="post">
            <button type="submit" className="botao-discreto">
              Sair
            </button>
          </form>
        </div>
      </section>

      <SeletorTema />

      <h2 className="secao">Aplicação</h2>
      <Preferencias config={config} />

      <Locais locais={locais} />
    </>
  )
}
