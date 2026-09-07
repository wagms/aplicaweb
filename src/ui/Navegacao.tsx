'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'

const ITENS = [
  { href: '/inicio', rotulo: 'Início' },
  { href: '/registrar', rotulo: 'Registrar' },
  { href: '/historico', rotulo: 'Histórico' },
  { href: '/progresso', rotulo: 'Progresso' },
  { href: '/ajustes', rotulo: 'Ajustes' },
]

export function Navegacao({ papel }: { papel: 'ADMIN' | 'USUARIO' }) {
  const atual = usePathname()
  const itens = papel === 'ADMIN' ? [...ITENS, { href: '/admin', rotulo: 'Contas' }] : ITENS

  return (
    <nav className="navegacao" aria-label="Seções do app">
      {itens.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="navegacao__item"
          aria-current={atual.startsWith(item.href) ? 'page' : undefined}
        >
          {item.rotulo}
        </Link>
      ))}
    </nav>
  )
}
