import type { Metadata } from 'next'
import { Archivo, Bricolage_Grotesque } from 'next/font/google'
import { ScriptTema } from '@/ui/ScriptTema'
import './globals.css'

const bricolage = Bricolage_Grotesque({
  subsets: ['latin'],
  variable: '--fonte-bricolage',
  display: 'swap',
})

const archivo = Archivo({
  subsets: ['latin'],
  variable: '--fonte-archivo',
  display: 'swap',
})

export const metadata: Metadata = {
  title: 'AplicaWeb',
  description: 'Acompanhe suas aplicações de Mounjaro, o rodízio dos locais e seu progresso.',
}

export default function LayoutRaiz({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt-BR" className={`${bricolage.variable} ${archivo.variable}`}>
      <head>
        <ScriptTema />
      </head>
      <body>{children}</body>
    </html>
  )
}
