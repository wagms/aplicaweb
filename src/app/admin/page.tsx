import { exigirAdmin } from '@/auth/guarda'
import { listarUsuarios } from '@/dados/usuarios'
import { formatarData } from '@/ui/formato'
import { alterarPapel, alternarAtivo } from './acoes'
import { NovaConta } from './NovaConta'
import { RedefinirSenha } from './RedefinirSenha'

export default async function Admin() {
  const admin = await exigirAdmin()
  const usuarios = await listarUsuarios()

  return (
    <>
      <h1>Contas</h1>
      <p className="ajuda">
        Cada pessoa vê apenas as próprias aplicações e pesagens. Administradores gerenciam
        contas, não dados de saúde.
      </p>

      <ul className="contas">
        {usuarios.map((usuario) => (
          <li key={usuario.id} data-inativo={!usuario.ativo}>
            <div className="contas__identidade">
              <strong>{usuario.nome}</strong>
              <span>{usuario.email}</span>
              <span className="contas__meta">
                Desde {formatarData(usuario.criadoEm)}
                {usuario.precisaTrocarSenha && ' · senha temporária pendente'}
                {!usuario.ativo && ' · desativada'}
              </span>
            </div>

            {usuario.id === admin.id ? (
              <span className="contas__meta">Sua conta</span>
            ) : (
              <div className="contas__acoes">
                <form action={alterarPapel}>
                  <input type="hidden" name="id" value={usuario.id} />
                  <input
                    type="hidden"
                    name="papel"
                    value={usuario.papel === 'ADMIN' ? 'USUARIO' : 'ADMIN'}
                  />
                  <button type="submit" className="botao-discreto">
                    {usuario.papel === 'ADMIN' ? 'Tornar usuário comum' : 'Tornar administrador'}
                  </button>
                </form>

                <form action={alternarAtivo}>
                  <input type="hidden" name="id" value={usuario.id} />
                  <input type="hidden" name="ativo" value={usuario.ativo ? 'nao' : 'sim'} />
                  <button type="submit" className="botao-discreto">
                    {usuario.ativo ? 'Desativar' : 'Reativar'}
                  </button>
                </form>

                <RedefinirSenha id={usuario.id} nome={usuario.nome} />
              </div>
            )}
          </li>
        ))}
      </ul>

      <h2 className="secao">Criar conta</h2>
      <NovaConta />
    </>
  )
}
