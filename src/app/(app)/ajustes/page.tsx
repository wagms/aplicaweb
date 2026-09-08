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

      <Preferencias config={config} />
      <Locais locais={locais} />

      <h2 className="secao">Aparência</h2>
      <SeletorTema />

      <h2 className="secao">Conta</h2>
      <p>
        {usuario.nome} · {usuario.email}
      </p>
      <p>
        <Link href="/trocar-senha">Trocar minha senha</Link>
      </p>
      <form action="/sair" method="post">
        <button type="submit" className="botao-discreto">
          Sair
        </button>
      </form>
    </>
  )
}
