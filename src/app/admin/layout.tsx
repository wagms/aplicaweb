import { exigirAdmin } from '@/auth/guarda'
import { Navegacao } from '@/ui/Navegacao'

export default async function LayoutAdmin({ children }: { children: React.ReactNode }) {
  const usuario = await exigirAdmin()

  return (
    <div className="casca">
      <Navegacao papel={usuario.papel} />
      <main className="conteudo">{children}</main>
    </div>
  )
}
