import type { Metadata, Viewport } from 'next'
import { Familjen_Grotesk, Public_Sans } from 'next/font/google'
import { ScriptTema } from '@/ui/ScriptTema'
import { RegistrarSW } from '@/ui/RegistrarSW'
import './globals.css'

const display = Familjen_Grotesk({
  subsets: ['latin'],
  variable: '--fonte-display',
  display: 'swap',
})

const publicSans = Public_Sans({
  subsets: ['latin'],
  variable: '--fonte-public-sans',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'AplicaWeb',
  description: 'Acompanhe suas aplicações de Mounjaro, o rodízio dos locais e seu progresso.',
  manifest: '/manifest.json',
  appleWebApp: { capable: true, title: 'AplicaWeb', statusBarStyle: 'default' },
}

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#EEF0EC' },
    { media: '(prefers-color-scheme: dark)', color: '#101E22' },
  ],
}

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${display.variable} ${publicSans.variable}`}>
      <head>
        <ScriptTema />
      </head>
      <body>
        {children}
        <RegistrarSW />
      </body>
    </html>
  )
}
