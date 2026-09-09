'use client'

import { useActionState } from 'react'
import type { Configuracao } from '@/dados/configuracao'
import { salvarPreferencias } from './acoes'

export type EstadoPreferencias = { erro?: string; salvo?: boolean }

export function Preferencias({ config }: { config: Configuracao }) {
  const [estado, acao, enviando] = useActionState(
    salvarPreferencias,
    {} as EstadoPreferencias,
  )

  return (
    <form action={acao} className="formulario">
      <label htmlFor="frequenciaDias">A cada quantos dias você aplica</label>
      <input
        id="frequenciaDias"
        name="frequenciaDias"
        type="number"
        min="1"
        max="90"
        defaultValue={config.frequenciaDias}
        required
      />

      <label htmlFor="descansoMinimoDias">Descanso mínimo de cada local, em dias</label>
      <input
        id="descansoMinimoDias"
        name="descansoMinimoDias"
        type="number"
        min="1"
        max="365"
        defaultValue={config.descansoMinimoDias}
        required
      />

      <label htmlFor="pesoInicialKg">Peso inicial em kg</label>
      <input
        id="pesoInicialKg"
        name="pesoInicialKg"
        type="number"
        step="0.01"
        defaultValue={config.pesoInicialKg ?? ''}
      />

      <label htmlFor="pesoMetaKg">Meta de peso em kg</label>
      <input
        id="pesoMetaKg"
        name="pesoMetaKg"
        type="number"
        step="0.01"
        defaultValue={config.pesoMetaKg ?? ''}
      />

      {estado.erro && <p role="alert" className="erro">{estado.erro}</p>}
      {estado.salvo && <p role="status">Preferências salvas.</p>}

      <button type="submit" disabled={enviando}>
        {enviando ? 'Salvando…' : 'Salvar preferências'}
      </button>
    </form>
  )
}
