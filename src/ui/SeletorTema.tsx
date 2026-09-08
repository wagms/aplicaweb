'use client'

import { useEffect, useId, useState } from 'react'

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

export function SeletorTema({ compacto = false }: { compacto?: boolean } = {}) {
  const [tema, setTema] = useState<Tema>('sistema')
  // Nome único por instância: com duas na mesma página, um `name` compartilhado
  // faria os dois seletores virarem UM grupo de rádio e se desmarcarem.
  const grupo = useId()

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
    <fieldset className="seletor-tema" data-compacto={compacto} aria-label="Aparência">
      {!compacto && <legend>Aparência</legend>}
      {OPCOES.map((opcao) => (
        <label key={opcao.valor}>
          <input
            type="radio"
            name={grupo}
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
