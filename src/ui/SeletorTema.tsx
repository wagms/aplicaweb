'use client'

import { useEffect, useState } from 'react'

export const CHAVE_TEMA = 'aplicaweb:tema'

type Tema = 'claro' | 'escuro' | 'sistema'

const OPCOES: { valor: Tema; rotulo: string }[] = [
  { valor: 'claro', rotulo: 'Claro' },
  { valor: 'escuro', rotulo: 'Escuro' },
  { valor: 'sistema', rotulo: 'Sistema' },
]

function aplicar(tema: Tema) {
  if (tema === 'sistema') {
    delete document.documentElement.dataset.tema
  } else {
    document.documentElement.dataset.tema = tema
  }
}

export function SeletorTema() {
  const [tema, setTema] = useState<Tema>('sistema')

  useEffect(() => {
    const salvo = localStorage.getItem(CHAVE_TEMA) as Tema | null
    if (salvo === 'claro' || salvo === 'escuro' || salvo === 'sistema') setTema(salvo)
  }, [])

  function escolher(novo: Tema) {
    setTema(novo)
    localStorage.setItem(CHAVE_TEMA, novo)
    aplicar(novo)
  }

  return (
    <fieldset className="seletor-tema">
      <legend>Aparência</legend>
      {OPCOES.map((opcao) => (
        <label key={opcao.valor}>
          <input
            type="radio"
            name="tema"
            value={opcao.valor}
            checked={tema === opcao.valor}
            onChange={() => escolher(opcao.valor)}
          />
          <span>{opcao.rotulo}</span>
        </label>
      ))}
    </fieldset>
  )
}
