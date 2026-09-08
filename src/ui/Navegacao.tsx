'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { SeletorTema } from './SeletorTema'

/** Traços de 24×24, desenhados aqui para não trazer uma biblioteca de ícones. */
const ICONE: Record<string, React.ReactNode> = {
  inicio: <path d="M4 11 12 4l8 7v8a1 1 0 0 1-1 1h-4v-6H9v6H5a1 1 0 0 1-1-1z" />,
  registrar: (
    <>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </>
  ),
  historico: (
    <>
      <path d="M4 6h16" />
      <path d="M4 12h16" />
      <path d="M4 18h10" />
    </>
  ),
  progresso: <path d="M4 17l5-6 4 3 7-8" />,
  ajustes: (
    <>
      <path d="M5 8h14" />
      <path d="M5 16h14" />
      <circle cx="10" cy="8" r="2.2" />
      <circle cx="15" cy="16" r="2.2" />
    </>
  ),
  contas: (
    <>
      <circle cx="12" cy="9" r="3.2" />
      <path d="M5.5 19a6.5 6.5 0 0 1 13 0" />
    </>
  ),
}

const ITENS = [
  { href: '/inicio', rotulo: 'Início', icone: 'inicio' },
  { href: '/registrar', rotulo: 'Registrar', icone: 'registrar' },
  { href: '/historico', rotulo: 'Histórico', icone: 'historico' },
  { href: '/progresso', rotulo: 'Progresso', icone: 'progresso' },
  { href: '/ajustes', rotulo: 'Ajustes', icone: 'ajustes' },
]

export function Navegacao({ papel }: { papel: 'ADMIN' | 'USUARIO' }) {
  const atual = usePathname()
  const itens =
    papel === 'ADMIN'
      ? [...ITENS, { href: '/admin', rotulo: 'Contas', icone: 'contas' }]
      : ITENS

  return (
    <nav className="navegacao" aria-label="Seções do app">
      <span className="navegacao__marca">AplicaWeb</span>

      {itens.map((item) => (
        <Link
          key={item.href}
          href={item.href}
          className="navegacao__item"
          aria-current={atual.startsWith(item.href) ? 'page' : undefined}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            {ICONE[item.icone]}
          </svg>
          {item.rotulo}
        </Link>
      ))}

      {/* Só na trilha lateral: no celular a barra já tem seis itens, e um
          sétimo a espremeria. Lá estes dois vivem no topo dos Ajustes. */}
      <div className="navegacao__rodape">
        <SeletorTema compacto />
        <form action="/sair" method="post">
          <button type="submit" className="botao-discreto">
            Sair
          </button>
        </form>
      </div>
    </nav>
  )
}
