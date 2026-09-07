import { exigirUsuario } from '@/auth/guarda'
import { Navegacao } from '@/ui/Navegacao'

export default async function LayoutApp({ children }: { children: React.ReactNode }) {
  const usuario = await exigirUsuario()

  return (
    <div className="casca">
      <Navegacao papel={usuario.papel} />
      <main className="conteudo">{children}</main>
    </div>
  )
}
